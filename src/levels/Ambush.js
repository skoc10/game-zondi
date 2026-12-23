import { rand } from '../core/math.js';

// Yolda pusu: göreve giderken arada bir Dr. Kaos'un zombileşmiş klonları oyuncunun önüne çıkar.
const FIRST = 14;
const EVERY = [38, 55];
const LINES = [
  ['Kaos Klonu', 'Patron bizi yarattı! Buradan geçemezsin!'],
  ['Kaos Klonu', 'Ben Dr. Kaos! Hayır, ben Dr. Kaos! Hepimiz Dr. Kaos!'],
  ['Kaos Klonu', 'Örneklerimizi geri ver!'],
];

export class Ambush {
  constructor(game, max = 4) {
    this.game = game;
    this.timer = FIRST;
    this.left = max;
    this.line = 0;
  }

  update(dt) {
    const g = this.game;
    if (this.left <= 0 || !g.player.alive) return false;
    this.timer -= dt;
    if (this.timer > 0) return false;
    if (!this.spring()) {
      this.timer = 3;
      return false;
    }
    this.left--;
    this.timer = rand(EVERY[0], EVERY[1]);
    return true;
  }

  // Oyuncunun gittiği yönde, görünür uzaklıkta iki klon ve bir yaylı zombi
  spring() {
    const g = this.game;
    const p = g.player;
    const yaw = p.vehicle ? p.vehicle.state.yaw : p.yaw;
    const spots = [];
    for (let k = 0; k < 30 && spots.length < 3; k++) {
      const a = yaw + rand(-0.6, 0.6);
      const r = rand(30, 42);
      const x = p.pos.x - Math.sin(a) * r;
      const z = p.pos.z - Math.cos(a) * r;
      if (Math.abs(x) > 215 || Math.abs(z) > 215 || g.collision.blockedAt(x, z, 0.8, 2)) continue;
      spots.push([x, z]);
    }
    if (spots.length < 2) return false;
    spots.forEach(([x, z], i) => g.zombies.spawn(i < 2 ? 'kaosKlon' : 'spring', x, z, { alerted: true, spawned: true }));
    const [from, text] = LINES[this.line++ % LINES.length];
    g.hud.banner('PUSU! KAOS KLONLARI', 2.5);
    g.radio.say(from, text, 4);
    return true;
  }
}
