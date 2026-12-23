import * as THREE from 'three';
import { Voxels } from '../world/voxels.js';

// Ay canlılarının kutu modelleri. Her kurucu zombinin beklediği alanları doldurur
// (inner, bacak/kol grupları, kafa) ve kendi hareketini creatureAnim olarak verir.
// headY/chestY/bodyR: vuruş kutusunun ölçüleri (ölçek 1 iken metre).

const glow = (color, k) => new THREE.MeshLambertMaterial({ vertexColors: true, emissive: color, emissiveIntensity: k });

function base(z, opts) {
  const g = new THREE.Group();
  const inner = new THREE.Group();
  g.add(inner);
  z.inner = inner;
  z.skinMat = new THREE.MeshLambertMaterial({ vertexColors: true, ...(opts.material || {}) });
  z.headMat = z.skinMat;
  z.head = new THREE.Group();
  z.head.position.y = opts.headY;
  inner.add(z.head);
  z.legL = new THREE.Group();
  z.legR = new THREE.Group();
  z.armL = new THREE.Group();
  z.armR = new THREE.Group();
  inner.add(z.legL, z.legR, z.armL, z.armR);
  z.headY = opts.headY;
  z.chestY = opts.chestY;
  z.bodyR = opts.bodyR;
  z.headSize = opts.head;
  return g;
}

// Güler yüz: iri gözler ve ağız (dostlar için gülümseme, düşmanlar için çatık kaş)
function face(z, front, y, size, friendly, eye = '#ffffff') {
  const v = new Voxels();
  for (const s of [-1, 1]) {
    v.add(size, size * 1.15, 0.03, s * size * 0.85, y, front - 0.01, eye);
    v.add(size * 0.45, size * 0.55, 0.03, s * size * 0.75, y - size * 0.05, front - 0.035, '#1a1a2e');
    if (!friendly) v.add(size * 1.2, size * 0.28, 0.05, s * size * 0.85, y + size * 0.65, front - 0.03, '#1a1a2e', 0, 0, s * 0.4);
  }
  if (friendly) {
    v.add(size * 1.1, 0.035, 0.03, 0, y - size * 1.1, front - 0.02, '#1a1a2e');
    v.add(0.035, 0.06, 0.03, -size * 0.55, y - size * 1.0, front - 0.02, '#1a1a2e');
    v.add(0.035, 0.06, 0.03, size * 0.55, y - size * 1.0, front - 0.02, '#1a1a2e');
  }
  z.head.add(v.build(glow('#ffffff', friendly ? 0.25 : 0.4)));
}

function starfish(z) {
  const t = z.type;
  const g = base(z, { headY: 0.28, chestY: 0.35, bodyR: 0.75, head: { w: 0.5, h: 0.45 } });
  // Yerde duran beş kollu yıldız, ortada yüzlü tombul gövde
  const arms = [];
  for (let i = 0; i < 5; i++) {
    const a = new THREE.Group();
    a.rotation.y = (i / 5) * Math.PI * 2;
    const v = new Voxels();
    v.add(0.4, 0.24, 0.42, 0, 0.14, 0.32, t.skin);
    v.add(0.3, 0.2, 0.32, 0, 0.12, 0.64, t.skin);
    v.add(0.17, 0.14, 0.2, 0, 0.1, 0.88, t.pants);
    for (const zz of [0.3, 0.5, 0.7]) v.add(0.08, 0.05, 0.08, 0, zz === 0.7 ? 0.23 : 0.27, zz, t.cloth);
    a.add(v.build(z.skinMat));
    z.inner.add(a);
    arms.push(a);
  }
  const v = new Voxels();
  v.add(0.56, 0.4, 0.56, 0, 0.2, 0, t.skin);
  v.add(0.4, 0.1, 0.4, 0, 0.44, 0, t.cloth);
  z.head.add(v.build(z.skinMat));
  face(z, -0.28, 0.24, 0.13, true);
  z.creatureAnim = () => {
    arms.forEach((a, i) => { a.rotation.x = Math.sin(z.phase * 1.2 + i * 1.26) * 0.12; });
    z.inner.rotation.y = Math.sin(z.phase * 0.4) * 0.15;
    z.head.scale.y = 1 + Math.sin(z.phase * 1.5) * 0.06;
  };
  return g;
}

function airworm(z) {
  const t = z.type;
  const g = base(z, { headY: 1.65, chestY: 1.7, bodyR: 0.5, head: { w: 0.42, h: 0.42 } });
  // Havada süzülen boğumlu solucan
  const h = new Voxels();
  h.add(0.44, 0.42, 0.44, 0, 0.2, 0, t.skin);
  h.add(0.04, 0.22, 0.04, -0.12, 0.5, 0, t.pants);
  h.add(0.04, 0.22, 0.04, 0.12, 0.5, 0, t.pants);
  h.add(0.1, 0.1, 0.1, -0.12, 0.64, 0, t.gear);
  h.add(0.1, 0.1, 0.1, 0.12, 0.64, 0, t.gear);
  z.head.add(h.build(z.skinMat));
  face(z, -0.22, 0.24, 0.12, true);
  const segs = [];
  for (let i = 0; i < 7; i++) {
    const s = 0.4 - i * 0.035;
    const v = new Voxels();
    v.add(s, s, 0.3, 0, 0, 0, i % 2 ? t.skin : t.cloth);
    // Yan yüzgeçler: havada kürek gibi çırpar
    if (i === 1 || i === 3) for (const x of [-1, 1]) v.add(0.4, 0.04, 0.22, x * (s / 2 + 0.18), 0.02, 0, '#fff59d');
    const m = v.build(z.skinMat);
    m.position.set(0, 1.85, 0.36 + i * 0.28);
    z.inner.add(m);
    segs.push(m);
  }
  z.creatureAnim = () => {
    z.inner.position.y = 0.25 + Math.sin(z.phase * 0.6) * 0.25;
    segs.forEach((m, i) => {
      m.position.y = 1.85 + Math.sin(z.phase * 1.6 - i * 0.7) * 0.05 * (i + 1);
      m.position.x = Math.sin(z.phase * 1.1 - i * 0.6) * 0.04 * (i + 1);
      m.rotation.z = Math.sin(z.phase * 2.4 - i) * 0.25;
    });
  };
  return g;
}

function octopus(z) {
  const t = z.type;
  const friendly = !!t.passive;
  const g = base(z, {
    headY: 0.85, chestY: 1.0, bodyR: 0.75, head: { w: 0.95, h: 0.95 },
    // Silikon: hafif saydam ve parlak
    material: { transparent: true, opacity: 0.9 },
  });
  const h = new Voxels();
  h.add(0.9, 0.62, 0.9, 0, 0.3, 0, t.skin);
  h.add(0.74, 0.26, 0.74, 0, 0.7, 0.02, t.skin);
  h.add(0.46, 0.14, 0.46, 0, 0.88, 0.04, t.cloth);
  for (const [x, y, zz] of [[0.46, 0.4, 0.1], [-0.46, 0.5, 0.2], [0.2, 0.96, 0.1], [-0.3, 0.84, 0.25]]) h.add(0.12, 0.12, 0.12, x, y, zz, t.gear);
  z.head.add(h.build(z.skinMat));
  face(z, -0.46, 0.34, 0.2, friendly, friendly ? '#ffffff' : '#ffe0ec');
  z.faceMesh = z.head.children[z.head.children.length - 1];
  const legs = [];
  for (let i = 0; i < 8; i++) {
    const a = new THREE.Group();
    a.rotation.y = (i / 8) * Math.PI * 2 + 0.2;
    a.position.y = 0.9;
    const joints = [];
    let parent = a;
    for (let k = 0; k < 3; k++) {
      const j = new THREE.Group();
      j.position.set(0, 0, k === 0 ? 0.36 : 0.42);
      const s = 0.26 - k * 0.06;
      const v = new Voxels();
      v.add(s, s, 0.46, 0, 0, 0.21, k % 2 ? t.cloth : t.skin);
      v.add(s * 0.5, 0.05, 0.12, 0, -s / 2, 0.14, t.gear);
      v.add(s * 0.5, 0.05, 0.12, 0, -s / 2, 0.32, t.gear);
      j.add(v.build(z.skinMat));
      parent.add(j);
      parent = j;
      joints.push(j);
    }
    z.inner.add(a);
    legs.push(joints);
  }
  if (t.boss) {
    // Kaos'un kontrol çipi: ahtapot kurtulunca sökülür
    const c = new Voxels();
    c.add(0.34, 0.12, 0.34, 0, 1.0, 0, '#263238');
    c.add(0.05, 0.3, 0.05, 0.1, 1.2, 0, '#cfd8dc');
    c.add(0.12, 0.12, 0.12, 0.1, 1.38, 0, '#ff1744');
    z.chipMesh = c.build(glow('#ff1744', 0.5));
    z.head.add(z.chipMesh);
    z.shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(1.7, 18, 12), new THREE.MeshBasicMaterial({ color: '#ff4081', transparent: true, opacity: 0.2, depthWrite: false }));
    z.shieldMesh.position.y = 1;
    z.shieldMesh.visible = false;
    z.inner.add(z.shieldMesh);
  }
  z.creatureAnim = (dt, speed) => {
    const amp = 0.18 + Math.min(0.25, speed * 0.1);
    legs.forEach((j, i) => {
      const w = Math.sin(z.phase * 1.3 + i * 0.8);
      j[0].rotation.x = 0.75 + w * amp - z.attackAnim * 0.9;
      j[1].rotation.x = 0.15 + Math.sin(z.phase * 1.3 + i * 0.8 - 0.8) * amp;
      j[2].rotation.x = -0.75 + Math.sin(z.phase * 1.3 + i * 0.8 - 1.6) * amp;
    });
    z.head.scale.set(1 + Math.sin(z.phase * 1.4) * 0.03, 1 - Math.sin(z.phase * 1.4) * 0.04, 1 + Math.sin(z.phase * 1.4) * 0.03);
  };
  return g;
}

function scorpion(z) {
  const t = z.type;
  const g = base(z, { headY: 0.25, chestY: 0.45, bodyR: 0.7, head: { w: 0.5, h: 0.42 } });
  z.head.position.z = -0.42;
  const b = new Voxels();
  b.add(0.6, 0.32, 0.6, 0, 0.42, 0, t.skin);
  b.add(0.5, 0.28, 0.46, 0, 0.42, 0.48, t.cloth);
  b.add(0.62, 0.06, 0.12, 0, 0.6, -0.1, t.gear);
  b.add(0.54, 0.06, 0.12, 0, 0.58, 0.2, t.gear);
  z.inner.add(b.build(z.skinMat));
  const h = new Voxels();
  h.add(0.46, 0.32, 0.34, 0, 0.18, 0, t.skin);
  z.head.add(h.build(z.skinMat));
  face(z, -0.17, 0.22, 0.11, false, '#ffeb3b');
  // Kıskaçlar
  const claws = [-1, 1].map((s) => {
    const c = new THREE.Group();
    c.position.set(s * 0.34, 0.4, -0.3);
    const v = new Voxels();
    v.add(0.14, 0.14, 0.44, s * 0.1, 0, -0.18, t.cloth, 0, -s * 0.4, 0);
    v.add(0.28, 0.2, 0.26, s * 0.2, 0, -0.46, t.skin);
    v.add(0.09, 0.12, 0.26, s * 0.11, 0, -0.68, t.gear);
    v.add(0.09, 0.12, 0.26, s * 0.3, 0, -0.68, t.gear);
    c.add(v.build(z.skinMat));
    z.inner.add(c);
    return c;
  });
  // Yanlarda altı bacak
  const legs = [];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const l = new THREE.Group();
    l.position.set(s * 0.28, 0.4, -0.12 + i * 0.28);
    const v = new Voxels();
    v.add(0.44, 0.08, 0.09, s * 0.2, 0.06, 0, t.pants, 0, 0, s * 0.35);
    v.add(0.09, 0.5, 0.09, s * 0.42, -0.14, 0, t.pants);
    l.add(v.build(z.skinMat));
    z.inner.add(l);
    legs.push(l);
  }
  // Yukarı kıvrılan kuyruk ve parlayan iğne
  const tail = new THREE.Group();
  tail.position.set(0, 0.5, 0.66);
  const v = new Voxels();
  for (const [y, zz, s] of [[0.08, 0.1, 0.26], [0.3, 0.24, 0.23], [0.55, 0.26, 0.21], [0.78, 0.14, 0.19], [0.92, -0.06, 0.18]]) v.add(s, 0.24, s, 0, y, zz, t.skin);
  tail.add(v.build(z.skinMat));
  const st = new Voxels();
  st.add(0.2, 0.2, 0.2, 0, 0.94, -0.24, '#ff5252');
  st.add(0.08, 0.16, 0.08, 0, 0.82, -0.36, '#ffcdd2', 0.6);
  tail.add(st.build(glow('#ff1744', 1)));
  z.inner.add(tail);
  z.creatureAnim = (dt, speed) => {
    legs.forEach((l, i) => { l.rotation.y = Math.sin(z.phase * 2.4 + i * 2.1) * Math.min(0.5, speed * 0.2); });
    claws.forEach((c, i) => { c.rotation.y = Math.sin(z.phase + i * Math.PI) * 0.2; });
    tail.rotation.x = Math.sin(z.phase * 0.8) * 0.1 - z.attackAnim * 1.0;
  };
  return g;
}

function ghost(z) {
  const t = z.type;
  const g = base(z, {
    headY: 1.2, chestY: 1.0, bodyR: 0.5, head: { w: 0.7, h: 0.6 },
    material: { transparent: true, opacity: 0.7, depthWrite: false },
  });
  const h = new Voxels();
  h.add(0.7, 0.5, 0.6, 0, 0.26, 0, t.skin);
  h.add(0.54, 0.14, 0.46, 0, 0.56, 0, t.skin);
  // Kemirge dişleri ve kulaklar
  h.add(0.12, 0.17, 0.05, -0.07, -0.04, -0.31, '#ffffff');
  h.add(0.12, 0.17, 0.05, 0.07, -0.04, -0.31, '#ffffff');
  h.add(0.2, 0.24, 0.08, -0.3, 0.68, 0.02, t.pants, 0, 0, 0.3);
  h.add(0.2, 0.24, 0.08, 0.3, 0.68, 0.02, t.pants, 0, 0, -0.3);
  z.head.add(h.build(z.skinMat));
  const f = new Voxels();
  f.add(0.15, 0.2, 0.03, -0.17, 0.3, -0.32, t.gear);
  f.add(0.15, 0.2, 0.03, 0.17, 0.3, -0.32, t.gear);
  z.head.add(f.build(glow(t.gear, 2)));
  // Aşağı doğru incelen dumandan gövde
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const s = 0.62 - i * 0.1;
    const v = new Voxels();
    v.add(s, 0.24, s * 0.8, 0, 0, 0, i % 2 ? t.cloth : t.skin);
    const m = v.build(z.skinMat);
    m.position.set(0, 1.08 - i * 0.2, i * 0.05);
    m.castShadow = false;
    z.inner.add(m);
    parts.push(m);
  }
  for (const [arm, s] of [[z.armL, -1], [z.armR, 1]]) {
    arm.position.set(s * 0.38, 1.1, -0.05);
    const v = new Voxels();
    v.add(0.16, 0.16, 0.42, 0, 0, -0.2, t.cloth);
    arm.add(v.build(z.skinMat));
  }
  z.creatureAnim = () => {
    // Görünür → solgun; saldırırken hep görünür
    const k = 0.5 + 0.5 * Math.sin(z.phase * 0.5);
    z.skinMat.opacity = Math.max(0.12 + k * 0.63, z.attackAnim, z.flash > 0 ? 0.9 : 0);
    z.inner.position.y = 0.2 + Math.sin(z.phase * 0.7) * 0.15;
    parts.forEach((m, i) => { m.position.x = Math.sin(z.phase * 1.2 - i * 0.8) * 0.05 * i; });
    z.armL.rotation.x = Math.sin(z.phase) * 0.3 - z.attackAnim;
    z.armR.rotation.x = -Math.sin(z.phase) * 0.3 - z.attackAnim;
  };
  return g;
}

const BUILDERS = { starfish, airworm, octopus, scorpion, ghost };

export function buildCreatureModel(z) {
  return BUILDERS[z.type.creature](z);
}
