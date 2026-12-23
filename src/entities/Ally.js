import * as THREE from 'three';
import { Child } from './Child.js';
import { part, mat } from '../world/materials.js';
import { WEAPON_MODELS } from '../world/models.js';
import { angleDiff, rand } from '../core/math.js';

// İnsan birliğinin üyeleri. Çocuklar gibi oyuncuyu takip eder ve araca biner, ayrıca ateş eder.
// Ölmezler: canları bitince yere çöker, biraz sonra yeniden ayağa kalkarlar.
export const ALLIES = {
  defne: { name: 'Yüzbaşı Defne', short: 'Defne', coat: '#33691e', hat: '#1b5e20', hair: '#4e342e', skin: '#e0ac69', weapon: 'smg', fire: 0.55, damage: 15 },
  mert: { name: 'Mühendis Mert', short: 'Mert', coat: '#ef6c00', hat: '#fdd835', hair: '#212121', skin: '#f1c27d', weapon: 'shotgun', fire: 1.3, damage: 30 },
  nil: { name: 'Doktor Nil', short: 'Nil', coat: '#eceff1', hat: '#e53935', hair: '#bf360c', skin: '#f5d0a9', weapon: 'pistol', fire: 0.9, damage: 15, healer: true },
};

const RANGE = 24;
const DOWN_TIME = 9;
const HEAL_EVERY = 12;
const HEAL_AMOUNT = 12;

export class Ally extends Child {
  // opts.suit: Ay'da uzay giysisi giyer
  constructor(game, id, x, z, opts = {}) {
    const a = ALLIES[id];
    super(game, x, z, { name: a.short, coat: opts.suit ? '#eceff1' : a.coat, pitch: 1, ally: a, suit: opts.suit });
    this.id = id;
    this.ally = a;
    this.state = 'waiting'; // waiting | following | inVehicle | down
    this.health = 150;
    this.maxHealth = 150;
    this.shootCd = rand(0.5, 1.5);
    this.downTime = 0;
    this.healT = HEAL_EVERY;
    this.target = null;
  }

  buildMesh(opts) {
    const a = opts.ally;
    const suit = opts.suit;
    const g = new THREE.Group();
    const inner = new THREE.Group();
    g.add(inner);
    this.inner = inner;
    const pants = suit ? '#cfd8dc' : '#37474f';
    this.legL = new THREE.Group();
    this.legR = new THREE.Group();
    for (const [leg, s] of [[this.legL, -1], [this.legR, 1]]) {
      leg.position.set(s * 0.13, 0.8, 0);
      part(leg, 0.2, 0.68, 0.24, 0, -0.34, 0, pants);
      part(leg, 0.22, 0.14, 0.32, 0, -0.73, -0.03, suit ? '#78909c' : '#212121');
    }
    inner.add(this.legL, this.legR);
    this.bodyMat = mat(this.coat).clone();
    part(inner, 0.56, 0.72, 0.32, 0, 1.16, 0, this.bodyMat);
    // Birlik kolluğu ve göğüs cepleri
    part(inner, 0.58, 0.08, 0.34, 0, 0.84, 0, '#212121');
    for (const x of [-0.14, 0.14]) part(inner, 0.17, 0.15, 0.04, x, 1.24, -0.17, suit ? a.coat : '#5d6b3a');
    if (suit) part(inner, 0.46, 0.56, 0.2, 0, 1.2, 0.25, '#b0bec5');
    this.armL = new THREE.Group();
    this.armR = new THREE.Group();
    for (const [arm, s] of [[this.armL, -1], [this.armR, 1]]) {
      arm.position.set(s * 0.36, 1.46, 0);
      part(arm, 0.16, 0.5, 0.18, 0, -0.24, 0, this.coat);
      part(arm, 0.17, 0.09, 0.19, 0, -0.12, 0, a.hat);
      part(arm, 0.14, 0.14, 0.15, 0, -0.55, 0, suit ? '#78909c' : a.skin);
    }
    inner.add(this.armL, this.armR);
    const gun = WEAPON_MODELS[a.weapon]();
    gun.scale.setScalar(1.4);
    gun.position.set(0, -0.62, -0.12);
    gun.rotation.x = Math.PI / 2;
    this.armR.add(gun);
    // Kafa: güler yüzlü, saç ve kask
    const head = new THREE.Group();
    head.position.y = 1.54;
    part(head, 0.42, 0.44, 0.42, 0, 0.22, 0, a.skin);
    part(head, 0.45, 0.16, 0.45, 0, 0.4, 0.02, a.hair);
    part(head, 0.45, 0.3, 0.1, 0, 0.26, 0.2, a.hair);
    for (const x of [-0.1, 0.1]) {
      part(head, 0.09, 0.1, 0.02, x, 0.24, -0.215, '#ffffff');
      part(head, 0.045, 0.06, 0.02, x, 0.235, -0.225, '#1a1a1a');
    }
    part(head, 0.16, 0.03, 0.02, 0, 0.09, -0.215, '#8d3b2f');
    if (suit) part(head, 0.6, 0.62, 0.6, 0, 0.24, 0, mat('#b3e5fc', { transparent: true, opacity: 0.25, depthWrite: false }));
    else {
      part(head, 0.48, 0.14, 0.48, 0, 0.49, 0, a.hat);
      part(head, 0.48, 0.04, 0.16, 0, 0.44, -0.28, a.hat);
      if (a.healer) {
        part(head, 0.16, 0.05, 0.02, 0, 0.5, -0.25, '#ffffff');
        part(head, 0.05, 0.14, 0.02, 0, 0.5, -0.252, '#ffffff');
      }
    }
    inner.add(head);
    g.position.copy(this.pos);
    this.mesh = g;
    this.game.scene.add(g);
  }

  get center() {
    return new THREE.Vector3(this.pos.x, this.pos.y + 1.1, this.pos.z);
  }

  get joined() {
    return this.state !== 'waiting';
  }

  join() {
    this.follow();
    this.lastPos.copy(this.pos);
  }

  takeDamage(amount) {
    if (this.state !== 'following' || amount <= 0) return;
    this.health = Math.max(0, this.health - amount);
    this.hurt = 0.2;
    if (this.health > 0) return;
    this.state = 'down';
    this.downTime = DOWN_TIME;
    this.game.hud.toast(`${this.name} yere düştü, birazdan kalkar`);
  }

  update(dt) {
    const g = this.game;
    this.cryTimer = 99; // çocuk sesi çıkarmaz
    if (this.state === 'waiting') {
      this.facePlayer(dt);
      this.animate(dt, 0);
      this.shoot(dt);
      return;
    }
    if (this.state === 'down') {
      this.downTime -= dt;
      this.hurt = 0;
      this.bodyMat.emissive.setRGB(0, 0, 0);
      this.inner.position.y += (-0.45 - this.inner.position.y) * Math.min(1, dt * 6);
      this.inner.rotation.x += (0.45 - this.inner.rotation.x) * Math.min(1, dt * 6);
      if (this.downTime <= 0) {
        this.state = 'following';
        this.health = this.maxHealth * 0.6;
        this.trail = [];
        this.blockedTime = 0;
        g.hud.toast(`${this.name} ayağa kalktı!`);
      }
      return;
    }
    super.update(dt);
    if (this.state !== 'following') return;
    this.health = Math.min(this.maxHealth, this.health + dt * 3);
    // Koltuksuz araca binildiyse ya da çok geride kaldıysa oyuncu inince yetişir
    const p = g.player;
    if (!p.vehicle && Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z) > 34) this.catchUp();
    this.shoot(dt);
    if (this.ally.healer) this.heal(dt);
  }

  facePlayer(dt) {
    const p = this.game.player.pos;
    this.yaw += angleDiff(this.yaw, Math.atan2(p.x - this.pos.x, p.z - this.pos.z)) * Math.min(1, dt * 4);
  }

  // En yakın görünen düşman
  findTarget() {
    const g = this.game;
    let best = null;
    let bd = RANGE;
    for (const z of g.zombies.list) {
      if (!z.alive || z.type.passive || z.friend || z.shielded || z.surrender) continue;
      const d = Math.hypot(z.pos.x - this.pos.x, z.pos.z - this.pos.z);
      if (d >= bd) continue;
      const c = z.chestPos;
      if (!g.collision.lineOfSight(this.pos.x, 1.4, this.pos.z, c.x, c.y, c.z)) continue;
      bd = d;
      best = z;
    }
    return best;
  }

  shoot(dt) {
    const g = this.game;
    this.shootCd -= dt;
    if (this.target && this.target.alive) {
      // Nişan alırken hedefe döner
      const z = this.target;
      this.yaw += angleDiff(this.yaw, Math.atan2(z.pos.x - this.pos.x, z.pos.z - this.pos.z)) * Math.min(1, dt * 8);
      this.armR.rotation.x = Math.PI / 2;
      this.mesh.rotation.y = this.yaw + Math.PI;
    }
    if (this.shootCd > 0) return;
    this.target = this.findTarget();
    if (!this.target) {
      this.shootCd = 0.4;
      return;
    }
    this.shootCd = this.ally.fire * rand(0.8, 1.3);
    const from = new THREE.Vector3(this.pos.x + Math.sin(this.yaw) * 0.7, 1.45, this.pos.z + Math.cos(this.yaw) * 0.7);
    const to = this.target.chestPos;
    g.audio.play(this.ally.weapon, from, 0.45);
    // Bazen ıskalar: asıl iş oyuncuda kalır
    if (Math.random() < 0.35) to.add(new THREE.Vector3(rand(-1, 1), rand(-0.3, 0.8), rand(-1, 1)));
    else g.zombies.damage(this.target, this.ally.damage, 'body', 'bullet', to.clone().sub(from).normalize());
    g.particles.tracer(from, to, '#b9f6ca');
  }

  // Doktor yakındaki oyuncuyu arada bir iyileştirir
  heal(dt) {
    this.healT -= dt;
    const p = this.game.player;
    if (this.healT > 0 || p.health >= 85 || !p.alive) return;
    if (Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z) > 8) return;
    this.healT = HEAL_EVERY;
    p.health = Math.min(100, p.health + HEAL_AMOUNT);
    this.game.hud.toast(`${this.name} seni iyileştirdi (+${HEAL_AMOUNT} can)`);
    this.game.audio.play('pickup');
  }
}

// Birliğin ortak işleri: takip sırası, HUD satırları, kayıt
export class Squad {
  constructor(game) {
    this.game = game;
    this.members = [];
    game.children = this.members;
  }

  add(id, x, z, opts) {
    const a = new Ally(this.game, id, x, z, opts);
    this.members.push(a);
    return a;
  }

  get(id) {
    return this.members.find((a) => a.id === id) || null;
  }

  // Oyuncunun çevresine dizilmiş olarak katılırlar
  gather(ids, opts) {
    const p = this.game.player.pos;
    ids.forEach((id, i) => {
      const a = this.get(id) || this.add(id, p.x, p.z, opts);
      const side = i % 2 ? 1 : -1;
      a.pos.set(p.x + side * (1.4 + Math.floor(i / 2)), 0, p.z + 1.6);
      a.join();
      a.mesh.position.copy(a.pos);
    });
  }

  update(dt) {
    let order = 0;
    for (const a of this.members) {
      a.order = a.state === 'following' ? order++ : 0;
      a.update(dt);
    }
  }

  counters() {
    return this.members.filter((a) => a.joined).map((a) => ({
      label: a.name.toLocaleUpperCase('tr-TR'),
      value: a.state === 'down' ? 'YERDE' : a.state === 'inVehicle' ? 'ARAÇTA' : `${Math.ceil(a.health)}`,
      frac: a.health / a.maxHealth,
      color: a.ally.hat,
    }));
  }

  saveState() {
    return this.members.map((a) => ({ id: a.id, joined: a.joined }));
  }

  restore(list, opts) {
    this.gather((list || []).filter((s) => s.joined).map((s) => s.id), opts);
  }

  dispose() {
    for (const a of this.members) a.remove();
    this.members.length = 0;
    this.game.children = [];
  }
}
