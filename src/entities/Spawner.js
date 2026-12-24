import { pickWeighted, rand, chance } from '../core/math.js';
import { MAP_HALF, CAR_POS } from '../world/World.js';
import { BASE } from '../world/regions.js';
import { shiftPoint } from '../world/layout.js';

// Bölüme göre ortaya çıkan özel zombiler [tür, ağırlık, kaçıncı saniyeden sonra]
const SPECIAL_ZOMBIES = {
  2: [['spring', 1.2, 170]],
  3: [['spring', 1.5, 20], ['ice', 1.2, 40]],
  4: [['iron', 1.5, 0], ['ice', 1.5, 0], ['fire', 1.5, 0], ['volt', 1.2, 0], ['spring', 1.5, 0], ['kaosKlon', 1.5, 0]],
  5: [['spring', 1, 90], ['ice', 1, 150], ['fire', 1, 200], ['volt', 1, 250], ['iron', 1, 300]],
  6: [['iron', 1.5, 0], ['ice', 1.5, 20], ['fire', 1.2, 40], ['volt', 1.2, 60], ['spring', 1.5, 0], ['kaosKlon', 1, 30]],
};

// Zombi doğurucu: zamanla zorlaşır, gece iki kat hızlı.
export class Spawner {
  constructor(zombies, collision) {
    this.zombies = zombies;
    this.collision = collision;
    this.reset();
  }

  reset() {
    this.timer = 4;
    this.elapsed = 0;
    this.firstGunner = false;
  }

  typeWeights(night, nearBase = false) {
    const e = this.elapsed;
    const w = [['normal', 10], ['small', e > 20 ? 4 : 1]];
    // Askeri üs çevresinde asker ve zırhlı zombiler çoğalır
    if (nearBase) w.push(['soldier', 7], ['armored', 3]);
    if (e > 15) w.push(['cone', 2], ['crawler', 1.5]);
    if (e > 25) w.push(['gunner', 3], ['armless', 2]);
    if (e > 40) w.push(['bucket', 2 + night]);
    if (e > 50) w.push(['exploder', 2.5]);
    if (e > 80) w.push(['armored', 2 + night * 2]);
    if (e > 100) w.push(['big', 1 + night * 2.5]);
    for (const [type, weight, from] of SPECIAL_ZOMBIES[this.zombies.game.level] || []) if (e > from) w.push([type, weight]);
    return w;
  }

  soldierWeapon() {
    return pickWeighted([['smg', 25], ['ak47', 22], ['m4', 18], ['shotgun', 25], ['rocket', this.elapsed > 90 ? 15 : 3]]);
  }

  gunnerWeapon() {
    const e = this.elapsed;
    const w = [['pistol', 55], ['shotgun', e > 60 ? 25 : 5], ['smg', e > 90 ? 18 : 0], ['deagle', e > 45 ? 12 : 3], ['ak47', e > 120 ? 12 : 0]];
    if (e > 150) w.push(['rocket', 6]);
    return pickWeighted(w);
  }

  // Oyuncunun 35–140 m çevresinde alana eşit dağılmış bir nokta; her bölgeye sınırlı zombi
  findSpot(player, night, minD = 35, maxD = 140) {
    const cellCap = night > 0.5 ? 2 : 1;
    for (let i = 0; i < 30; i++) {
      const a = rand(0, Math.PI * 2);
      const d = Math.sqrt(rand(minD * minD, maxD * maxD));
      const x = player.pos.x - Math.sin(a) * d;
      const z = player.pos.z - Math.cos(a) * d;
      if (Math.abs(x) > MAP_HALF - 2 || Math.abs(z) > MAP_HALF - 2) continue;
      if (Math.hypot(x - CAR_POS.x, z - CAR_POS.z) < 25) continue;
      // Yakındaysa oyuncunun görüş alanında doğmasın
      if (d < 60) {
        const fx = -Math.sin(player.yaw);
        const fz = -Math.cos(player.yaw);
        if (((x - player.pos.x) * fx + (z - player.pos.z) * fz) / d > 0.3) continue;
      }
      if (this.collision.blockedAt(x, z, 0.8, 2)) continue;
      if (this.zombies.countNear(x, z, 30) >= cellCap) continue;
      return { x, z, d };
    }
    return null;
  }

  spawnOne(player, night, typeKey = null) {
    // Oyuncunun yanı kalabalıksa sadece uzağa doğur
    const crowded = this.zombies.countNear(player.pos.x, player.pos.z, 40) >= (night > 0.5 ? 10 : 6);
    const spot = this.findSpot(player, night, crowded ? 70 : 35);
    if (!spot) return null;
    const nearBase = Math.hypot(player.pos.x - BASE.x, player.pos.z - BASE.z) < BASE.half + 60;
    const type = typeKey || pickWeighted(this.typeWeights(night, nearBase));
    // Çoğu zombi kendi bölgesinde dolaşır; gece bir kısmı avlanır
    const wantAlert = spot.d < 70 && (night > 0.5 ? chance(0.4) : chance(0.05));
    const opts = { alerted: wantAlert && this.zombies.canChase(), spawned: true };
    if (type === 'gunner') opts.weapon = this.gunnerWeapon();
    if (type === 'soldier') opts.weapon = this.soldierWeapon();
    // Küçükler ikili gelir
    if (type === 'small' && chance(0.5)) this.zombies.spawn('small', spot.x + rand(-2, 2), spot.z + rand(-2, 2), opts);
    return this.zombies.spawn(type, spot.x, spot.z, opts);
  }

  // Başlangıçta haritaya serpiştirilmiş zombiler
  populate() {
    const z = this.zombies;
    // Özgün haritadaki noktalar; rastgele haritada bölgeleriyle birlikte taşınır
    const spots = [
      [9, -24, 'gunner'], [-12, 10, 'normal'], [13, -14, 'normal'], [-8, -30, 'small'],
      [24, -48, 'normal'], [30, -36, 'gunner'], [-50, 40, 'normal'], [-58, 35, 'normal'],
      [-60, -66, 'normal'], [-38, -22, 'small'], [48, 26, 'normal'], [68, -18, 'gunner'],
      [-22, 70, 'normal'], [5, -80, 'normal'], [-80, 10, 'normal'], [80, 60, 'normal'],
      [40, -90, 'exploder'], [-70, -40, 'normal'], [20, 80, 'normal'],
    ];
    // Köy, barikat ve askeri üs (özgün koordinatlar)
    const vx = -150;
    const vz = 20;
    const bx = 150;
    const bz = -150;
    const BZ = 160;
    spots.push(
      [vx + 20, vz, 'normal'], [vx - 5, vz + 6, 'normal'], [vx - 25, vz - 4, 'gunner'],
      [vx + 8, vz - 10, 'small'], [vx - 30, vz + 10, 'exploder'], [vx - 15, vz - 30, 'normal'],
      [4, BZ - 6, 'normal'], [-6, BZ + 10, 'soldier'], [10, BZ + 12, 'normal'],
      [bx - 30, bz, 'soldier'], [bx, bz - 20, 'soldier'], [bx + 20, bz + 10, 'soldier'], [bx + 10, bz + 30, 'armored'],
      [bx - 20, bz + 30, 'normal'], [bx + 5, bz + 5, 'big'],
      [120, -80, 'normal'], [170, -80, 'normal'], [-60, 150, 'normal'], [-120, -120, 'normal'], [150, 88, 'normal'],
      // Hastane, karakol, market, tamirhane, telsiz kulesi, itfaiye
      [-38, -110, 'normal'], [44, -112, 'soldier'], [-162, 98, 'normal'], [134, 36, 'normal'], [150, -24, 'gunner'], [44, 156, 'normal'],
    );
    for (const [x0, zz0, type] of spots) {
      const [x, zz] = shiftPoint(x0, zz0);
      if (this.collision.blockedAt(x, zz, 0.6, 2)) continue;
      const opts = {};
      // Başlangıç yakınındaki ilk silahlı zombi hep tabancalı (erken silah)
      if (type === 'gunner') opts.weapon = x0 === 9 || chance(0.6) ? 'pistol' : 'shotgun';
      if (type === 'soldier') opts.weapon = pickWeighted([['smg', 25], ['ak47', 20], ['m4', 20], ['shotgun', 35]]);
      z.spawn(type, x, zz, opts);
    }
  }

  update(dt, player, night) {
    this.elapsed += dt;
    this.timer -= dt;
    this.zombies.chaseCap = night > 0.5 ? 12 : 8;
    // Uzakta kalmış, doğurucunun getirdiği zombileri temizle
    this.cleanupTimer = (this.cleanupTimer || 0) - dt;
    if (this.cleanupTimer <= 0) {
      this.cleanupTimer = 2;
      this.zombies.despawnFar(player.pos, 170);
    }
    if (this.timer > 0 || !player.alive || this.disabled) return;
    const difficulty = Math.min(1, this.elapsed / 600);
    // Sınır oyuncunun 150 m çevresini sayar; zombiler bu alana yayılır
    const boost = this.boost || 1;
    const maxActive = Math.min(34 * boost, Math.round((12 + difficulty * 7) * (1 + night * 0.5) * boost));
    const interval = ((night > 0.5 ? 1.0 : 1.8) * (1 - difficulty * 0.3)) / boost;
    this.timer = interval * rand(0.7, 1.3);
    if (this.zombies.countNear(player.pos.x, player.pos.z, 150) >= maxActive) return;
    // İlk silahlı zombiyi garanti et
    if (!this.firstGunner && this.elapsed > 30) {
      this.firstGunner = true;
      this.spawnOne(player, night, 'gunner');
      return;
    }
    this.spawnOne(player, night);
  }
}
