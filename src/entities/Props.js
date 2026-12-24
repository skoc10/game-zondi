import * as THREE from 'three';
import { boxFromBase } from '../core/Collision.js';
import { voxelMesh } from '../world/voxels.js';
import { rand, clamp } from '../core/math.js';

// Elde taşınabilen, bırakılabilen ve fırlatılabilen eşyalar.
// Bırakılan eşya çarpışma kutusu olur (zombileri durdurur, barikat yapılır).
// Kırmızı variller de taşınır: fırlatılıp vurulunca patlar.
export const PROP_KINDS = {
  box: { name: 'Karton kutu', w: 0.7, h: 0.6, d: 0.7, hp: 20, mass: 0.6, damage: 25 },
  tire: { name: 'Lastik', w: 0.85, h: 0.32, d: 0.85, hp: Infinity, mass: 0.9, damage: 35 },
  chair: { name: 'Sandalye', w: 0.5, h: 0.95, d: 0.5, hp: 30, mass: 0.7, damage: 30 },
  pallet: { name: 'Palet', w: 1.1, h: 0.16, d: 0.9, hp: 30, mass: 0.8, damage: 30 },
  barrier: { name: 'Bariyer', w: 1.2, h: 0.8, d: 0.32, hp: 45, mass: 1.0, damage: 40 },
};
const BARREL = { name: 'Varil', w: 0.85, h: 1.1, d: 0.85, mass: 1.2, damage: 40 };

const GRAVITY = 18;
const tmp = new THREE.Vector3();

function propModel(kind) {
  return voxelMesh((v) => {
    switch (kind) {
      case 'box':
        v.add(0.7, 0.6, 0.7, 0, 0.3, 0, '#b08850');
        v.add(0.72, 0.06, 0.12, 0, 0.6, 0, '#c9a86a');
        v.add(0.12, 0.3, 0.02, 0.2, 0.32, -0.36, '#8a6a3a');
        break;
      case 'tire':
        v.add(0.85, 0.32, 0.18, 0, 0.16, -0.33, '#1c1c1c');
        v.add(0.85, 0.32, 0.18, 0, 0.16, 0.33, '#1c1c1c');
        v.add(0.18, 0.32, 0.5, -0.33, 0.16, 0, '#1c1c1c');
        v.add(0.18, 0.32, 0.5, 0.33, 0.16, 0, '#1c1c1c');
        v.add(0.5, 0.1, 0.5, 0, 0.12, 0, '#9e9e9e');
        break;
      case 'chair':
        v.add(0.5, 0.06, 0.5, 0, 0.48, 0, '#8d6e63');
        for (const [x, z] of [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]]) v.add(0.05, 0.48, 0.05, x, 0.24, z, '#6d4c41');
        v.add(0.5, 0.45, 0.05, 0, 0.73, 0.22, '#8d6e63');
        break;
      case 'pallet':
        for (const z of [-0.36, -0.12, 0.12, 0.36]) v.add(1.1, 0.04, 0.16, 0, 0.14, z, '#a1887f');
        for (const x of [-0.45, 0, 0.45]) v.add(0.12, 0.12, 0.9, x, 0.06, 0, '#8d6e63');
        break;
      default:
        v.add(1.2, 0.5, 0.3, 0, 0.35, 0, '#ff6f00');
        for (const x of [-0.4, 0, 0.4]) v.add(0.16, 0.5, 0.31, x, 0.35, 0, '#f5f5f5');
        v.add(0.12, 0.1, 0.4, -0.5, 0.05, 0, '#333');
        v.add(0.12, 0.1, 0.4, 0.5, 0.05, 0, '#333');
    }
  });
}

export class PropManager {
  constructor(game) {
    this.game = game;
    this.list = [];
    this.held = null; // { obj, barrel }
    this.flying = [];
  }

  spawn(kind, x, z, yaw = rand(0, Math.PI * 2)) {
    const spec = PROP_KINDS[kind];
    const mesh = new THREE.Group();
    mesh.add(propModel(kind));
    this.game.scene.add(mesh);
    const prop = { kind, spec, mesh, pos: new THREE.Vector3(x, 0, z), yaw, hp: spec.hp, alive: true, box: null };
    this.place(prop, x, z, 0);
    this.list.push(prop);
    return prop;
  }

  // Haritaya serpiştir: evlerin, yolların çevresi dahil rastgele
  scatter(count = 28) {
    const kinds = ['box', 'box', 'box', 'tire', 'tire', 'chair', 'pallet', 'barrier'];
    for (let k = 0, made = 0; k < 400 && made < count; k++) {
      const x = rand(-205, 205);
      const z = rand(-205, 205);
      if (this.game.collision.blockedAt(x, z, 1.2, 2)) continue;
      // Yapıların kapısını kapatmasın
      if ((this.game.world.places || []).some((q) => Math.hypot(x - q.doorX, z - q.doorZ) < 3.5)) continue;
      this.spawn(kinds[made % kinds.length], x, z);
      made++;
    }
  }

  // Varillerin özelliği yok: varil sayılır
  nameOf(obj) {
    return (obj.spec || BARREL).name;
  }

  specOf(obj) {
    return obj.spec || BARREL;
  }

  // Oyuncunun önündeki, alınabilir en yakın eşya
  nearest(pos, fwd, range = 2.3) {
    let best = null;
    let bd = range;
    const consider = (obj, p, barrel) => {
      const dx = p.x - pos.x;
      const dz = p.z - pos.z;
      const d = Math.hypot(dx, dz);
      if (d > bd) return;
      // Arkadaki eşyalar seçilmesin
      if (d > 0.8 && (dx * fwd.x + dz * fwd.z) / d < 0.2) return;
      bd = d;
      best = { obj, barrel };
    };
    for (const p of this.list) if (p.alive) consider(p, p.pos, false);
    for (const b of this.game.world.barrels) if (b.alive && b.fuse < 0) consider(b, b.pos, true);
    return best;
  }

  pickUp(target) {
    const g = this.game;
    const obj = target.obj;
    if (obj.box) g.collision.remove(obj.box);
    obj.box = null;
    obj.carried = true;
    this.held = { obj, barrel: target.barrel };
    g.player.carryMult = target.barrel ? 0.75 : 0.88;
    g.audio.play('wood', obj.pos, 0.5, 1.4);
  }

  // Eşyayı (x, z) noktasına koy ve çarpışma kutusu ver
  place(obj, x, z, y = 0, barrel = false) {
    const g = this.game;
    obj.pos.set(x, y, z);
    obj.carried = false;
    obj.mesh.position.set(x, y, z);
    obj.mesh.rotation.set(0, barrel ? 0 : obj.yaw, 0);
    const s = barrel ? BARREL : obj.spec;
    if (barrel) obj.box = g.collision.add(boxFromBase(x, y, z, s.w, s.h, s.d, { kind: 'barrel', ref: obj }));
    else {
      const c = Math.abs(Math.cos(obj.yaw));
      const sn = Math.abs(Math.sin(obj.yaw));
      obj.box = g.collision.add(boxFromBase(x, y, z, s.w * c + s.d * sn, s.h, s.w * sn + s.d * c, { kind: 'prop', ref: obj }));
    }
  }

  release() {
    const g = this.game;
    const h = this.held;
    this.held = null;
    g.player.carryMult = 1;
    return h;
  }

  // Önüne bırak; yer doluysa ayağının dibine
  drop() {
    const h = this.held;
    if (!h) return;
    const g = this.game;
    const p = g.player;
    const f = p.forward();
    let x = p.pos.x + f.x * 1.3;
    let z = p.pos.z + f.z * 1.3;
    const s = this.specOf(h.obj);
    if (g.collision.blockedAt(x, z, Math.max(s.w, s.d) * 0.45, s.h)) {
      x = p.pos.x + f.x * 0.9;
      z = p.pos.z + f.z * 0.9;
    }
    this.release();
    if (!h.barrel) h.obj.yaw = p.yaw;
    this.place(h.obj, x, z, g.collision.groundHeight(x, z, 0.3, p.pos.y + 0.5, 1), h.barrel);
    g.audio.play('wood', h.obj.pos, 0.6, 0.8);
  }

  throwHeld() {
    const h = this.held;
    if (!h) return;
    const g = this.game;
    const p = g.player;
    const fwd = p.forward();
    const s = this.specOf(h.obj);
    const k = 1 / Math.sqrt(s.mass);
    this.release();
    const vel = fwd.clone().multiplyScalar(14 * k).add(new THREE.Vector3(0, 3.5 * k, 0));
    vel.x += p.vel.x * 0.5;
    vel.z += p.vel.z * 0.5;
    this.flying.push({ obj: h.obj, barrel: h.barrel, vel, spin: rand(4, 8), age: 0, hit: new Set() });
    g.audio.play('throw');
    g.input.rumble(0.3, 0.2, 80);
  }

  // Kurşun, patlama ya da araç: hafif eşyalar kırılır
  damage(prop, dmg) {
    if (!prop.alive || !Number.isFinite(prop.hp)) return;
    prop.hp -= dmg;
    if (prop.hp <= 0) this.breakProp(prop);
  }

  breakProp(prop) {
    if (!prop.alive) return;
    const g = this.game;
    if (prop.kind === 'tire') return;
    prop.alive = false;
    if (prop.box) g.collision.remove(prop.box);
    prop.box = null;
    g.scene.remove(prop.mesh);
    if (this.held && this.held.obj === prop) this.release();
    g.audio.play('wood', prop.pos);
    g.particles.emit({ pos: prop.pos.clone().setY(0.4), count: 14, colors: prop.kind === 'barrier' ? ['#ff6f00', '#f5f5f5'] : ['#b08850', '#8d6e63', '#a1887f'], speed: 4, up: 3, life: 1, size: 0.12, gravity: 14 });
  }

  onExplosion(p, radius) {
    for (const prop of this.list) {
      if (prop.alive && !prop.carried && prop.pos.distanceTo(p) < radius * 0.8) this.breakProp(prop);
    }
  }

  update(dt) {
    const g = this.game;
    const p = g.player;
    // Eldeki eşya: kameranın önünde, biraz aşağıda
    if (this.held) {
      const obj = this.held.obj;
      if (!p.alive || p.vehicle || (this.held.barrel && !obj.alive)) {
        if (this.held.barrel && !obj.alive) this.release();
        else this.drop();
      } else {
        const f = p.forward();
        const eye = p.eye;
        const s = this.specOf(obj);
        const y = eye.y - 0.85 - s.h * 0.5 + Math.abs(Math.sin(p.bobPhase)) * 0.04 * p.bob;
        obj.pos.set(eye.x + f.x * 1.2, Math.max(0, y), eye.z + f.z * 1.2);
        obj.mesh.position.copy(obj.pos);
        obj.mesh.rotation.set(0, p.yaw, 0);
      }
    }
    // Havadaki eşyalar
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const f = this.flying[i];
      const obj = f.obj;
      f.age += dt;
      if (f.barrel && !obj.alive) {
        this.flying.splice(i, 1);
        continue;
      }
      f.vel.y -= GRAVITY * dt;
      const ox = obj.pos.x;
      const oz = obj.pos.z;
      obj.pos.addScaledVector(f.vel, dt);
      obj.mesh.position.copy(obj.pos);
      obj.mesh.rotation.x += f.spin * dt;
      // Zombiye çarpma
      const s = this.specOf(obj);
      for (const z of g.zombies.list) {
        if (!z.alive || f.hit.has(z)) continue;
        const c = z.chestPos;
        if (Math.hypot(c.x - obj.pos.x, c.z - obj.pos.z) > z.radius + 0.55 || Math.abs(c.y - obj.pos.y) > 1.1 * z.scale) continue;
        f.hit.add(z);
        const speed = f.vel.length();
        if (f.barrel) {
          g.explosives.triggerBarrel(obj, 0.01);
          break;
        }
        tmp.set(f.vel.x, 0, f.vel.z).normalize();
        z.knock.addScaledVector(tmp, (6 * s.mass) / z.scale);
        const r = g.zombies.damage(z, s.damage * clamp(speed / 12, 0.5, 1.3), 'body', 'melee', tmp);
        g.particles.blood(c, tmp.clone().multiplyScalar(-0.5), 8);
        g.audio.play('hit', z.pos, 1);
        g.hud.hitMarker(r.killed);
        f.vel.multiplyScalar(0.35);
      }
      // Duvara çarpınca sek
      if (obj.pos.y < 2.5 && g.collision.blockedAt(obj.pos.x, obj.pos.z, 0.3, obj.pos.y + 0.3)) {
        obj.pos.x = ox;
        obj.pos.z = oz;
        f.vel.x *= -0.25;
        f.vel.z *= -0.25;
      }
      // Yere inince yerleşir
      const ground = g.collision.groundHeight(obj.pos.x, obj.pos.z, 0.3, obj.pos.y + 0.3, 0.6);
      if (obj.pos.y <= ground && f.vel.y < 0) {
        this.flying.splice(i, 1);
        if (f.barrel && f.age > 0.05 && Math.abs(f.vel.y) > 9) {
          // Sert düşen varil patlar
          g.explosives.triggerBarrel(obj, 0.01);
        }
        if (!f.barrel) obj.yaw = rand(0, Math.PI * 2);
        this.place(obj, obj.pos.x, obj.pos.z, ground, f.barrel);
        g.audio.play('wood', obj.pos, 0.5, 0.7);
      }
    }
  }

  // Kayıt: yerdeki eşyalar ve yeri değişmiş variller
  serialize() {
    const g = this.game;
    const props = this.list.filter((p) => p.alive).map((p) => ({ k: p.kind, x: Math.round(p.pos.x * 10) / 10, z: Math.round(p.pos.z * 10) / 10, yaw: Math.round(p.yaw * 100) / 100 }));
    const barrels = [];
    g.world.barrels.forEach((b, i) => {
      if (b.alive && b.home && (Math.abs(b.home.x - b.pos.x) > 0.05 || Math.abs(b.home.z - b.pos.z) > 0.05)) barrels.push({ i, x: Math.round(b.pos.x * 10) / 10, z: Math.round(b.pos.z * 10) / 10 });
    });
    return { props, barrels };
  }

  restore(data) {
    const g = this.game;
    for (const p of this.list) {
      if (p.box) g.collision.remove(p.box);
      g.scene.remove(p.mesh);
    }
    this.list = [];
    this.held = null;
    this.flying = [];
    for (const s of (data && data.props) || []) if (PROP_KINDS[s.k]) this.spawn(s.k, s.x, s.z, s.yaw || 0);
    for (const s of (data && data.barrels) || []) {
      const b = g.world.barrels[s.i];
      if (!b || !b.alive) continue;
      if (b.box) g.collision.remove(b.box);
      this.place(b, s.x, s.z, 0, true);
    }
  }
}
