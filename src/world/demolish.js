import * as THREE from 'three';
import { boxFromBase, makeBox, pointInBox } from '../core/Collision.js';
import { BOX_GEO, box as boxMesh, mat } from './materials.js';

// Baltayla kırma: ağaç devrilir, çit ve eşya parçalanır, duvarda geçilecek büyüklükte delik açılır.
export const HOLE = { half: 1.15, height: 2.5, depth: 1.3 };
const WHOLE = 3.3; // her kenarı bundan küçük blok tek parça kırılır
const MIN_PIECE = 0.12;

// Vuruş noktasının çevresinde açılacak deliğin sınırları
export function holeAt(b, p) {
  const span = (lo, hi, c, half) => [Math.max(lo, c - half), Math.min(hi, c + half)];
  const w = b.maxX - b.minX;
  const h = b.maxY - b.minY;
  const d = b.maxZ - b.minZ;
  if (h <= 0.8 && Math.min(w, d) > WHOLE) {
    // Çatı ya da döşeme: kare delik
    const [x0, x1] = span(b.minX, b.maxX, p.x, HOLE.half);
    const [z0, z1] = span(b.minZ, b.maxZ, p.z, HOLE.half);
    return makeBox(x0, b.minY, z0, x1, b.maxY, z1);
  }
  // Duvar: ince yönde boydan boya, uzun yönde kapı genişliğinde. Kalın kütlede sadece bir oyuk.
  const thinX = w <= d;
  const [x0, x1] = span(b.minX, b.maxX, p.x, thinX ? (w <= 2.6 ? w : HOLE.depth) : HOLE.half);
  const [z0, z1] = span(b.minZ, b.maxZ, p.z, thinX ? HOLE.half : (d <= 2.6 ? d : HOLE.depth));
  // Göz hizasındaki vuruş yerden başlayan bir geçit açar
  const low = p.y - b.minY <= HOLE.height;
  const y0 = low ? b.minY : p.y - HOLE.height / 2;
  return makeBox(x0, y0, z0, x1, Math.min(b.maxY, y0 + HOLE.height), z1);
}

// Kutudan deliği çıkarınca kalan parçalar (en fazla 6)
export function subtractBox(b, h) {
  const out = [];
  const push = (x0, y0, z0, x1, y1, z1) => {
    if (x1 - x0 > MIN_PIECE && y1 - y0 > MIN_PIECE && z1 - z0 > MIN_PIECE) out.push(makeBox(x0, y0, z0, x1, y1, z1));
  };
  push(b.minX, b.minY, b.minZ, h.minX, b.maxY, b.maxZ);
  push(h.maxX, b.minY, b.minZ, b.maxX, b.maxY, b.maxZ);
  push(h.minX, b.minY, b.minZ, h.maxX, b.maxY, h.minZ);
  push(h.minX, b.minY, h.maxZ, h.maxX, b.maxY, b.maxZ);
  push(h.minX, b.minY, h.minZ, h.maxX, h.minY, h.maxZ);
  push(h.minX, h.maxY, h.minZ, h.maxX, b.maxY, h.maxZ);
  return out;
}

export function isSmall(b) {
  return b.maxX - b.minX <= WHOLE && b.maxY - b.minY <= WHOLE && b.maxZ - b.minZ <= WHOLE;
}

// Kaç vuruşta kırılır (null: kırılmaz)
export function chopsNeeded(b) {
  const d = b.data;
  if (!d || d.hard) return null;
  if (d.kind === 'tree') return d.tree ? 2 : null;
  if (d.kind === 'fence') return d.mesh ? 1 : null;
  if (d.kind !== 'static' || !d.mesh) return null;
  return isSmall(b) ? 1 : 2;
}

const DUST = { tree: ['#4e342e', '#2e5d1f', '#6d4c41'], fence: ['#6d4c41', '#8d6e63'] };
const MAX_LOG = 500;

// Bir bölümün yıkım kaydı. Kırılanlar sırasıyla yazılır; kayıttan dönünce aynı sırayla yeniden kırılır.
export class Demolition {
  constructor(game) {
    this.game = game;
    this.log = [];
    this.falling = [];
  }

  // Vurulan kutu. Kırılamayan şeyde false döner.
  chop(b, point, dir) {
    const need = chopsNeeded(b);
    if (need === null) return false;
    const g = this.game;
    // Işın yüzeyde durur: noktayı biraz içeri al
    const p = point.clone().addScaledVector(dir, 0.06);
    const d = b.data;
    d.chops = (d.chops || 0) + 1;
    const colors = DUST[d.kind] || ['#bdbdbd', '#8d8d8d', d.mesh.material && d.mesh.material.color ? `#${d.mesh.material.color.getHexString()}` : '#a1887f'];
    const broken = d.chops >= need;
    g.particles.emit({ pos: p, count: broken ? 26 : 8, colors, speed: broken ? 5 : 3, up: broken ? 3 : 1.5, life: 1.1, size: broken ? 0.2 : 0.1, gravity: 14 });
    g.audio.play(broken ? 'smash' : 'wood', p);
    if (broken) {
      // Kayıttaki yuvarlanmış nokta canlı oyunda da kullanılır: aynı delik açılsın
      const at = [p.x, p.y, p.z].map((v) => Math.round(v * 100) / 100);
      const spot = this.breakAt(b, p.fromArray(at), true);
      if (this.log.length < MAX_LOG) this.log.push(at);
      return spot;
    }
    return 'hit';
  }

  breakAt(b, p, animate) {
    const world = this.game.world;
    const col = this.game.collision;
    const d = b.data;
    col.remove(b);
    if (d.kind === 'tree') {
      world.hideTree(d.tree.i);
      if (animate) this.fall(d.tree);
      return 'tree';
    }
    world.root.remove(d.mesh);
    for (const m of d.extra || []) world.root.remove(m);
    if (d.kind === 'fence' || d.whole || isSmall(b)) {
      // Eşya, enkaz, çit: bütünüyle dağılır
      this.dropDecor(b);
      return 'small';
    }
    const hole = holeAt(b, p);
    for (const r of subtractBox(b, hole)) {
      const w = r.maxX - r.minX;
      const h = r.maxY - r.minY;
      const dd = r.maxZ - r.minZ;
      const x = (r.minX + r.maxX) / 2;
      const z = (r.minZ + r.maxZ) / 2;
      const m = boxMesh(w, h, dd, d.mesh.material);
      m.position.set(x, r.minY + h / 2, z);
      world.root.add(m);
      col.add(boxFromBase(x, r.minY, z, w, h, dd, { kind: 'static', mesh: m }));
    }
    this.dropDecor(hole);
    return 'hole';
  }

  // Kırılan duvara yapışık pencere ve süsler havada kalmasın
  dropDecor(area) {
    const root = this.game.world.root;
    const solid = new Set();
    this.game.collision.query(area.minX - 3, area.minZ - 3, area.maxX + 3, area.maxZ + 3, (b) => {
      if (b.data && b.data.mesh) solid.add(b.data.mesh);
    });
    for (const o of [...root.children]) {
      if (!o.isMesh || o.geometry !== BOX_GEO || o.userData.fixed || o.userData.road || solid.has(o)) continue;
      if (Math.max(o.scale.x, o.scale.y, o.scale.z) > 2.6) continue;
      if (pointInBox(o.position.x, o.position.y, o.position.z, area, 0.3)) root.remove(o);
    }
  }

  // Devrilen ağaç: oyuncudan uzağa düşer, sonra yapraklara dağılır
  fall(t) {
    const g = new THREE.Group();
    const s = t.s;
    const add = (w, h, d, y, c) => {
      const m = boxMesh(w * s, h * s, d * s, mat(c));
      m.position.y = y * s;
      g.add(m);
    };
    add(0.5, 3.2, 0.5, 1.6, '#4e342e');
    add(2.6, 1.8, 2.6, 3.6, '#2e5d1f');
    add(1.6, 1.2, 1.6, 4.8, '#2e5d1f');
    g.position.set(t.x, 0, t.z);
    this.game.world.root.add(g);
    const p = this.game.player.pos;
    const yaw = Math.atan2(t.x - p.x, t.z - p.z);
    this.falling.push({ g, t: 0, axis: new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), s });
  }

  update(dt) {
    for (const f of this.falling) {
      f.t += dt;
      const a = Math.min(1, f.t / 0.9);
      f.g.quaternion.setFromAxisAngle(f.axis, a * a * (Math.PI / 2 - 0.12));
      if (f.t > 1.8) {
        this.game.world.root.remove(f.g);
        const top = new THREE.Vector3(0, 3.6 * f.s, 0).applyQuaternion(f.g.quaternion).add(f.g.position);
        this.game.particles.emit({ pos: top, count: 24, colors: DUST.tree, speed: 4, up: 2, life: 1.2, size: 0.2, gravity: 8 });
        f.done = true;
      }
    }
    this.falling = this.falling.filter((f) => !f.done);
  }

  restore(log) {
    if (!Array.isArray(log)) return;
    for (const e of log.slice(0, MAX_LOG)) {
      if (!Array.isArray(e) || !e.every(Number.isFinite)) continue;
      const [x, y, z] = e;
      let hit = null;
      this.game.collision.query(x - 1, z - 1, x + 1, z + 1, (b) => {
        if (!hit && chopsNeeded(b) !== null && pointInBox(x, y, z, b, 0.02)) hit = b;
      });
      if (!hit) continue;
      this.breakAt(hit, new THREE.Vector3(x, y, z), false);
      this.log.push([x, y, z]);
    }
  }
}
