import * as THREE from 'three';
import { CAVE_PLAN, CHIP_CRYSTALS } from '../world/moon.js';
import { SPACE_GRAVITY, SPACE_THROW_GRAVITY } from './spaceLogic.js';
import { RoomMission } from './RoomMission.js';
import { petFriend } from './friends.js';
import { ENDINGS } from './endings.js';
import { FREE_AT, caveBossStage } from './moonLogic.js';

const ENEMIES = [
  [['scorpion', 4]],
  [['soulGnawer', 4], ['scorpion', 1], ['starfish', 2], ['airworm', 2]],
  [['scorpion', 2]],
];
const HELP_EVERY = 5; // dost ahtapot Kozmik Kaos'a bu aralıkla vurur

// Hikâyenin finali: Kaos'un çipiyle yönettiği Silikon Ahtapot'u kurtar, birlikte Kozmik Kaos'u yen.
export class CaveMission extends RoomMission {
  constructor(game) {
    super(game, { level: 9, plan: CAVE_PLAN, enemies: ENEMIES, squad: ['defne', 'mert'], suit: true });
    this.octopus = null;
    this.kaos = null;
    this.free = false;
    this.kaosDead = false;
    this.helpT = HELP_EVERY;
    this.winTimer = 0;
  }

  get endingId() {
    return this.kaosDead ? 'moon' : null;
  }

  get stage() {
    return caveBossStage({ octopusFree: this.free, kaosDead: this.kaosDead });
  }

  applyPhysics() {
    this.game.player.gravity = SPACE_GRAVITY;
    this.game.explosives.gravity = SPACE_THROW_GRAVITY;
  }

  start() {
    this.applyPhysics();
    super.start();
    const g = this.game;
    g.hud.banner('9. BÖLÜM: AY MAĞARASI', 4);
    g.radio.say('Defne', 'Sinyal aşağıdan geliyor. Akrep izleri var, dikkatli ol.', 4.5);
  }

  onRoom(i) {
    const g = this.game;
    if (i === 1) g.radio.say('Mert', 'Kristal bahçe... Deniz yıldızları bizim dostumuz, ruh kemirgeleri değil!', 5);
    else if (i === 2) this.spawnOctopus();
  }

  spawnOctopus() {
    const g = this.game;
    const z = g.zombies.spawn('siliconOctopus', 0, -122, { alerted: true });
    z.tag = 'octopus';
    z.healthFloor = z.maxHealth * 0.2;
    this.octopus = z;
    for (const [x, zz] of CHIP_CRYSTALS) g.world.addCrystalPylon(x, zz);
    g.hud.banner('SİLİKON AHTAPOT!', 3);
    g.radio.say('Mert', 'Kafasında bir çip var! Biri onu zorla yönetiyor. Önce pembe kristalleri kır, sonra çipi!', 6);
  }

  // Çip kırılır: ahtapot dost olur, Kozmik Kaos ortaya çıkar
  freeOctopus() {
    const g = this.game;
    this.free = true;
    this.befriend();
    const head = this.octopus.pos.clone().setY(5);
    g.particles.emit({ pos: head, count: 30, colors: ['#ff1744', '#fff', '#80deea'], speed: 6, up: 4, life: 1.2, size: 0.16, glow: true, gravity: 5 });
    g.audio.play('glass', head);
    g.hud.banner('ÇİP KIRILDI — AHTAPOT ÖZGÜR!', 4);
    g.radio.say('Silikon Ahtapot', 'Teşekkür ederim... Beni o yönetiyordu. Dikkat, geliyor!', 4.5);
    this.spawnKaos();
  }

  befriend() {
    const o = this.octopus;
    o.friend = true;
    o.shielded = false;
    o.home = new THREE.Vector3(0, 0, -124);
    if (o.shieldMesh) o.shieldMesh.visible = false;
    if (o.chipMesh) o.chipMesh.visible = false;
  }

  spawnKaos() {
    const g = this.game;
    const k = g.zombies.spawn('kozmikKaos', 0, -101, { alerted: true });
    k.tag = 'kaos';
    this.kaos = k;
    this.groups[this.last].push(k);
    g.particles.emit({ pos: k.chestPos, count: 40, colors: ['#e040fb', '#00e5ff', '#fff'], speed: 6, up: 3, life: 1, size: 0.16, glow: true, gravity: 0 });
    g.radio.say('Kozmik Kaos', 'Oyuncağımı bozdun! Ben son ve en iyi Kaos\'um. Kozmik Kaos!', 5);
  }

  get crystalsUp() {
    return (this.game.world.pylons || []).filter((p) => p.alive).length;
  }

  roomTask() {
    if (this.room < this.last) return '';
    if (this.stage === 'octopus') return this.crystalsUp > 0 ? `çipi besleyen pembe kristalleri kır (${this.crystalsUp} kaldı)` : 'ahtapotun kafasındaki kontrol çipine ateş et!';
    if (this.stage === 'kaos') return "Kozmik Kaos'u yen! Ahtapot da sana yardım ediyor";
    return 'Ay kurtuldu!';
  }

  counters() {
    const list = super.counters();
    const o = this.octopus;
    // Çubuk çipin sağlamlığını gösterir: boşalınca ahtapot özgür
    if (o && !this.free) {
      const f = Math.max(0, (o.health / o.maxHealth - FREE_AT) / (1 - FREE_AT));
      list.push({ label: 'ÇİP', value: o.shielded ? 'KALKANLI' : `%${Math.ceil(f * 100)}`, frac: f, color: '#ff4081' });
    }
    const k = this.kaos;
    if (k && k.alive) list.push({ label: 'KOZMİK KAOS', value: `%${Math.ceil((k.health / k.maxHealth) * 100)}`, frac: k.health / k.maxHealth, color: '#00e5ff' });
    return list;
  }

  compassTargets() {
    if (this.kaos && this.kaos.alive) return [{ key: 'kaos', x: this.kaos.pos.x, z: this.kaos.pos.z, label: 'KOZMİK KAOS', cls: 'gas' }];
    if (this.octopus && !this.free) {
      if (this.crystalsUp) return this.game.world.pylons.filter((p) => p.alive).map((p) => ({ key: `c${p.pos.x},${p.pos.z}`, x: p.pos.x, z: p.pos.z, label: 'KRİSTAL', cls: 'gas' }));
      return [{ key: 'octopus', x: this.octopus.pos.x, z: this.octopus.pos.z, label: 'AHTAPOT', cls: 'gas' }];
    }
    return super.compassTargets();
  }

  interaction(s) {
    return petFriend(this.game, s);
  }

  saveBlock() {
    return this.kaosDead ? 'Şu an kaydedilemez' : null;
  }

  saveState() {
    return { ...super.saveState(), free: this.free };
  }

  restoreState(d) {
    this.applyPhysics();
    super.restoreState(d);
    const list = this.game.zombies.list;
    this.octopus = list.find((z) => z.tag === 'octopus') || null;
    this.kaos = list.find((z) => z.tag === 'kaos') || null;
    if (this.room !== this.last) return;
    if (!this.octopus) this.spawnOctopus();
    this.octopus.healthFloor = this.octopus.maxHealth * 0.2;
    this.free = !!d.free;
    if (this.free) {
      this.befriend();
      if (!this.kaos) this.spawnKaos();
    }
  }

  update(dt) {
    const g = this.game;
    this.updateRooms(dt);
    const o = this.octopus;
    if (o && !this.free) {
      o.shielded = this.crystalsUp > 0;
      o.shieldMesh.visible = o.shielded;
      if (o.health / o.maxHealth <= FREE_AT) this.freeOctopus();
    }
    const k = this.kaos;
    if (k && k.alive && this.free) this.octopusHelps(dt, o, k);
    if (k && !k.alive && !this.kaosDead) {
      this.kaosDead = true;
      g.hud.banner('KOZMİK KAOS YENİLDİ!', 4);
      g.radio.say('Silikon Ahtapot', 'Ay artık özgür. Siz bizim dostumuzsunuz, istediğiniz zaman gelin!', 5);
      for (const z of g.zombies.list) if (z.alive && !z.friend && !z.type.passive) g.zombies.damage(z, 9999, 'body', 'bullet');
    }
    if (this.kaosDead) {
      this.winTimer += dt;
      if (this.winTimer > 6) return 'win';
    }
    return null;
  }

  // Dost ahtapot kollarıyla Kaos'a parlak mürekkep atar
  octopusHelps(dt, o, k) {
    const g = this.game;
    this.helpT -= dt;
    if (this.helpT > 0) return;
    this.helpT = HELP_EVERY;
    o.attackAnim = 1;
    g.particles.tracer(o.pos.clone().setY(2.6), k.chestPos, '#80deea');
    g.particles.emit({ pos: k.chestPos, count: 14, colors: ['#26c6da', '#80deea', '#fff'], speed: 4, up: 2, life: 0.8, size: 0.16, glow: true, gravity: 4 });
    g.audio.play('alien', o.pos, 0.9, 0.8);
    g.zombies.damage(k, 25, 'body', 'bullet');
  }

  endText(win) {
    if (win) return { title: ENDINGS.moon.title, sub: `${ENDINGS.moon.sub} ZONDI'yi bitirdin!` };
    return { title: 'ÖLDÜN', sub: 'Kozmik Kaos hâlâ mağarada... Bir daha dene.' };
  }
}
