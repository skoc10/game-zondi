import { MOON } from '../world/moon.js';
import { SPACE_THROW_GRAVITY } from './spaceLogic.js';
import { Squad } from '../entities/Ally.js';
import { petFriend } from './friends.js';
import { rand } from '../core/math.js';
import { MOON_GRAVITY, moonStage } from './moonLogic.js';

// Kraterlerin sakinleri: dostlar ve düşmanlar
const LIFE = {
  star: [['starfish', 6]],
  worm: [['airworm', 5]],
  scorpion: [['scorpion', 5]],
  ghost: [['soulGnawer', 5]],
  octopus: [['babyOctopus', 4], ['kaosKlon', 3]],
};
const HELLO = {
  star: ['Defne', 'Deniz yıldızları! Çok tatlılar, bize bir şey yapmıyorlar. Kristal yüksekte, zıplayarak çık.'],
  worm: ['Mert', 'Hava solucanları uçuyor! Zararsızlar. Yanlarına gidip sevebilirsin.'],
  scorpion: ['Defne', 'Dikkat, Ay akrepleri! Bunlar dost değil. Kuyruklarından uzak dur!'],
  ghost: ['Mert', 'Bir görünüp bir kayboluyorlar... Ruh kemirgesi bunlar! Göründüklerinde vur.'],
  octopus: ['Defne', 'Yavru silikon ahtapotlar! Klonlar onları kovalıyor. Yavruları kurtaralım!'],
};

// Ay'a iniş: beş kraterden kristal topla, üssün jeneratörünü çalıştır, mağaraya gir.
export class MoonMission {
  constructor(game) {
    this.game = game;
    this.level = 8;
    this.squad = new Squad(game);
    this.found = new Set();
    this.powered = false;
    this.entered = false;
    this.winTimer = 0;
    this.said = new Set();
  }

  applyPhysics() {
    this.game.player.gravity = MOON_GRAVITY;
    this.game.explosives.gravity = SPACE_THROW_GRAVITY;
  }

  start() {
    const g = this.game;
    this.applyPhysics();
    g.player.pos.set(MOON.start.x, 0, MOON.start.z);
    g.player.yaw = 0;
    this.squad.gather(['defne', 'mert'], { suit: true });
    MOON.craters.forEach((c, i) => {
      const [x, z] = c.key === 'star' ? [c.x + 1, c.z + 5] : [c.x, c.z];
      this.dropCrystal(x, z, i);
      for (const [type, n] of LIFE[c.key]) for (let k = 0; k < n; k++) this.populate(type, c);
    });
    g.hud.banner("8. BÖLÜM: AY YÜZEYİ", 4);
    g.radio.say('Komutan', "Ay'a hoş geldin! Yerçekimi çok düşük, zıplarsan süzülürsün.", 5);
    g.radio.say('Mert', 'Üssün enerjisi bitmiş. Beş kraterdeki mavi Ay kristallerini jeneratöre takmalıyız. Ay arabasına bin!', 6);
    g.radio.say('Defne', 'Buradaki canlıların bazıları dost, bazıları değil. Önce bak, sonra ateş et!', 5);
  }

  dropCrystal(x, z, i) {
    const pk = this.game.pickups.spawn('quest', x, z, { quest: 'moonCrystal', spot: i });
    // Yıldız kraterindeki kristal kayanın üstünde durur
    if (MOON.craters[i].key === 'star') {
      pk.pos.y = 3.8;
      pk.mesh.position.y = 3.8;
    }
    return pk;
  }

  populate(type, c) {
    const g = this.game;
    for (let k = 0; k < 30; k++) {
      const a = rand(0, Math.PI * 2);
      const r = rand(3, c.r - 5);
      const x = c.x + Math.sin(a) * r;
      const z = c.z + Math.cos(a) * r;
      if (g.collision.blockedAt(x, z, 0.8, 2)) continue;
      const zb = g.zombies.spawn(type, x, z, {});
      zb.tag = 'crater-' + c.key;
      return;
    }
  }

  get crystals() {
    return this.found.size;
  }

  get stage() {
    return moonStage({ crystals: this.crystals, need: MOON.craters.length, powered: this.powered });
  }

  objective() {
    if (this.entered) return 'Mağaraya giriyorsun...';
    switch (this.stage) {
      case 'collect': return `Kraterlerden Ay kristallerini topla (${this.crystals}/${MOON.craters.length})`;
      case 'power': return 'Kristalleri üsteki jeneratöre tak';
      default: return 'Enerji kapısı açıldı! Kuzeydeki mağaraya gir';
    }
  }

  counters() {
    const n = MOON.craters.length;
    return [...this.squad.counters(), { label: 'KRİSTAL', value: `${this.crystals}/${n}`, frac: this.crystals / n, color: '#40c4ff' }];
  }

  compassTargets() {
    switch (this.stage) {
      case 'collect': return this.game.pickups.list.filter((p) => p.type === 'quest').map((p) => ({ key: 'crystal-' + p.spot, x: p.pos.x, z: p.pos.z, label: MOON.craters[p.spot].name.toLocaleUpperCase('tr-TR'), cls: 'gas' }));
      case 'power': return [{ key: 'gen', x: MOON.generator.x, z: MOON.generator.z, label: 'JENERATÖR', cls: 'safe' }];
      default: return [{ key: 'cave', x: MOON.cave.x, z: MOON.cave.z, label: 'MAĞARA', cls: 'gas' }];
    }
  }

  interaction(s) {
    const g = this.game;
    const p = g.player.pos;
    const G = MOON.generator;
    if (this.stage === 'power' && Math.hypot(p.x - G.x, p.z - G.z) < 3.6) {
      g.prompt = { text: 'Kristalleri tak ve jeneratörü çalıştır' };
      if (s.interactPressed) this.powerUp();
      return true;
    }
    // Yerde alınacak eşya varsa önce o
    if (g.pickups.nearest(p, 2.2, (x) => !g.blockReason(x))) return false;
    return petFriend(g, s);
  }

  onQuestItem() {
    const g = this.game;
    // Alınan kristal bu çağrıdan hemen sonra listeden çıkar: en yakındaki odur
    const pk = g.pickups.nearest(g.player.pos, 3, (x) => x.type === 'quest');
    if (pk) this.found.add(pk.spot);
    if (this.stage === 'power') g.radio.say('Mert', 'Beşi de tamam! Üsse dönelim, jeneratörü çalıştıracağım.', 4.5);
  }

  powerUp() {
    const g = this.game;
    this.powered = true;
    this.showPower();
    g.audio.play('door', null, 1);
    g.addShake(0.5);
    g.hud.banner('JENERATÖR ÇALIŞTI!', 3);
    g.radio.say('Komutan', 'Radar açıldı! Kuzeydeki mağaradan güçlü bir sinyal geliyor. Biri Ay canlılarını kontrol ediyor...', 6);
  }

  showPower() {
    const w = this.game.world;
    for (const m of w.sockets) {
      m.material.emissiveIntensity = 1.8;
      m.material.color.set('#40c4ff');
    }
    w.openForceField(0);
  }

  // Telsiz bölgeleri: düşmanların olduğu üç krater
  zones() {
    return ['scorpion', 'ghost', 'octopus'].map((key) => {
      const c = MOON.craters.find((k) => k.key === key);
      // Kraterin üsse bakan kenarı
      const d = Math.hypot(c.x, c.z);
      return { name: c.name, x: c.x - (c.x / d) * 8, z: c.z - (c.z / d) * 8 };
    });
  }

  saveBlock() {
    return this.entered ? 'Şu an kaydedilemez' : null;
  }

  saveState() {
    return { found: [...this.found], powered: this.powered, said: [...this.said] };
  }

  restoreState(d) {
    this.applyPhysics();
    this.found = new Set(d.found || []);
    this.said = new Set(d.said || []);
    this.powered = !!d.powered;
    if (this.powered) this.showPower();
    this.squad.gather(['defne', 'mert'], { suit: true });
    const pk = this.game.pickups.list.find((p) => p.type === 'quest' && MOON.craters[p.spot].key === 'star');
    if (pk) {
      pk.pos.y = 3.8;
      pk.mesh.position.y = 3.8;
    }
  }

  update(dt) {
    const g = this.game;
    const p = g.player.pos;
    this.squad.update(dt);
    for (const c of MOON.craters) {
      if (this.said.has(c.key) || Math.hypot(p.x - c.x, p.z - c.z) > c.r + 14) continue;
      this.said.add(c.key);
      g.radio.say(HELLO[c.key][0], HELLO[c.key][1], 5);
    }
    if (g.world.earth) g.world.earth.rotation.y += dt * 0.01;
    if (this.powered && !this.entered && Math.hypot(p.x - MOON.cave.x, p.z - MOON.cave.z) < 5) {
      this.entered = true;
      document.getElementById('fade').classList.add('show');
    }
    if (this.entered) {
      this.winTimer += dt;
      g.player.health = Math.max(g.player.health, 1);
      if (this.winTimer > 1.4) return 'win';
    }
    return null;
  }

  endText(win) {
    if (win) return { title: 'AY ÜSSÜ ÇALIŞIYOR!', sub: 'Kristaller yerinde, radar açık. Sinyalin kaynağı mağaranın derinliklerinde bekliyor...' };
    return { title: 'ÖLDÜN', sub: 'Ay sessizliğe gömüldü. Bir daha dene.' };
  }

  dispose() {
    document.getElementById('fade').classList.remove('show');
    this.squad.dispose();
  }
}
