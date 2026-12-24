import { rand } from '../core/math.js';
import { Squad } from '../entities/Ally.js';
import { roomCleared } from './spaceLogic.js';

// Oda oda ilerleyen bölümlerin ortak temeli: odadaki düşmanlar (ve varsa odanın özel işi)
// bitince enerji kapısı açılır. Yeraltı laboratuvarı ve Ay mağarası bunu kullanır.
export class RoomMission {
  // opts: { level, plan, enemies: [[tür, sayı]...] her oda için, squad: [id], suit }
  constructor(game, opts) {
    this.game = game;
    this.level = opts.level;
    this.plan = opts.plan;
    this.enemies = opts.enemies;
    this.squadIds = opts.squad;
    this.squadOpts = { suit: !!opts.suit };
    this.squad = new Squad(game);
    this.room = 0;
    this.groups = this.plan.rooms.map(() => []);
    this.said = new Set();
  }

  get last() {
    return this.plan.rooms.length - 1;
  }

  start() {
    const g = this.game;
    const S = this.plan.start;
    g.player.pos.set(S.x, 0, S.z);
    g.player.yaw = 0;
    this.squad.gather(this.squadIds, this.squadOpts);
    this.enterRoom(0);
  }

  enterRoom(i) {
    this.spawnRoom(i);
    this.onRoom(i);
  }

  // Alt sınıflar doldurur
  onRoom() {}

  roomTaskDone() {
    return true;
  }

  roomTask() {
    return '';
  }

  spawnRoom(i) {
    for (const [type, n] of this.enemies[i]) for (let k = 0; k < n; k++) this.spawnIn(i, type);
  }

  // Odanın uzak yarısında, oyuncudan en az 7 m ötede
  spawnIn(i, type, opts = {}) {
    const g = this.game;
    const r = this.plan.rooms[i];
    for (let k = 0; k < 60; k++) {
      const x = rand(r.x - r.w / 2 + 2.5, r.x + r.w / 2 - 2.5);
      const z = rand(r.z - r.d / 2 + 2.5, r.z + r.d / 4);
      if (g.collision.blockedAt(x, z, 0.9, 2) || Math.hypot(x - g.player.pos.x, z - g.player.pos.z) < 7) continue;
      const zb = g.zombies.spawn(type, x, z, { alerted: i > 0, ...opts });
      zb.tag = 'room' + i;
      if (!zb.type.passive) this.groups[i].push(zb);
      return zb;
    }
    return null;
  }

  aliveIn(i) {
    return this.groups[i].filter((z) => z.alive).length;
  }

  counters() {
    const list = this.squad.counters();
    if (this.room < this.last) list.push({ label: 'ODA', value: `${this.room + 1}/${this.last + 1}`, frac: (this.room + 1) / (this.last + 1), color: '#76ff03' });
    return list;
  }

  objective() {
    const r = this.plan.rooms[this.room];
    const task = this.roomTask();
    const n = this.aliveIn(this.room);
    if (task) return `${r.name}: ${task}`;
    return `${r.name}: düşmanları temizle (${n} kaldı)`;
  }

  compassTargets() {
    const r = this.plan.rooms[this.room];
    const p = this.game.player.pos;
    const near = this.groups[this.room].filter((z) => z.alive).sort((a, b) => a.pos.distanceTo(p) - b.pos.distanceTo(p))[0];
    return near
      ? [{ key: 'enemy', x: near.pos.x, z: near.pos.z, label: 'DÜŞMAN', cls: 'gas' }]
      : [{ key: 'room-' + this.room, x: r.x, z: r.z, label: r.name.toLocaleUpperCase('tr-TR'), cls: 'safe' }];
  }

  interaction() {
    return false;
  }

  sayOnce(key, from, text, sec) {
    if (this.said.has(key)) return;
    this.said.add(key);
    this.game.radio.say(from, text, sec);
  }

  // Telsiz bölgeleri: odanın solu, dibi ve sağı
  zones() {
    const r = this.plan.rooms[this.room];
    const free = (x, z) => {
      for (const [ox, oz] of [[0, 0], [0, 2], [2, 0], [-2, 0], [0, -2], [2, 2], [-2, 2], [0, 4]]) {
        if (!this.game.collision.blockedAt(x + ox, z + oz, 0.6, 1.8)) return { x: x + ox, z: z + oz };
      }
      return { x, z };
    };
    return [
      { name: 'Sol taraf', ...free(r.x - r.w * 0.3, r.z) },
      { name: 'Odanın dibi', ...free(r.x, r.z - r.d * 0.32) },
      { name: 'Sağ taraf', ...free(r.x + r.w * 0.3, r.z) },
    ];
  }

  saveBlock() {
    return null;
  }

  saveState() {
    return { room: this.room, said: [...this.said] };
  }

  restoreState(d) {
    const g = this.game;
    this.room = Math.max(0, Math.min(this.last, d.room || 0));
    this.said = new Set(d.said || []);
    for (let i = 0; i < this.room; i++) g.world.openForceField(i);
    this.groups = this.plan.rooms.map((r, i) => g.zombies.list.filter((z) => z.tag === 'room' + i && !z.type.passive));
    this.squad.gather(this.squadIds, this.squadOpts);
  }

  // Bütün düşmanları ölmüş (ya da kayıttan boş dönmüş) oda temiz sayılır
  isCleared(i) {
    return (this.groups[i].length === 0 || roomCleared(this.groups[i])) && this.roomTaskDone(i);
  }

  updateRooms(dt) {
    const g = this.game;
    g.lastDt = dt;
    this.squad.update(dt);
    if (this.room >= this.last || !this.isCleared(this.room)) return;
    g.world.openForceField(this.room);
    g.audio.play('door', null, 1);
    this.room++;
    g.hud.banner(`${this.plan.rooms[this.room].name.toLocaleUpperCase('tr-TR')} AÇILDI`, 3);
    this.squad.recall();
    this.enterRoom(this.room);
  }

  dispose() {
    this.squad.dispose();
  }
}
