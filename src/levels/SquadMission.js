import * as THREE from 'three';
import { SECRET_LABS, MACHINE_DX } from '../world/secretLabs.js';
import { SAFE_ZONE } from '../world/regions.js';
import { shiftPoint } from '../world/layout.js';
import { rand } from '../core/math.js';
import { Squad } from '../entities/Ally.js';
import { QUEST_ITEMS } from '../entities/questItems.js';
import { updateTurrets } from './RescueMission.js';
import { Ambush } from './Ambush.js';
import { squadStage, DNA_HOLD, DEFEND_WAVE } from './squadLogic.js';

// Laboratuvarların bekçileri
const GUARDS = [
  ['iron', 'iron', 'normal', 'normal', 'spring', 'normal'],
  ['ice', 'ice', 'ice', 'spring', 'normal', 'fire'],
  ['kaosKlon', 'kaosKlon', 'volt', 'volt', 'normal', 'normal'],
];
// Birinci laboratuvarda Mert, ikincisinde Nil bekler
const RECRUITS = ['mert', 'nil', null];

// Kamptaki birlikle tanış, üç gizli laboratuvardan DNA al, kampa dön ve baskını püskürt.
export class SquadMission {
  constructor(game) {
    this.game = game;
    this.level = 6;
    this.squad = new Squad(game);
    this.dna = SECRET_LABS.map(() => false);
    this.holds = SECRET_LABS.map(() => 0);
    this.delivered = false;
    this.raidLeft = 0;
    this.raiders = [];
    this.doneTimer = 0;
    this.flareTimer = 0;
    this.said = new Set();
    this.ambush = new Ambush(game, 4);
  }

  start() {
    const g = this.game;
    g.dayNight.time = 20;
    g.wasNight = false;
    const [cx, cz] = shiftPoint(2, 174);
    g.player.pos.set(cx, 0, cz);
    g.player.yaw = 0;
    this.squad.add('defne', cx - 1.5, cz - 5);
    this.placeRecruits();
    SECRET_LABS.forEach((L, i) => {
      GUARDS[i].forEach((t, k) => this.spawnNear(t, L.x - (k < 3 ? 2 : 10), L.z, k < 3 ? 3 : 6, 'lab' + i));
    });
    g.hud.banner('4. BÖLÜM: İNSAN BİRLİĞİ', 4);
    g.radio.say('Komutan', 'Tesis yok oldu ama Dr. Kaos ölmeden önce kendini klonlamış!', 5);
    g.radio.say('Komutan', 'Kampta bir birlik kuruyoruz. Yüzbaşı Defne karşında, onunla konuş.', 5);
  }

  // Henüz katılmamış arkadaşlar laboratuvarlarının önünde bekler
  placeRecruits() {
    SECRET_LABS.forEach((L, i) => {
      if (RECRUITS[i] && !this.squad.get(RECRUITS[i])) this.squad.add(RECRUITS[i], L.x - 11, L.z + 7);
    });
  }

  spawnNear(type, x, z, r, tag, alerted = false) {
    const g = this.game;
    for (let k = 0; k < 20; k++) {
      const px = x + rand(-r, r);
      const pz = z + rand(-r, r);
      if (g.collision.blockedAt(px, pz, 0.7, 2)) continue;
      const zb = g.zombies.spawn(type, px, pz, { alerted });
      zb.tag = tag;
      return zb;
    }
    return null;
  }

  get dnaCount() {
    return this.dna.filter(Boolean).length;
  }

  get stage() {
    const d = this.squad.get('defne');
    return squadStage({ leader: !!d && d.joined, dna: this.dnaCount, need: SECRET_LABS.length, delivered: this.delivered, raidLeft: this.raidLeft });
  }

  objective() {
    switch (this.stage) {
      case 'meet': return 'Yüzbaşı Defne ile konuş';
      case 'collect': return `Gizli laboratuvarlardan DNA örneklerini al (${this.dnaCount}/${SECRET_LABS.length}) — cipe binersen birlik de biner`;
      case 'return': return 'Örnekleri kamptaki yeşil dumana götür';
      case 'raid': return `Kampa baskın! Klonları birlikte durdurun (${this.raidLeft} kaldı)`;
      default: return 'Kamp güvende!';
    }
  }

  counters() {
    const list = this.squad.counters();
    list.push({ label: 'DNA', value: `${this.dnaCount}/${SECRET_LABS.length}`, frac: this.dnaCount / SECRET_LABS.length, color: '#76ff03' });
    return list;
  }

  compassTargets() {
    const list = [];
    const add = (key, x, z, label, cls) => list.push({ key, x, z, label, cls });
    switch (this.stage) {
      case 'meet': {
        const d = this.squad.get('defne');
        if (d) add('defne', d.pos.x, d.pos.z, 'DEFNE', 'child');
        break;
      }
      case 'collect':
        SECRET_LABS.forEach((L, i) => {
          if (!this.dna[i]) add('lab' + i, L.x + MACHINE_DX, L.z, `${QUEST_ITEMS[L.dna].name.toLocaleUpperCase('tr-TR')}`, 'gas');
        });
        break;
      case 'return': add('camp', SAFE_ZONE.flareX, SAFE_ZONE.flareZ, 'KAMP', 'safe'); break;
      case 'raid': {
        const z = this.raiders.find((r) => r.alive);
        if (z) add('raid', z.pos.x, z.pos.z, 'BASKIN', 'gas');
        break;
      }
      default: break;
    }
    // Yanından geçilen, henüz tanışılmamış arkadaşlar
    const p = this.game.player.pos;
    for (const a of this.squad.members) {
      if (!a.joined && a.id !== 'defne' && Math.hypot(a.pos.x - p.x, a.pos.z - p.z) < 60) add('ally-' + a.id, a.pos.x, a.pos.z, a.name.toLocaleUpperCase('tr-TR'), 'child');
    }
    return list;
  }

  interaction(s) {
    const g = this.game;
    const p = g.player.pos;
    for (const a of this.squad.members) {
      if (a.joined || Math.hypot(a.pos.x - p.x, a.pos.z - p.z) > 3) continue;
      if (a.id !== 'defne' && this.stage === 'meet') continue;
      g.prompt = { text: `${a.ally.name} ile tanış` };
      if (s.interactPressed) this.recruit(a);
      return true;
    }
    if (this.stage === 'collect') {
      for (let i = 0; i < SECRET_LABS.length; i++) {
        const L = SECRET_LABS[i];
        if (this.dna[i] || Math.hypot(p.x - (L.x + MACHINE_DX), p.z - L.z) > 2.8) continue;
        const dt = g.lastDt || 1 / 30;
        this.holds[i] = s.interact ? this.holds[i] + dt / DNA_HOLD : Math.max(0, this.holds[i] - dt);
        if (this.holds[i] >= 1) this.takeDna(i);
        g.prompt = { text: `${QUEST_ITEMS[L.dna].name} örneğini al`, hold: true, progress: this.holds[i] };
        return true;
      }
    }
    if (this.stage === 'return' && Math.hypot(p.x - SAFE_ZONE.flareX, p.z - SAFE_ZONE.flareZ) < 4.5) {
      g.prompt = { text: 'DNA örneklerini mikroskoba koy' };
      if (s.interactPressed) this.deliver();
      return true;
    }
    return false;
  }

  recruit(a) {
    const g = this.game;
    a.join();
    g.audio.play('pickup');
    g.hud.banner(`${a.name.toLocaleUpperCase('tr-TR')} BİRLİĞE KATILDI!`, 2.5);
    if (a.id === 'defne') {
      g.radio.say('Defne', 'Demek tesisi patlatan sensin! Ben Defne. Artık arkanı ben kolluyorum.', 5);
      g.radio.say('Defne', 'Ormanda üç gizli laboratuvar var. DNA örneklerini almalıyız. Cipe bin, ben de gelirim!', 6);
    } else if (a.id === 'mert') {
      g.radio.say('Mert', 'Tam zamanında! Ben Mert, mühendisim. Demir zombilere bomba at, zırhları hemen dağılır.', 6);
    } else {
      g.radio.say('Nil', 'Ben Doktor Nil. Yanımda kalırsan yaralarını ben sararım. Buzlu zombilere fazla yaklaşma!', 6);
    }
  }

  takeDna(i) {
    const g = this.game;
    const L = SECRET_LABS[i];
    this.dna[i] = true;
    g.audio.play('pickup');
    g.input.rumble(0.3, 0.4, 200);
    g.hud.banner(QUEST_ITEMS[L.dna].got, 2.5);
    g.particles.emit({ pos: new THREE.Vector3(L.x + MACHINE_DX - 0.4, 1.6, L.z), count: 18, colors: [L.color, '#fff', '#76ff03'], speed: 3, up: 2, life: 1, size: 0.1, glow: true, gravity: -0.5 });
    // Alarm: kapıya küçük bir grup gelir
    for (const t of ['normal', 'spring', i === 2 ? 'volt' : 'normal']) this.spawnNear(t, L.x - 24, L.z, 6, null, true);
    if (this.dnaCount === SECRET_LABS.length) g.radio.say('Komutan', 'Üç örnek de sende! Kampa dön, onları mikroskopta inceleyelim.', 5);
    else g.radio.say('Komutan', `Harika! ${SECRET_LABS.length - this.dnaCount} örnek kaldı.`, 3.5);
  }

  deliver() {
    const g = this.game;
    this.delivered = true;
    g.audio.play('siren', null, 0.6);
    g.hud.banner('KAMPA BASKIN!', 3);
    g.radio.say('Komutan', 'Klonlar örneklerin peşinden gelmiş! Birlik, kampı savun!', 4.5);
    const types = ['kaosKlon', 'normal', 'spring', 'iron', 'normal', 'ice', 'kaosKlon', 'normal', 'fire'];
    const fx = SAFE_ZONE.flareX;
    const fz = SAFE_ZONE.flareZ;
    for (let i = 0; i < DEFEND_WAVE; i++) {
      for (let k = 0; k < 20; k++) {
        const a = rand(0, Math.PI * 2);
        const r = rand(30, 42);
        const x = Math.max(-215, Math.min(215, fx + Math.sin(a) * r));
        const z = Math.max(-215, Math.min(215, fz + Math.cos(a) * r));
        if (g.collision.blockedAt(x, z, 0.8, 2)) continue;
        const zb = g.zombies.spawn(types[i], x, z, { alerted: true });
        zb.tag = 'raid';
        this.raiders.push(zb);
        break;
      }
    }
    this.raidLeft = this.raiders.length;
    g.zombies.chaseCap = 14;
  }

  // Telsiz bölgeleri: önce üç laboratuvarın önü, baskında kampın üç yanı
  zones() {
    if (this.delivered) {
      const { flareX: x, flareZ: z } = SAFE_ZONE;
      return [{ name: 'Kamp girişi', x, z: z - 13 }, { name: 'Kamp batısı', x: x - 13, z }, { name: 'Kamp doğusu', x: x + 13, z }];
    }
    return SECRET_LABS.map((L) => ({ name: L.name, x: L.x - 11, z: L.z }));
  }

  saveBlock() {
    return this.stage === 'raid' || this.stage === 'done' ? 'Baskın sırasında kaydedilemez' : null;
  }

  saveState() {
    return { dna: this.dna, squad: this.squad.saveState(), said: [...this.said], ambushLeft: this.ambush.left };
  }

  restoreState(d) {
    this.dna = SECRET_LABS.map((L, i) => !!(d.dna || [])[i]);
    this.said = new Set(d.said || []);
    if (Number.isInteger(d.ambushLeft)) this.ambush.left = d.ambushLeft;
    this.squad.restore(d.squad);
    if (!this.squad.get('defne')) {
      const [cx, cz] = shiftPoint(2, 174);
      this.squad.add('defne', cx - 1.5, cz - 5);
    }
    this.placeRecruits();
  }

  sayOnce(key, from, text, sec) {
    if (this.said.has(key)) return;
    this.said.add(key);
    this.game.radio.say(from, text, sec);
  }

  update(dt) {
    const g = this.game;
    const p = g.player.pos;
    g.lastDt = dt;
    this.squad.update(dt);
    updateTurrets(g, dt);
    this.updateFlare(dt);
    // Yolda (laboratuvarlardan ve kamptan uzakta) klonlar pusu kurar
    const stage = this.stage;
    if (stage === 'collect' || stage === 'return') {
      const away = [...SECRET_LABS, { x: SAFE_ZONE.flareX, z: SAFE_ZONE.flareZ }].every((o) => Math.hypot(o.x - p.x, o.z - p.z) > 38);
      if (away) this.ambush.update(dt);
      SECRET_LABS.forEach((L, i) => {
        if (this.dna[i] || Math.hypot(L.x - p.x, L.z - p.z) > 45) return;
        const a = RECRUITS[i] && this.squad.get(RECRUITS[i]);
        if (a && !a.joined) this.sayOnce('help' + i, a.name, 'Buradayım! Laboratuvarın önünde sıkıştım, yardım edin!', 4.5);
        else this.sayOnce('near' + i, 'Defne', `İşte ${L.name}! DNA makinesi içeride, en dipte.`, 4.5);
      });
    }
    if (this.delivered) {
      this.raidLeft = this.raiders.filter((z) => z.alive).length;
      if (this.raidLeft === 0) {
        if (this.doneTimer === 0) {
          g.hud.banner('KAMP KURTULDU!', 3);
          g.radio.say('Nil', 'Örnekleri inceledim: hepsi aynı yerden çıkmış. Yerin altında dev bir laboratuvar var!', 5);
        }
        this.doneTimer += dt;
        if (this.doneTimer > 5) return 'win';
      }
    }
    return null;
  }

  updateFlare(dt) {
    this.flareTimer -= dt;
    if (this.flareTimer > 0) return;
    this.flareTimer = 0.1;
    this.game.particles.emit({
      pos: new THREE.Vector3(SAFE_ZONE.flareX, 0.4, SAFE_ZONE.flareZ), count: 1,
      colors: ['#69f0ae', '#00e676', '#b9f6ca'], speed: 0.6, up: 4, life: 5, size: 0.7,
      gravity: -0.6, drag: 0.4, grow: 3, glow: true,
    });
  }

  endText(win) {
    if (win) return { title: 'BİRLİK KURULDU!', sub: 'Defne, Mert ve Nil artık seninle. DNA izleri yerin altındaki dev bir laboratuvarı gösteriyor...' };
    return { title: 'ÖLDÜN', sub: 'Birliğin sana ihtiyacı var. Bir daha dene.' };
  }

  dispose() {
    this.squad.dispose();
  }
}
