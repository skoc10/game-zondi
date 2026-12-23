import { LAB_PLAN, DNA_VIALS, CLONE_TANKS } from '../world/undergroundLab.js';
import { QUEST_ITEMS } from '../entities/questItems.js';
import { RoomMission } from './RoomMission.js';
import { rand } from '../core/math.js';

const ENEMIES = [
  [['normal', 3], ['spring', 2]],
  [['fire', 2], ['volt', 2], ['ice', 2]],
  [['kaosKlon', 2], ['iron', 1]],
  [['kaosKlon', 1]],
];
const CLONE_EVERY = 9;
const MAX_CLONES = 5;
const BOSS_POS = { x: 0, z: -152 };

// Birlikle Dr. Kaos'un yeraltı laboratuvarına in: DNA tüplerini topla, klon tanklarını kır, Dev Kaos'u yen.
export class UndergroundMission extends RoomMission {
  constructor(game) {
    super(game, { level: 7, plan: LAB_PLAN, enemies: ENEMIES, squad: ['defne', 'mert', 'nil'] });
    this.vials = new Set();
    this.boss = null;
    this.bossDead = false;
    this.summoned = false;
    this.cloneTimer = 4;
    this.winTimer = 0;
  }

  start() {
    super.start();
    const g = this.game;
    g.hud.banner('5. BÖLÜM: YERALTI LABORATUVARI', 4);
    g.radio.say('Defne', 'Asansör en dibe indi. Birlik, arkamda... yani, hadi önden buyur!', 5);
    g.radio.say('Mert', 'Kapılar ancak oda temizlenince açılıyor. Hep birlikte ilerleyelim.', 5);
  }

  onRoom(i) {
    const g = this.game;
    if (i === 1) {
      for (const [id, x, z] of DNA_VIALS) g.pickups.spawn('quest', x, z, { quest: id });
      g.radio.say('Nil', 'DNA arşivi! Parlayan üç tüpü de al. Ateşli, elektrikli, buzlu... hepsini burada üretmişler.', 5.5);
    } else if (i === 2) {
      for (const [x, z] of CLONE_TANKS) g.world.addCrystalPylon(x, z);
      g.radio.say('Mert', 'Klon fabrikası! Yeşil tanklar durmadan klon üretiyor. Tankları kır!', 5);
    } else if (i === 3) {
      this.spawnBoss();
    }
  }

  spawnBoss() {
    const g = this.game;
    this.boss = g.zombies.spawn('devKaos', BOSS_POS.x, BOSS_POS.z, { alerted: true });
    this.boss.tag = 'boss';
    g.hud.banner('DEV KAOS!', 3);
    g.radio.say('Dev Kaos', 'BEN EN BÜYÜK KAOS! Küçük insanlar, ayağıma dolanmayın!', 4.5);
    g.radio.say('Defne', 'Sütunların arkasına saklan! Kafası zayıf noktası.', 4.5);
  }

  get tanksUp() {
    return (this.game.world.pylons || []).filter((p) => p.alive).length;
  }

  roomTaskDone(i) {
    if (i === 1) return this.vials.size >= DNA_VIALS.length;
    if (i === 2) return this.tanksUp === 0;
    return true;
  }

  roomTask() {
    if (this.room === 1 && this.vials.size < DNA_VIALS.length) return `DNA tüplerini topla (${this.vials.size}/${DNA_VIALS.length}) ve odayı temizle`;
    if (this.room === 2 && this.tanksUp > 0) return `klon tanklarını kır (${this.tanksUp} kaldı)`;
    if (this.room === 3) return this.bossDead ? 'laboratuvar artık bizim!' : "Dev Kaos'u durdur! Zayıf noktası kafası";
    return '';
  }

  counters() {
    const list = super.counters();
    const b = this.boss;
    if (b && b.alive) list.push({ label: 'DEV KAOS', value: `%${Math.ceil((b.health / b.maxHealth) * 100)}`, frac: b.health / b.maxHealth, color: '#d500f9' });
    return list;
  }

  compassTargets() {
    const g = this.game;
    if (this.boss && this.boss.alive) return [{ key: 'boss', x: this.boss.pos.x, z: this.boss.pos.z, label: 'DEV KAOS', cls: 'gas' }];
    if (this.room === 1) {
      const v = g.pickups.list.filter((p) => p.type === 'quest');
      if (v.length) return v.map((p) => ({ key: 'dna-' + p.quest, x: p.pos.x, z: p.pos.z, label: 'DNA', cls: 'safe' }));
    }
    if (this.room === 2 && this.tanksUp) {
      return g.world.pylons.filter((p) => p.alive).map((p) => ({ key: `tank-${p.pos.x}-${p.pos.z}`, x: p.pos.x, z: p.pos.z, label: 'TANK', cls: 'gas' }));
    }
    return super.compassTargets();
  }

  onQuestItem(id) {
    if (QUEST_ITEMS[id]) this.vials.add(id);
    if (this.vials.size === DNA_VIALS.length) this.game.radio.say('Nil', 'Bir tanesi uzaylı DNA\'sı! Demek salgının arkasında onlar var...', 5);
  }

  saveBlock() {
    return this.bossDead ? 'Şu an kaydedilemez' : null;
  }

  saveState() {
    return { ...super.saveState(), vials: [...this.vials], summoned: this.summoned };
  }

  restoreState(d) {
    super.restoreState(d);
    this.vials = new Set(d.vials || []);
    this.summoned = !!d.summoned;
    this.boss = this.game.zombies.list.find((z) => z.tag === 'boss') || null;
    if (this.room === this.last && !this.boss) this.spawnBoss();
  }

  update(dt) {
    const g = this.game;
    this.updateRooms(dt);
    if (this.room === 2 && this.tanksUp > 0) this.updateTanks(dt);
    const b = this.boss;
    if (b && b.alive && !this.summoned && b.health / b.maxHealth <= 0.5) {
      this.summoned = true;
      g.radio.say('Dev Kaos', 'Klonlarım! Yardım edin!', 3);
      for (let i = 0; i < 3; i++) this.spawnIn(3, i ? 'spring' : 'kaosKlon', { alerted: true });
    }
    if (b && !b.alive && !this.bossDead) {
      this.bossDead = true;
      g.hud.banner('DEV KAOS YENİLDİ!', 4);
      g.radio.say('Defne', 'Başardık! Bilgisayarında bir roketin planları var. Uzaylılar yörüngede!', 5);
      for (const z of g.zombies.list) if (z.alive && z !== b) g.zombies.damage(z, 9999, 'body', 'bullet');
    }
    if (this.bossDead) {
      this.winTimer += dt;
      if (this.winTimer > 5) return 'win';
    }
    return null;
  }

  // Ayakta kalan tanklardan sırayla yeni klon çıkar
  updateTanks(dt) {
    const g = this.game;
    this.cloneTimer -= dt;
    if (this.cloneTimer > 0) return;
    this.cloneTimer = CLONE_EVERY;
    if (this.aliveIn(2) >= MAX_CLONES) return;
    const up = g.world.pylons.filter((p) => p.alive);
    const t = up[Math.floor(Math.random() * up.length)];
    const x = t.pos.x - Math.sign(t.pos.x) * 2;
    const zb = g.zombies.spawn('kaosKlon', x, t.pos.z + rand(-1, 1), { alerted: true });
    zb.tag = 'room2';
    this.groups[2].push(zb);
    g.particles.emit({ pos: t.pos.clone(), count: 14, colors: ['#76ff03', '#b2ff59', '#fff'], speed: 3, up: 2, life: 0.8, size: 0.14, glow: true, gravity: -0.5 });
    g.audio.play('glass', t.pos);
  }

  endText(win) {
    if (win) return { title: 'KLON FABRİKASI KAPANDI!', sub: "Dev Kaos yenildi, klonlar durdu. Uzaylı DNA'sının izi yörüngedeki istasyona çıkıyor. Roket üssüne!" };
    return { title: 'ÖLDÜN', sub: 'Dev Kaos kahkaha attı... Bir daha dene.' };
  }
}
