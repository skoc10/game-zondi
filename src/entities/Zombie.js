import * as THREE from 'three';
import { hearing, HEAR_CAP } from '../weapons/noise.js';
import { ZOMBIE_TYPES, GUNNER_WEAPONS, EXPLODER_BLAST } from './zombieTypes.js';
import { damageZombie } from '../core/combat.js';
import { rayAABB } from '../core/Collision.js';
import { clamp, damp, angleDiff, rand, chance } from '../core/math.js';
import { MAP_HALF } from '../world/World.js';
import { part, mat, glowMat } from '../world/materials.js';
import { WEAPON_MODELS, laserModel, flaskModel } from '../world/models.js';
import { buildZombieModel, disposeZombieMesh } from './zombieModel.js';
import { buildCreatureModel } from './creatureModels.js';
import { BOX_GEO } from '../world/materials.js';

const tmp = new THREE.Vector3();

export class Zombie {
  constructor(typeKey, x, z, opts = {}) {
    const t = ZOMBIE_TYPES[typeKey];
    this.typeKey = typeKey;
    this.type = t;
    this.scale = t.scale;
    this.radius = 0.38 * t.scale;
    this.height = 2.15 * t.scale;
    this.pos = new THREE.Vector3(x, 0, z);
    this.vel = new THREE.Vector3();
    this.knock = new THREE.Vector3();
    this.yaw = Math.random() * Math.PI * 2;
    this.health = t.hp;
    this.maxHealth = t.hp;
    this.armor = t.armor || 0;
    this.helmet = t.helmet || 0;
    this.alive = true;
    this.alerted = !!opts.alerted;
    this.weapon = opts.weapon || null;
    this.attackCd = 0;
    this.shootCd = rand(1, 2);
    this.burstLeft = 0;
    this.burstCd = 0;
    this.fuse = -1;
    this.phase = Math.random() * 10;
    this.attackAnim = 0;
    this.wanderTarget = null;
    this.wanderTimer = 0;
    this.stuckTimer = 0;
    this.sidestep = 0;
    this.sideSign = 1;
    this.lastPos = this.pos.clone();
    this.groanTimer = rand(2, 8);
    this.flash = 0;
    this.deadTime = 0;
    this.headless = false;
    this.strafeSign = chance(0.5) ? 1 : -1;
    this.buildMesh();
  }

  buildMesh() {
    const t = this.type;
    if (t.creature) {
      // Ay canlıları: kendi modeli ve kendi hareketi
      const g = buildCreatureModel(this);
      g.scale.setScalar(this.scale);
      g.position.copy(this.pos);
      this.mesh = g;
      return;
    }
    if (!t.human && !t.alien) {
      // Zombiler: ayrıntılı kutu modeli
      const g = buildZombieModel(this);
      this.attachWeapon();
      g.scale.setScalar(this.scale);
      g.position.copy(this.pos);
      this.mesh = g;
      return;
    }
    const g = new THREE.Group();
    this.skinMat = mat(t.skin).clone();
    const skin = this.skinMat;
    const inner = new THREE.Group();
    g.add(inner);
    this.inner = inner;
    // Bacaklar (kalçadan dönen)
    this.legL = new THREE.Group();
    this.legR = new THREE.Group();
    this.legL.position.set(-0.14, 0.82, 0);
    this.legR.position.set(0.14, 0.82, 0);
    part(this.legL, 0.22, 0.82, 0.26, 0, -0.41, 0, t.pants);
    part(this.legR, 0.22, 0.82, 0.26, 0, -0.41, 0, t.pants);
    inner.add(this.legL, this.legR);
    // Gövde
    const bodyW = t.exploder ? 0.72 : 0.6;
    part(inner, bodyW, 0.75, t.exploder ? 0.48 : 0.36, 0, 1.2, 0, t.cloth);
    part(inner, bodyW * 0.5, 0.2, 0.37, 0.08, 1.0, -0.01, skin); // yırtık gömlek
    // Kollar (omuzdan dönen, öne uzanmış)
    this.armL = new THREE.Group();
    this.armR = new THREE.Group();
    this.armL.position.set(-bodyW / 2 - 0.1, 1.5, 0);
    this.armR.position.set(bodyW / 2 + 0.1, 1.5, 0);
    part(this.armL, 0.18, 0.7, 0.2, 0, -0.33, 0, skin);
    part(this.armR, 0.18, 0.7, 0.2, 0, -0.33, 0, skin);
    inner.add(this.armL, this.armR);
    // Kafa: dikdörtgen kutu
    this.head = new THREE.Group();
    this.head.position.set(0, 1.58, 0);
    inner.add(this.head);
    const hw = t.exploder ? 0.6 : 0.46;
    const hh = t.exploder ? 0.62 : 0.6;
    this.headSize = { w: hw, h: hh };
    const headMat = t.exploder ? glowMat('#b2ff59', 0.5).clone() : skin;
    this.headMat = headMat;
    part(this.head, hw, hh, hw, 0, hh / 2, 0, headMat);
    if (t.alien) {
      // Uzaylı: uzun kafa, büyük siyah gözler, anten
      this.head.scale.set(1, 1.35, 1);
      part(this.head, 0.16, 0.2, 0.03, -0.12, hh * 0.55, -hw / 2 - 0.01, glowMat('#000000', 0).clone());
      part(this.head, 0.16, 0.2, 0.03, 0.12, hh * 0.55, -hw / 2 - 0.01, glowMat('#000000', 0).clone());
      part(this.head, 0.04, 0.04, 0.03, -0.09, hh * 0.62, -hw / 2 - 0.03, glowMat(t.gear, 3));
      part(this.head, 0.04, 0.04, 0.03, 0.15, hh * 0.62, -hw / 2 - 0.03, glowMat(t.gear, 3));
      part(this.head, 0.04, 0.3, 0.04, -0.12, hh + 0.12, 0, t.cloth);
      part(this.head, 0.04, 0.3, 0.04, 0.12, hh + 0.12, 0, t.cloth);
      part(this.head, 0.08, 0.08, 0.08, -0.12, hh + 0.3, 0, glowMat(t.gear, 2));
      part(this.head, 0.08, 0.08, 0.08, 0.12, hh + 0.3, 0, glowMat(t.gear, 2));
      // Göğüs ışığı
      part(inner, 0.18, 0.18, 0.04, 0, 1.3, -0.19, glowMat(t.gear, 2));
      if (t.flying) {
        // Drone: bacak yok, altında itici halka; havada süzülür
        this.legL.visible = false;
        this.legR.visible = false;
        part(inner, 0.9, 0.12, 0.9, 0, 0.75, 0, glowMat(t.gear, 1.5));
        inner.position.y = 0.6;
      }
      if (t.boss) {
        // Kraliçe: taç ve kalkan
        for (let i = -2; i <= 2; i++) part(this.head, 0.08, 0.22 + (2 - Math.abs(i)) * 0.08, 0.08, i * 0.1, hh + 0.1, -0.1, glowMat('#ff4081', 2));
        this.shieldMesh = new THREE.Mesh(
          new THREE.SphereGeometry(1.4, 16, 12),
          new THREE.MeshBasicMaterial({ color: '#ff4081', transparent: true, opacity: 0.2, depthWrite: false }),
        );
        this.shieldMesh.position.y = 1.1;
        inner.add(this.shieldMesh);
      }
    } else if (t.human) {
      // İnsan: saç, gözlük ve gaz maskesi
      part(this.head, hw + 0.02, 0.12, hw + 0.02, 0, hh - 0.02, 0.02, t.boss ? '#bdbdbd' : '#4e342e');
      part(this.head, 0.34, 0.12, 0.04, 0, hh * 0.64, -hw / 2 - 0.02, glowMat('#80deea', 0.4));
      part(this.head, 0.26, 0.2, 0.1, 0, hh * 0.28, -hw / 2 - 0.05, t.gear);
      part(this.head, 0.1, 0.1, 0.1, -0.15, hh * 0.22, -hw / 2 - 0.1, '#455a64');
      part(this.head, 0.1, 0.1, 0.1, 0.15, hh * 0.22, -hw / 2 - 0.1, '#455a64');
      // Önlük etekleri
      part(inner, bodyW + 0.04, 0.35, 0.38, 0, 0.72, 0, t.cloth);
      if (t.boss) {
        // Kalkan küresi (kalkan direkleri yıkılınca kaybolur)
        this.shieldMesh = new THREE.Mesh(
          new THREE.SphereGeometry(1.3, 16, 12),
          new THREE.MeshBasicMaterial({ color: '#d500f9', transparent: true, opacity: 0.22, depthWrite: false }),
        );
        this.shieldMesh.position.y = 1.1;
        inner.add(this.shieldMesh);
      }
    } else {
      const eye = glowMat(t.exploder ? '#ff6d00' : '#d4ff00', 1.5);
      part(this.head, 0.09, 0.07, 0.02, -0.11, hh * 0.62, -hw / 2 - 0.01, eye);
      part(this.head, 0.09, 0.07, 0.02, 0.11, hh * 0.62, -hw / 2 - 0.01, eye);
      part(this.head, 0.24, 0.06, 0.02, 0, hh * 0.25, -hw / 2 - 0.01, '#1b3010');
    }
    if (t.exploder) {
      // Şişkin kabarcıklar
      part(this.head, 0.18, 0.18, 0.18, 0.25, hh * 0.7, 0.1, headMat);
      part(this.head, 0.14, 0.14, 0.14, -0.24, hh * 0.4, 0.15, headMat);
    }
    // Zırh parçaları
    if (this.helmet > 0) {
      this.helmetMesh = part(this.head, hw + 0.08, 0.22, hw + 0.08, 0, hh - 0.04, 0, t.gear || '#5f6b6d');
    }
    if (this.armor > 0) {
      this.vestMesh = part(inner, bodyW + 0.08, 0.6, 0.46, 0, 1.22, 0, t.gear || '#4a5459');
    }
    this.attachWeapon();
    g.scale.setScalar(this.scale);
    g.position.copy(this.pos);
    this.mesh = g;
  }

  // Silah elde
  attachWeapon() {
    if (!this.weapon || this.weapon === 'zap') return;
    const builder = WEAPON_MODELS[this.weapon] || (this.weapon === 'flask' ? flaskModel : laserModel);
    const wm = builder();
    wm.scale.setScalar(1.6);
    wm.position.set(0, -0.66, -0.15);
    wm.rotation.x = Math.PI / 2;
    this.armR.add(wm);
  }

  // Sürünen zombinin kafası gövdenin önünde, yere yakın
  crawlHead() {
    const s = this.scale;
    const f = 0.5 * s;
    return { x: this.pos.x + Math.sin(this.yaw) * f, z: this.pos.z + Math.cos(this.yaw) * f, y0: 0.3 * s };
  }

  headBox() {
    const s = this.scale;
    if (this.type.crawler) {
      const c = this.crawlHead();
      const h = (this.headSize.w / 2 + 0.08) * s;
      return { minX: c.x - h, maxX: c.x + h, minY: c.y0, maxY: c.y0 + (this.headSize.h + 0.1) * s, minZ: c.z - h, maxZ: c.z + h };
    }
    // Görünen kafadan biraz büyük: kafa sallanması ve küçük sapmalar affedilir
    const hw = (this.headSize.w / 2 + 0.1) * s;
    const y0 = this.pos.y + ((this.headY ?? 1.58) + this.inner.position.y) * s;
    return {
      minX: this.pos.x - hw, maxX: this.pos.x + hw,
      minY: y0, maxY: y0 + (this.headSize.h + 0.12) * s,
      minZ: this.pos.z - hw, maxZ: this.pos.z + hw,
    };
  }

  bodyBox() {
    const s = this.scale;
    // Öne uzanan kolları da kapsar
    const r = (this.bodyR ?? 0.52) * s;
    if (this.type.crawler) {
      return { minX: this.pos.x - 0.6 * s, maxX: this.pos.x + 0.6 * s, minY: this.pos.y, maxY: this.pos.y + 0.6 * s, minZ: this.pos.z - 0.6 * s, maxZ: this.pos.z + 0.6 * s };
    }
    return {
      minX: this.pos.x - r, maxX: this.pos.x + r,
      minY: this.pos.y, maxY: this.pos.y + ((this.headY ?? 1.58) + this.inner.position.y) * s,
      minZ: this.pos.z - r, maxZ: this.pos.z + r,
    };
  }

  get headPos() {
    const b = this.headBox();
    return tmp.set((b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2, (b.minZ + b.maxZ) / 2).clone();
  }

  get chestPos() {
    return new THREE.Vector3(this.pos.x, (this.type.crawler ? 0.35 : this.chestY ?? 1.2) * this.scale, this.pos.z);
  }
}

export class ZombieManager {
  constructor(scene, collision, game) {
    this.scene = scene;
    this.collision = collision;
    this.game = game;
    this.list = [];
    this.chaseCap = 10;
    this.lastRoar = 0;
  }

  get aliveCount() {
    let n = 0;
    for (const z of this.list) if (z.alive) n++;
    return n;
  }

  spawn(typeKey, x, z, opts = {}) {
    if (typeKey === 'gunner' && !opts.weapon) opts.weapon = 'pistol';
    if (typeKey === 'soldier' && !opts.weapon) opts.weapon = 'smg';
    if (typeKey === 'scientist' && !opts.weapon) opts.weapon = 'laser';
    if (typeKey === 'chemist' && !opts.weapon) opts.weapon = 'flask';
    if (typeKey === 'drKaos' && !opts.weapon) opts.weapon = 'bossLaser';
    if (typeKey === 'alien' && !opts.weapon) opts.weapon = 'alienLaser';
    if (typeKey === 'alienQueen' && !opts.weapon) opts.weapon = 'queenLaser';
    if (!opts.weapon && ZOMBIE_TYPES[typeKey].weapon) opts.weapon = ZOMBIE_TYPES[typeKey].weapon;
    const zb = new Zombie(typeKey, x, z, opts);
    zb.spawned = !!opts.spawned;
    this.scene.add(zb.mesh);
    this.list.push(zb);
    return zb;
  }

  clear() {
    for (const z of this.list) this.scene.remove(z.mesh);
    this.list = [];
  }

  countNear(x, z, r) {
    let n = 0;
    for (const zb of this.list) {
      if (zb.alive && Math.abs(zb.pos.x - x) < r && Math.abs(zb.pos.z - z) < r && Math.hypot(zb.pos.x - x, zb.pos.z - z) < r) n++;
    }
    return n;
  }

  get chasingCount() {
    let n = 0;
    for (const z of this.list) if (z.alive && z.alerted) n++;
    return n;
  }

  // Aynı anda kovalayan zombi sayısı sınırlı
  canChase() {
    return this.chasingCount < this.chaseCap;
  }

  // Ses/olay: yakındaki zombiler oyuncuyu fark eder (sınır doluysa sadece çok yakındakiler)
  alert(pos, radius) {
    let chasing = this.chasingCount;
    const near = [...this.list]
      .filter((z) => z.alive && !z.alerted && !z.type.passive && z.pos.distanceTo(pos) < radius)
      .sort((a, b) => a.pos.distanceTo(pos) - b.pos.distanceTo(pos));
    for (const z of near) {
      if (chasing >= this.chaseCap && z.pos.distanceTo(pos) > 12) break;
      this.notice(z);
      chasing++;
    }
  }

  // Silah sesi: yakındakiler oyuncuyu fark eder, uzaktakiler sesin geldiği yere yürür.
  // Kaç zombinin duyduğunu döner.
  hear(pos, radius) {
    const near = this.list
      .filter((z) => z.alive && !z.alerted && !z.type.passive && !z.friend && !z.surrender && z.pos.distanceTo(pos) < radius)
      .sort((a, b) => a.pos.distanceTo(pos) - b.pos.distanceTo(pos))
      .slice(0, HEAR_CAP);
    let chasing = this.chasingCount;
    for (const z of near) {
      const d = z.pos.distanceTo(pos);
      if (hearing(d, radius) === 'notice' && (chasing < this.chaseCap || d < 12)) {
        this.notice(z);
        chasing++;
        continue;
      }
      if (!z.investigating) z.hearPause = rand(0.4, 1);
      z.investigating = true;
      z.wanderTarget = new THREE.Vector3(pos.x + rand(-4, 4), 0, pos.z + rand(-4, 4));
      z.wanderTimer = 8 + d / Math.max(0.6, z.type.speed * 0.6);
    }
    return near.length;
  }

  // Zombi oyuncuyu fark eder ve kükrer
  notice(z) {
    if (z.alerted) return;
    z.investigating = false;
    z.alerted = true;
    if (z.pos.distanceTo(this.game.player.pos) < 40) this.roar(z);
  }

  // Kükreme (sık sık üst üste binmesin diye kısıtlı)
  roar(z) {
    const now = performance.now();
    if (z.roared || now - this.lastRoar < 400) return;
    z.roared = true;
    this.lastRoar = now;
    if (z.type.alien) this.game.audio.play('alien', z.pos, 1, 1.2);
    else if (!z.type.human) this.game.audio.play('roar', z.pos, 1, z.type.pitch);
  }

  // Doğurucunun getirdiği, kovalamayan uzak zombiler kaldırılır
  despawnFar(pos, r) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const z = this.list[i];
      if (z.spawned && z.alive && !z.alerted && z.pos.distanceTo(pos) > r) {
        this.scene.remove(z.mesh);
        this.list.splice(i, 1);
      }
    }
  }

  // Işın en yakın zombiye çarparsa { zombie, part, t }
  raycast(o, d, maxT) {
    let best = maxT;
    let res = null;
    for (const z of this.list) {
      if (!z.alive || z.friend) continue;
      // Kaba ön eleme
      tmp.subVectors(z.pos, o);
      const along = tmp.x * d.x + tmp.z * d.z;
      if (along < -3 || along > best + 3) continue;
      if (!z.headless) {
        const th = rayAABB(o.x, o.y, o.z, d.x, d.y, d.z, z.headBox(), best);
        if (th < best) {
          best = th;
          res = { zombie: z, part: 'head', t: th };
        }
      }
      const tb = rayAABB(o.x, o.y, o.z, d.x, d.y, d.z, z.bodyBox(), best);
      if (tb < best) {
        best = tb;
        res = { zombie: z, part: 'body', t: tb };
      }
    }
    return res;
  }

  // cause: 'bullet' | 'melee' | 'explosion'
  damage(z, amount, part, cause = 'bullet', dir = null) {
    if (!z.alive) return { killed: false };
    // Zararsız Ay canlıları ve dost olmuş ahtapot vurulmaz
    if (z.type.passive || z.friend) {
      this.game.particles.emit({ pos: z.chestPos, count: 5, colors: ['#fff59d', '#f8bbd0', '#fff'], speed: 2, up: 1, life: 0.5, size: 0.08, glow: true, gravity: -1 });
      const now = performance.now();
      if (now - (this.friendToast || 0) > 3500) {
        this.friendToast = now;
        this.game.hud.toast(`${z.type.name} sana zarar vermez, ona ateş etme!`);
      }
      return { killed: false, friend: true };
    }
    // Kalkanlı boss: önce kalkan direkleri yıkılmalı
    if (z.shielded) {
      this.notice(z);
      const now = performance.now();
      if (now - (z.shieldFx || 0) > 150) {
        z.shieldFx = now;
        this.game.particles.emit({ pos: z.chestPos, count: 6, colors: ['#ea80fc', '#d500f9', '#fff'], speed: 3, life: 0.3, size: 0.08, glow: true, gravity: 0 });
        this.game.audio.play('shield', z.pos, 0.7);
      }
      if (now - (this.shieldToast || 0) > 4000) {
        this.shieldToast = now;
        this.game.hud.toast(z.type.alien ? 'KALKAN AKTİF! Önce pembe kristalleri yık' : 'KALKAN AKTİF! Önce mor kalkan direklerini yık');
      }
      return { killed: false, shielded: true };
    }
    const hadHelmet = z.helmet > 0;
    const hadArmor = z.armor > 0;
    const r = damageZombie(z, amount, part === 'head' ? 'head' : cause === 'explosion' || cause === 'vehicle' ? 'blast' : 'body', z.type.headMult);
    // healthFloor: görev, bu canlının ölmesine izin vermez (kurtarılacak ahtapot)
    z.health = Math.max(z.healthFloor || 0, r.health);
    z.armor = r.armor;
    z.helmet = r.helmet;
    this.notice(z);
    z.flash = 0.12;
    z.flinch = Math.min(1, (z.flinch || 0) + (part === 'head' ? 0.9 : 0.55));
    const fx = this.game.particles;
    if (hadHelmet && z.helmet <= 0 && z.helmetMesh) {
      z.helmetMesh.visible = false;
      fx.emit({ pos: z.headPos, count: 8, colors: ['#5f6b6d', '#9e9e9e'], speed: 4, up: 3, life: 0.8, size: 0.1 });
      this.game.audio.play('clank', z.pos);
    }
    if (hadArmor && z.armor <= 0 && z.vestMesh) {
      z.vestMesh.visible = false;
      fx.emit({ pos: z.chestPos, count: 10, colors: ['#4a5459', '#757575'], speed: 4, up: 2, life: 0.8, size: 0.12 });
      this.game.audio.play('clank', z.pos);
    }
    if (dir && cause !== 'explosion' && cause !== 'vehicle') {
      const k = cause === 'melee' ? 5 : 1.2;
      z.knock.x += dir.x * k / z.scale;
      z.knock.z += dir.z * k / z.scale;
    }
    if (z.health <= 0) {
      this.kill(z, cause, part, r.headshot || part === 'head');
      return { killed: true, headshot: part === 'head' };
    }
    return { killed: false, headshot: r.headshot };
  }

  kill(z, cause, part, headshot) {
    z.alive = false;
    z.deadTime = 0;
    const game = this.game;
    const fx = game.particles;
    if (z.type.exploder && (part === 'head' || cause === 'explosion' || cause === 'self')) {
      // Kafadan vurulan ya da patlamada ölen patlayan zombi yerinde patlar
      this.scene.remove(z.mesh);
      z.removed = true;
      const blast = z.type.blast || EXPLODER_BLAST;
      game.explosives.explode(z.headPos, blast.radius, blast.damage, { source: 'exploder' });
    } else if (z.type.creature) {
      // Ay canlıları ışıltıya dönüşüp dağılır
      this.scene.remove(z.mesh);
      z.removed = true;
      fx.emit({ pos: z.chestPos, count: 22, colors: [z.type.skin, z.type.gear, '#ffffff'], speed: 4, up: 3, life: 1.2, size: 0.13 * z.scale, glow: true, gravity: -0.5 });
      game.audio.play('alien', z.pos, 0.8, 1.6);
    } else if (cause === 'explosion') {
      // Parçalanma
      this.scene.remove(z.mesh);
      z.removed = true;
      fx.emit({ pos: z.chestPos, count: 26, colors: [z.type.skin, z.type.cloth, '#2e7d32', '#76ff03'], speed: 8, up: 5, life: 1.4, size: 0.16 * z.scale, gravity: 16, drag: 0.2 });
      fx.decal(z.pos.x, z.pos.z, 1.2 * z.scale, '#2e5d1f', 0.75);
    } else {
      if (headshot) {
        z.head.visible = false;
        z.headless = true;
        fx.emit({ pos: z.headPos, count: 18, colors: [z.type.skin, '#76ff03', '#2e7d32'], speed: 5, up: 3, life: 0.9, size: 0.1 * z.scale });
        game.audio.play('headshot', z.pos);
      }
      fx.decal(z.pos.x, z.pos.z, 0.9 * z.scale, '#2e5d1f', 0.7);
    }
    game.onZombieKilled(z, cause, headshot);
  }

  update(dt, player, night) {
    const game = this.game;
    const list = this.list;
    const ppos = player.pos;
    const flashOn = player.flashOn && night > 0.5;
    const pf = player.forward();
    const kids = (game.children || []).filter((c) => c.targetable);

    for (let i = list.length - 1; i >= 0; i--) {
      const z = list[i];
      if (!z.alive) {
        this.updateDead(z, dt);
        if (z.removed) {
          disposeZombieMesh(z.mesh, BOX_GEO);
          list.splice(i, 1);
        }
        continue;
      }
      z.flash = Math.max(0, z.flash - dt);
      z.skinMat.emissive.setRGB(z.flash * 6, z.flash * 6, z.flash * 6);
      if (z.type.passive || z.friend) {
        this.updateFriendly(z, dt, ppos);
        continue;
      }
      // Teslim olan: diz çöker, eller yukarı, saldırmaz
      if (z.surrender) {
        z.vel.set(0, 0, 0);
        z.inner.position.y += (-0.35 - z.inner.position.y) * Math.min(1, dt * 4);
        z.armL.rotation.x += (-2.8 - z.armL.rotation.x) * Math.min(1, dt * 4);
        z.armR.rotation.x += (-2.8 - z.armR.rotation.x) * Math.min(1, dt * 4);
        z.yaw += angleDiff(z.yaw, Math.atan2(ppos.x - z.pos.x, ppos.z - z.pos.z)) * Math.min(1, dt * 3);
        z.mesh.position.copy(z.pos);
        z.mesh.position.y += Math.sin(performance.now() / 300) * 0.02;
        z.mesh.rotation.y = z.yaw + Math.PI;
        continue;
      }

      // Hedef: oyuncu ya da (yakınsa) yaya çocuk. Silahlılar hep oyuncuyu hedefler.
      let tpos = ppos;
      let targetChild = false;
      let child = null;
      if (kids.length && !z.type.ranged) {
        let best = player.alive ? Math.hypot(ppos.x - z.pos.x, ppos.z - z.pos.z) : Infinity;
        for (const c of kids) {
          const dc = Math.hypot(c.pos.x - z.pos.x, c.pos.z - z.pos.z);
          if (dc < best) {
            best = dc;
            child = c;
          }
        }
        if (child) {
          tpos = child.pos;
          targetChild = true;
        }
      }
      const dx = tpos.x - z.pos.x;
      const dz = tpos.z - z.pos.z;
      const dist = Math.hypot(dx, dz);

      // Kamaşma: yakından, odaklanmış fener doğrudan zombiye tutuluyorsa
      if (flashOn && player.beam.focus > 0.6 && !player.vehicle && !z.type.boss && !z.type.human) {
        const ex = z.pos.x - ppos.x;
        const ez = z.pos.z - ppos.z;
        const ed = Math.hypot(ex, ez) || 1;
        if (ed < 14 && (pf.x * ex + pf.z * ez) / ed > 0.97 && this.collision.lineOfSight(ppos.x, player.eye.y, ppos.z, z.pos.x, 1.6 * z.scale, z.pos.z)) z.dazzle = 0.35;
      }

      // Algılama: gündüz uzak, gece yakın; fener ışığı zombileri çeker
      if (!z.alerted && player.alive) {
        // Eğilen oyuncu çok daha zor fark edilir
        let range = (30 - night * 8) * (1 - 0.55 * player.crouch);
        if (flashOn) {
          const facing = -(pf.x * dx + pf.z * dz) / (dist || 1);
          if (facing > 0.85) range += 22;
        }
        if (player.speed > 6) range += 6;
        if (dist < range && (dist < 12 || this.canChase())) this.notice(z);
      }
      // Kovalayarak gelen zombi yaklaşınca bir kez kükrer
      if (z.alerted && dist < 25) this.roar(z);
      if (z.alerted && dist > 80) {
        z.alerted = false;
        z.roared = false;
      }
      if (!player.alive) z.alerted = false;

      const t = z.type;
      let speed = t.speed * (1 + night * 0.15);
      // Odaklanmış fener ışığı zombinin gözünü kamaştırır
      z.dazzle = Math.max(0, (z.dazzle || 0) - dt);
      if (z.dazzle > 0) speed *= 0.5;
      let mx = 0;
      let mz = 0;
      let face = null;

      if (z.fuse >= 0) {
        // Patlamak üzere: titre, dur
        z.fuse -= dt;
        z.headMat.emissiveIntensity = 0.5 + Math.abs(Math.sin(z.fuse * 40)) * 3;
        z.inner.position.x = (Math.random() - 0.5) * 0.06;
        if (z.fuse <= 0) {
          this.kill(z, 'self', 'body', false);
          continue;
        }
        speed = 0;
      } else if (z.alerted) {
        mx = dx / (dist || 1);
        mz = dz / (dist || 1);
        face = Math.atan2(dx, dz);
        if (t.ranged && z.weapon) {
          const w = GUNNER_WEAPONS[z.weapon];
          const ideal = z.weapon === 'shotgun' ? 7 : 13;
          const los = dist < w.range && this.collision.lineOfSight(
            // Oyuncu siperin arkasında kafasını eğerse göremez
            z.pos.x, 1.6 * z.scale, z.pos.z, ppos.x, player.eye.y - 0.15, ppos.z,
          );
          if (los && dist < ideal + 4) {
            // Mesafe koru ve yana kay
            const back = dist < ideal - 3 ? -0.6 : 0;
            mx = mx * back + -mz * z.strafeSign * 0.5;
            mz = mz * back + (dx / (dist || 1)) * z.strafeSign * 0.5;
            if (Math.random() < dt * 0.3) z.strafeSign *= -1;
          }
          this.updateShooting(z, dt, dist, los, player);
        }
        const veh = targetChild ? null : player.vehicle;
        const targetAlive = targetChild ? child.alive : player.alive;
        // Araçtaysa uzaklık aracın gövdesine ölçülür
        const contact = veh ? veh.surfaceDist(z.pos.x, z.pos.z) : dist;
        if (t.exploder && contact < 2.0 && targetAlive && Math.abs(tpos.y - z.pos.y) < 3) {
          z.fuse = 0.7;
          game.audio.play('fuse', z.pos);
        }
        // Yakın saldırı
        const reach = z.radius + 0.4 + 0.75 * Math.max(1, z.scale * 0.8);
        z.attackCd -= dt;
        const inReach = veh ? contact < z.radius + 0.7 : dist < reach;
        const heightOk = Math.abs(tpos.y - z.pos.y) < (veh ? 2.6 : 1.6) * z.scale;
        if (!t.exploder && inReach && heightOk && targetAlive) {
          speed *= 0.2;
          // İnce duvarın arkasından vuramasın
          const eyeY = targetChild ? 0.8 : tpos.y + 1.2;
          if (z.attackCd <= 0 && (veh || (targetChild && child.solid) || this.collision.lineOfSight(z.pos.x, 1.2 * z.scale, z.pos.z, tpos.x, eyeY, tpos.z))) {
            z.attackCd = t.attackRate;
            z.attackAnim = 1;
            const dmg = t.damage * (1 + night * 0.2);
            if (targetChild) game.hitChild(dmg, z.pos, child);
            else game.hitPlayer(dmg, z.pos);
            game.audio.play('bite', z.pos, 1, t.pitch);
            if (!targetChild && !veh) this.touchEffects(t, player);
            if (t.knockback && !veh && !targetChild) player.push(dx, dz, t.knockback);
          }
        }
      } else {
        // Dolaşma
        z.wanderTimer -= dt;
        if (!z.wanderTarget || z.wanderTimer <= 0) {
          z.investigating = false;
          z.wanderTarget = new THREE.Vector3(z.pos.x + rand(-12, 12), 0, z.pos.z + rand(-12, 12));
          z.wanderTimer = rand(3, 8);
        }
        const wx = z.wanderTarget.x - z.pos.x;
        const wz = z.wanderTarget.z - z.pos.z;
        const wd = Math.hypot(wx, wz);
        if (wd > 0.8) {
          mx = wx / wd;
          mz = wz / wd;
        }
        // Gece dolaşan zombiler daha hareketli
        speed *= z.investigating ? 0.75 : 0.3 + night * 0.2;
        if (z.investigating) {
          face = Math.atan2(wx, wz);
          // Sesi duyunca önce durup o yöne döner
          if (z.hearPause > 0) {
            z.hearPause -= dt;
            speed = 0;
          }
          if (wd < 2) z.investigating = false;
        }
      }

      // Takılma: duvara sürtünüyorsa bir süre yana kay
      if (z.sidestep > 0) {
        z.sidestep -= dt;
        const sx = -mz * z.sideSign;
        const sz = mx * z.sideSign;
        mx = mx * 0.3 + sx;
        mz = mz * 0.3 + sz;
      }

      // Ayrılma (sürü üst üste binmesin)
      for (let j = 0; j < list.length; j++) {
        const o = list[j];
        if (o === z || !o.alive) continue;
        const ox = z.pos.x - o.pos.x;
        const oz = z.pos.z - o.pos.z;
        const min = z.radius + o.radius + 0.1;
        const d2 = ox * ox + oz * oz;
        if (d2 < min * min && d2 > 1e-6) {
          const d = Math.sqrt(d2);
          const push = (min - d) / min;
          mx += (ox / d) * push * 1.5;
          mz += (oz / d) * push * 1.5;
        }
      }

      const ml = Math.hypot(mx, mz);
      if (ml > 1) {
        mx /= ml;
        mz /= ml;
      }
      z.vel.x = mx * speed;
      z.vel.z = mz * speed;
      z.pos.x += (z.vel.x + z.knock.x) * dt;
      z.pos.z += (z.vel.z + z.knock.z) * dt;
      z.knock.multiplyScalar(Math.max(0, 1 - 8 * dt));
      this.collision.resolveCircle(z.pos, z.radius, z.height);
      z.pos.x = clamp(z.pos.x, -MAP_HALF, MAP_HALF);
      z.pos.z = clamp(z.pos.z, -MAP_HALF, MAP_HALF);

      // Takılma algılama
      z.stuckTimer += dt;
      if (z.stuckTimer > 0.8) {
        const moved = z.pos.distanceTo(z.lastPos);
        if ((z.alerted || (z.investigating && z.hearPause <= 0)) && moved < speed * 0.8 * 0.35 && dist > 2.5 && speed > 0.5) {
          z.sidestep = rand(0.8, 1.6);
          z.sideSign = chance(0.5) ? 1 : -1;
        }
        z.lastPos.copy(z.pos);
        z.stuckTimer = 0;
      }

      // Yönelme
      const targetYaw = face !== null && (dist < 20 || t.ranged || z.hearPause > 0) ? face : (ml > 0.1 ? Math.atan2(mx, mz) : z.yaw);
      z.yaw += angleDiff(z.yaw, targetYaw) * Math.min(1, dt * 8);

      // Animasyon
      const moveSpeed = Math.hypot(z.vel.x, z.vel.z);
      z.phase += dt * (2 + moveSpeed * 2.2) / Math.sqrt(z.scale);
      const swing = Math.sin(z.phase) * Math.min(0.8, moveSpeed * 0.25);
      z.attackAnim = Math.max(0, z.attackAnim - dt * 3);
      if (z.creatureAnim) {
        z.creatureAnim(dt, moveSpeed);
      } else if (t.crawler) {
        // Sürünme: kollar sırayla öne uzanıp gövdeyi çeker
        const c = Math.sin(z.phase * 0.8);
        z.armL.rotation.x = -1.0 + c * 0.6 * Math.min(1, moveSpeed + 0.2) - z.attackAnim * 0.5;
        z.armR.rotation.x = -1.0 - c * 0.6 * Math.min(1, moveSpeed + 0.2) - z.attackAnim * 0.5;
        z.inner.rotation.z = c * 0.08;
        z.head.rotation.z = Math.sin(z.phase * 0.3) * 0.12;
        z.head.rotation.x = -0.2 + z.attackAnim * 0.4;
      } else {
        // Topallayan zombi bir bacağını sürükler, gövdesi yana yatar
        const limp = z.limp || 0;
        z.legL.rotation.x = swing;
        z.legR.rotation.x = -swing * (1 - limp * 0.7);
        const armBase = t.ranged && z.alerted ? -Math.PI / 2 : t.human ? -0.1 : t.tool ? -0.9 : -1.35;
        z.armL.rotation.x = armBase + Math.sin(z.phase * 0.5) * 0.12 + z.attackAnim * 0.9;
        z.armR.rotation.x = (t.ranged && z.alerted ? -Math.PI / 2 : armBase - Math.sin(z.phase * 0.5) * 0.12) + z.attackAnim * (t.tool ? -1.6 : 0.9);
        z.inner.rotation.z = Math.sin(z.phase * 0.5) * 0.06 + limp * 0.08 * Math.max(0, Math.sin(z.phase));
        z.head.rotation.z = Math.sin(z.phase * 0.3) * 0.15 + limp * 0.1;
      }
      if (!z.creatureAnim) {
        // Vurulunca geriye irkilir; ses duyunca kafasını kaldırıp etrafı dinler; ışıkta gözünü kapar
        z.flinch = damp(z.flinch || 0, 0, 9, dt);
        const base = t.crawler ? z.head.rotation.x : z.investigating ? Math.sin(z.phase * 0.7) * 0.12 - 0.1 : 0;
        z.head.rotation.x = base - z.flinch * 0.5;
        z.head.rotation.y = z.investigating ? Math.sin(z.phase * 0.45) * 0.55 : damp(z.head.rotation.y, 0, 6, dt);
        if (!t.crawler) z.inner.rotation.x = -z.flinch * 0.28 + (z.dazzle > 0 ? -0.12 : 0);
        if (z.dazzle > 0 && !t.crawler) {
          z.armL.rotation.x = -2.5;
          z.head.rotation.x += 0.35;
        }
      }
      // Yaylı zombi zıplar (vuruş kutusu da birlikte yükselir)
      if (t.hop) z.inner.position.y = Math.abs(Math.sin(z.phase * 0.55)) * t.hop * Math.min(1, moveSpeed);
      if (z.lookAnim) z.lookAnim(dt);
      if (t.exploder && z.fuse < 0) z.headMat.emissiveIntensity = 0.4 + Math.sin(z.phase * 2) * 0.25;

      z.mesh.position.copy(z.pos);
      // Model ileri yönü -Z olduğu için yaw + PI
      z.mesh.rotation.y = z.yaw + Math.PI;

      // İnilti
      // İnilti: yaklaştıkça sıklaşır ve yükselir
      z.groanTimer -= dt;
      if (z.groanTimer <= 0) {
        if (dist < 10) z.groanTimer = rand(1.2, 2.5);
        else if (dist < 20) z.groanTimer = rand(2.5, 5);
        else z.groanTimer = rand(5, 10);
        if (dist < 45 && !t.human) game.audio.play(t.alien ? 'alien' : 'groan', z.pos, dist < 10 ? 1 : dist < 20 ? 0.8 : 0.5, t.alien ? t.pitch / 2.2 : t.pitch);
      }
    }
  }

  // Dokunuşun yan etkisi: üşütme, yakma, dayanıklılık kemirme
  touchEffects(t, player) {
    const now = performance.now();
    const say = (text) => {
      if (now - (this.effectToast || 0) < 5000) return;
      this.effectToast = now;
      this.game.hud.toast(text);
    };
    if (t.chill) {
      player.chill = t.chill;
      say('Üşüdün! Biraz yavaşladın');
    }
    if (t.burn) {
      player.burn = t.burn;
      say(t.burnText || 'Alev aldın! Birazdan söner');
    }
    if (t.drain) {
      player.stamina = Math.max(0, player.stamina - t.drain);
      say('Ruh kemirgesi dayanıklılığını kemirdi!');
    }
  }

  // Zararsız canlılar gezinir, oyuncu yaklaşınca ona bakar
  updateFriendly(z, dt, ppos) {
    const dx = ppos.x - z.pos.x;
    const dz = ppos.z - z.pos.z;
    const near = Math.hypot(dx, dz) < 5;
    let speed = 0;
    if (near) {
      z.yaw += angleDiff(z.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 3);
    } else {
      z.wanderTimer -= dt;
      if (!z.wanderTarget || z.wanderTimer <= 0) {
        // Doğduğu yerin çevresinden uzaklaşmaz
        z.home = z.home || z.pos.clone();
        z.wanderTarget = new THREE.Vector3(z.home.x + rand(-7, 7), 0, z.home.z + rand(-7, 7));
        z.wanderTimer = rand(4, 9);
      }
      const wx = z.wanderTarget.x - z.pos.x;
      const wz = z.wanderTarget.z - z.pos.z;
      const wd = Math.hypot(wx, wz);
      if (wd > 0.6) {
        speed = z.type.speed;
        z.pos.x += (wx / wd) * speed * dt;
        z.pos.z += (wz / wd) * speed * dt;
        z.yaw += angleDiff(z.yaw, Math.atan2(wx, wz)) * Math.min(1, dt * 3);
        this.collision.resolveCircle(z.pos, z.radius, 1);
      }
    }
    z.phase += dt * (2 + speed * 2);
    if (z.creatureAnim) z.creatureAnim(dt, speed);
    z.mesh.position.copy(z.pos);
    z.mesh.rotation.y = z.yaw + Math.PI;
  }

  updateShooting(z, dt, dist, los, player) {
    const w = GUNNER_WEAPONS[z.weapon];
    z.shootCd -= dt;
    if (z.burstLeft > 0) {
      // Oyuncu siper aldıysa seri kesilir
      if (!los) {
        z.burstLeft = 0;
        return;
      }
      z.burstCd -= dt;
      if (z.burstCd <= 0) {
        z.burstLeft--;
        z.burstCd = w.burstGap || 0.1;
        this.fireAt(z, w, dist, player);
      }
      return;
    }
    if (los && z.shootCd <= 0 && player.alive) {
      z.shootCd = rand(w.interval[0], w.interval[1]);
      z.burstLeft = (w.burst || 1) - 1;
      z.burstCd = w.burstGap || 0.1;
      this.fireAt(z, w, dist, player);
    }
  }

  fireAt(z, w, dist, player) {
    const game = this.game;
    const muzzle = new THREE.Vector3(z.pos.x, 1.45 * z.scale, z.pos.z);
    const target = player.eye.setY(player.eye.y - 0.25);
    const dir = target.clone().sub(muzzle).normalize();
    muzzle.addScaledVector(dir, 0.7);
    z.attackAnim = 0.4;
    if (w.rocket) {
      game.explosives.fireRocket(muzzle, dir, 'enemy');
      game.audio.play('rocket', z.pos);
      return;
    }
    if (w.flask) {
      game.explosives.throwFlask(muzzle, player.pos.clone());
      game.audio.play('throw', z.pos);
      return;
    }
    game.audio.play(w.laser ? 'laser' : 'enemyShot', z.pos, z.weapon === 'shotgun' ? 1.2 : 0.8);
    game.particles.emit({ pos: muzzle, count: 4, colors: ['#ffeb3b', '#ff9800'], speed: 2, life: 0.08, size: 0.08, glow: true, gravity: 0 });
    // İsabet şansı: mesafe ve oyuncunun hızı düşürür
    const hitChance = clamp(w.accuracy * (1 - dist / (w.range * 1.6)) - player.speed * 0.035, 0.08, 0.9);
    let hit = Math.random() < hitChance;
    const end = target.clone();
    if (!hit) end.add(new THREE.Vector3(rand(-1.2, 1.2), rand(-0.5, 1), rand(-1.2, 1.2)));
    // Mermi yolundaki duvar mermiyi durdurur
    const seg = end.clone().sub(muzzle);
    const len = seg.length();
    seg.divideScalar(len);
    const wall = this.collision.raycast(muzzle.x, muzzle.y, muzzle.z, seg.x, seg.y, seg.z, len);
    if (wall) {
      hit = false;
      end.copy(muzzle).addScaledVector(seg, wall.t);
      game.particles.sparks(end, seg.clone().multiplyScalar(-1));
    }
    game.particles.tracer(muzzle, end, w.color || (w.laser ? '#ff1744' : '#ff8a65'));
    if (hit) game.hitPlayer(w.damage, z.pos);
  }

  updateDead(z, dt) {
    if (z.removed) return;
    z.deadTime += dt;
    const k = Math.min(1, z.deadTime / 0.4);
    if (!z.type.crawler) {
      z.inner.rotation.x = -k * Math.PI / 2;
      z.inner.position.y = k * 0.2;
    }
    z.legL.rotation.x *= 0.9;
    z.legR.rotation.x *= 0.9;
    if (z.deadTime > 4) z.mesh.position.y = -(z.deadTime - 4) * 0.8;
    if (z.deadTime > 5.5) {
      this.scene.remove(z.mesh);
      z.removed = true;
    }
  }
}
