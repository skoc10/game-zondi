import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { glowMat } from '../world/materials.js';
import { rand, chance } from '../core/math.js';

// Ayrıntılı kutu zombi modeli. Her uzuv onlarca küçük kutudan oluşur ama
// tek geometriye birleştirilir (köşe renkleriyle): zombi başına az çizim çağrısı.

const UNIT = new THREE.BoxGeometry(1, 1, 1);
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();

export class Voxels {
  constructor() {
    this.parts = [];
  }

  add(w, h, d, x, y, z, color, rx = 0, ry = 0, rz = 0) {
    this.parts.push({ w, h, d, x, y, z, color: new THREE.Color(color), rx, ry, rz });
    return this;
  }

  build(material) {
    if (!this.parts.length) return null;
    const geos = this.parts.map((p) => {
      const g = UNIT.clone();
      tmpQ.setFromEuler(tmpE.set(p.rx, p.ry, p.rz));
      tmpM.compose(tmpP.set(p.x, p.y, p.z), tmpQ, tmpS.set(p.w, p.h, p.d));
      g.applyMatrix4(tmpM);
      const n = g.attributes.position.count;
      const c = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) c.set([p.color.r, p.color.g, p.color.b], i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      return g;
    });
    const merged = mergeGeometries(geos);
    for (const g of geos) g.dispose();
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

// Renk yardımcıları
const shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const vary = (c, amt = 0.08) => {
  const col = new THREE.Color(c);
  const hsl = {};
  col.getHSL(hsl);
  col.setHSL(hsl.h + rand(-amt, amt) * 0.15, Math.min(1, hsl.s * rand(1 - amt, 1 + amt)), Math.min(1, hsl.l * rand(1 - amt, 1 + amt)));
  return '#' + col.getHexString();
};
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const SHIRTS = ['#4e5d6c', '#6d4c41', '#7a5c2e', '#3e4a61', '#7f3b3b', '#5b6e4a', '#8d8d7a', '#4a3b5c'];
const PANTS = ['#2f3b52', '#3e3a32', '#4a4036', '#2b2b2b', '#36433a'];
const HAIR = ['#2b1d14', '#3b2f2f', '#5a4632', '#1a1a1a', '#6b5b45'];
const BONE = '#e8e2c8';
const BLOOD = '#5a0f0f';
const GUM = '#2a0d0d';

// Kutu zombi gövdesini kurar ve gerekli alanları zombiye bağlar
export function buildZombieModel(z) {
  const t = z.type;
  const g = new THREE.Group();
  const inner = new THREE.Group();
  g.add(inner);
  z.inner = inner;
  // Zombi başına tek malzeme: vurulunca tamamen beyaz parlar
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  z.skinMat = material;

  const skin = vary(t.skin);
  const skinDark = shade(skin, 0.75);
  const uniform = t.gear || ['soldier', 'gunner', 'armored'].includes(z.typeKey);
  const cloth = uniform || z.typeKey === 'exploder' ? vary(t.cloth, 0.05) : chance(0.35) ? vary(t.cloth, 0.05) : vary(pick(SHIRTS));
  const pants = uniform ? t.pants : chance(0.4) ? t.pants : vary(pick(PANTS));
  const hair = pick(HAIR);
  const crawler = !!t.crawler;
  const fat = !!t.exploder;
  const bodyW = fat ? 0.74 : 0.6;
  const noArms = !!t.armless;
  // Rastgele sakatlık: normal zombilerde bazen bir kol yok
  const missingArm = !noArms && !t.ranged && !t.tool && ['normal', 'small', 'big'].includes(z.typeKey) && chance(0.12) ? (chance(0.5) ? 'L' : 'R') : null;
  // Topallama (animasyonda)
  z.limp = chance(0.35) ? rand(0.3, 0.7) : 0;

  // ---------- Bacaklar ----------
  z.legL = new THREE.Group();
  z.legR = new THREE.Group();
  if (crawler) {
    // Bacaksız: kalçada kanlı güdükler
    z.legL.position.set(-0.14, 0.2, 0.55);
    z.legR.position.set(0.14, 0.2, 0.55);
    for (const leg of [z.legL, z.legR]) {
      const v = new Voxels();
      v.add(0.2, 0.2, 0.3, 0, 0, 0.05, pants);
      v.add(0.18, 0.16, 0.05, 0, 0, 0.22, BLOOD);
      v.add(0.06, 0.06, 0.06, 0.03, 0.02, 0.26, BONE);
      leg.add(v.build(material));
    }
  } else {
    z.legL.position.set(-0.14, 0.82, 0);
    z.legR.position.set(0.14, 0.82, 0);
    const shoe = chance(0.75) ? pick(['#2b2b2b', '#4e342e', '#3e3e5e', '#5d5d5d']) : skinDark;
    for (const [leg, side] of [[z.legL, -1], [z.legR, 1]]) {
      const v = new Voxels();
      v.add(0.22, 0.44, 0.26, 0, -0.22, 0, pants);
      const torn = chance(0.4);
      if (torn) {
        // Yırtık paça: baldır açıkta
        v.add(0.18, 0.3, 0.2, 0, -0.6, 0, skin);
        v.add(0.23, 0.05, 0.27, 0, -0.46, 0, shade(pants, 0.8));
        v.add(0.06, 0.06, 0.02, side * 0.05, -0.62, -0.105, BLOOD);
      } else {
        v.add(0.21, 0.36, 0.25, 0, -0.62, 0, pants);
        v.add(0.04, 0.12, 0.02, side * 0.06, -0.3, -0.135, shade(pants, 0.7));
      }
      v.add(0.24, 0.12, 0.34, 0, -0.76, -0.04, shoe);
      v.add(0.22, 0.04, 0.06, 0, -0.71, -0.2, shade(shoe, 0.7));
      leg.add(v.build(material));
    }
  }
  inner.add(z.legL, z.legR);

  // ---------- Gövde ----------
  const body = new Voxels();
  if (crawler) {
    // Yerde sürünen gövde (yatay)
    body.add(0.56, 0.28, 0.72, 0, 0.32, 0.05, cloth);
    body.add(0.5, 0.18, 0.2, 0, 0.26, 0.44, pants);
    body.add(0.3, 0.02, 0.24, 0.08, 0.465, 0.05, skin);
    for (let i = 0; i < 3; i++) body.add(0.22, 0.02, 0.025, 0.08, 0.475, -0.04 + i * 0.07, BONE);
    body.add(0.1, 0.02, 0.1, -0.16, 0.465, 0.2, BLOOD);
  } else {
    body.add(bodyW, 0.12, 0.34, 0, 0.88, 0, shade(pants, 0.7));
    body.add(bodyW, 0.64, 0.36, 0, 1.26, 0, cloth);
    body.add(bodyW * 0.62, 0.07, 0.37, 0, 1.55, 0, shade(cloth, 0.8));
    body.add(0.18, 0.1, 0.18, 0, 1.6, 0, skin);
    if (fat) {
      // Şişkin göbek: dışa taşan, açık renkli, damarlı
      const belly = '#c5e1a5';
      body.add(0.64, 0.52, 0.3, 0, 1.1, -0.24, belly);
      body.add(0.52, 0.4, 0.16, 0, 1.08, -0.42, belly);
      body.add(0.36, 0.26, 0.1, 0, 1.06, -0.52, shade(belly, 0.95));
      body.add(0.06, 0.06, 0.02, 0, 1.02, -0.575, '#6d7d4a');
      for (const [x, y] of [[0.18, 1.24], [-0.2, 0.98], [0.12, 0.9], [-0.06, 1.3]]) body.add(0.07, 0.07, 0.07, x, y, -0.5, '#dce775');
    } else {
      // Yırtık gömlek, açıkta kalan kaburgalar, kan lekeleri
      const hx = rand(-0.12, 0.12);
      body.add(0.22, 0.2, 0.02, hx, 1.12, -0.185, skin);
      if (chance(0.6)) for (let i = 0; i < 3; i++) body.add(0.16, 0.025, 0.02, hx, 1.05 + i * 0.06, -0.195, BONE);
      for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) body.add(rand(0.05, 0.1), rand(0.05, 0.12), 0.02, rand(-0.25, 0.25), rand(1.0, 1.5), -0.185, BLOOD);
      // Gömlek saçakları
      for (let i = 0; i < 4; i++) body.add(rand(0.06, 0.12), rand(0.05, 0.12), 0.03, rand(-0.25, 0.25), 0.92, chance(0.5) ? -0.17 : 0.17, cloth);
      if (chance(0.5)) body.add(0.12, 0.1, 0.02, rand(-0.2, 0.2), 1.3, 0.185, BLOOD);
    }
  }
  inner.add(body.build(material));

  // ---------- Kollar ----------
  z.armL = new THREE.Group();
  z.armR = new THREE.Group();
  if (crawler) {
    z.armL.position.set(-0.36, 0.42, -0.28);
    z.armR.position.set(0.36, 0.42, -0.28);
  } else {
    z.armL.position.set(-bodyW / 2 - 0.1, 1.5, 0);
    z.armR.position.set(bodyW / 2 + 0.1, 1.5, 0);
  }
  for (const [arm, side] of [[z.armL, 'L'], [z.armR, 'R']]) {
    const v = new Voxels();
    if (noArms || missingArm === side) {
      // Kolsuz: omuzda kanlı güdük
      v.add(0.2, 0.14, 0.22, 0, -0.06, 0, cloth);
      v.add(0.16, 0.04, 0.18, 0, -0.15, 0, BLOOD);
      v.add(0.06, 0.05, 0.06, 0.02, -0.18, 0, BONE);
    } else {
      v.add(0.2, 0.3, 0.22, 0, -0.15, 0, cloth);
      v.add(0.21, 0.05, 0.23, 0, -0.29, 0, shade(cloth, 0.8));
      v.add(0.17, 0.32, 0.18, 0, -0.45, 0, skin);
      if (chance(0.3)) v.add(0.05, 0.08, 0.02, 0.03, -0.45, -0.095, BLOOD);
      v.add(0.19, 0.12, 0.2, 0, -0.66, 0, skinDark);
      // Pençe gibi parmaklar
      for (const fx of [-0.06, 0, 0.06]) v.add(0.045, 0.13, 0.05, fx, -0.78, -0.05, shade(skinDark, 0.85));
      v.add(0.045, 0.08, 0.05, side === 'L' ? 0.09 : -0.09, -0.7, -0.08, shade(skinDark, 0.85));
    }
    arm.add(v.build(material));
  }
  z.noArms = noArms;
  z.missingArm = missingArm;
  inner.add(z.armL, z.armR);

  // ---------- Kafa ----------
  z.head = new THREE.Group();
  if (crawler) z.head.position.set(0, 0.3, -0.5);
  else z.head.position.set(0, 1.58, 0);
  inner.add(z.head);
  const hw = crawler ? 0.42 : fat ? 0.44 : 0.46;
  const hh = crawler ? 0.5 : 0.6;
  z.headSize = { w: hw, h: hh };
  const head = new Voxels();
  const front = -hw / 2;
  head.add(hw, hh * 0.82, hw, 0, hh * 0.59, 0, skin);
  // Sarkık çene ve ağız
  head.add(hw * 0.84, hh * 0.18, hw * 0.88, 0, hh * 0.11, -0.03, skinDark);
  head.add(hw * 0.6, 0.08, 0.02, 0, hh * 0.24, front - 0.03, GUM);
  for (const tx of [-0.08, -0.02, 0.05, 0.1]) if (chance(0.8)) head.add(0.035, 0.045, 0.02, tx, hh * 0.27, front - 0.035, BONE);
  for (const tx of [-0.06, 0.03]) head.add(0.035, 0.04, 0.02, tx, hh * 0.19, front - 0.035, BONE);
  // Burun, göz çukurları, kaşlar, kulaklar
  head.add(0.07, 0.08, 0.05, 0, hh * 0.47, front - 0.02, skinDark);
  head.add(0.13, 0.1, 0.02, -0.11, hh * 0.64, front - 0.005, '#14200c');
  head.add(0.13, 0.1, 0.02, 0.11, hh * 0.64, front - 0.005, '#14200c');
  head.add(0.15, 0.04, 0.04, -0.11, hh * 0.74, front - 0.01, skinDark, 0, 0, 0.15);
  head.add(0.15, 0.04, 0.04, 0.11, hh * 0.74, front - 0.01, skinDark, 0, 0, -0.15);
  head.add(0.05, 0.12, 0.1, -hw / 2 - 0.02, hh * 0.55, 0, skinDark);
  if (chance(0.8)) head.add(0.05, 0.12, 0.1, hw / 2 + 0.02, hh * 0.55, 0, skinDark);
  // Seyrek saç tutamları, yara, bazen açık kafatası
  if (!t.helmet && !t.headgear) {
    for (let i = 0; i < 4 + Math.floor(Math.random() * 4); i++) {
      head.add(rand(0.08, 0.16), rand(0.04, 0.08), rand(0.08, 0.16), rand(-hw / 2 + 0.06, hw / 2 - 0.06), hh + 0.01, rand(-hw / 2 + 0.06, hw / 2 - 0.06), hair);
    }
    if (chance(0.25)) head.add(0.14, 0.03, 0.12, rand(-0.08, 0.08), hh + 0.02, rand(-0.05, 0.08), '#c2185b');
  }
  if (chance(0.6)) head.add(0.1, 0.08, 0.02, chance(0.5) ? -0.14 : 0.14, hh * 0.38, front - 0.006, BLOOD);
  z.head.add(head.build(material));
  // Parlayan gözler (ayrı malzeme)
  const eyeColor = fat ? '#ff6d00' : '#d4ff00';
  const eyes = new Voxels();
  eyes.add(0.05, 0.05, 0.02, -0.11 + rand(-0.02, 0.02), hh * 0.64, front - 0.012, eyeColor);
  eyes.add(0.05, 0.05, 0.02, 0.11 + rand(-0.02, 0.02), hh * 0.64, front - 0.012, eyeColor);
  const eyeMesh = eyes.build(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: eyeColor, emissiveIntensity: 1.6 }));
  eyeMesh.castShadow = false;
  z.head.add(eyeMesh);

  // Patlayan: göbekte parlayan damarlar (fitilde hızla yanıp söner)
  if (fat) {
    z.headMat = glowMat('#b2ff59', 0.5).clone();
    const veins = new Voxels();
    for (const [x, y, w, h] of [[-0.15, 1.15, 0.03, 0.3], [0.1, 1.2, 0.03, 0.24], [0.02, 0.98, 0.2, 0.03], [-0.05, 1.3, 0.16, 0.03]]) veins.add(w, h, 0.02, x, y, -0.585, '#b2ff59');
    const vm = veins.build(z.headMat);
    vm.castShadow = false;
    inner.add(vm);
  } else {
    z.headMat = material;
  }

  // ---------- Başlık: kova, trafik hunisi, kask ----------
  const gear = t.headgear || (z.helmet > 0 ? 'helmet' : null);
  if (gear) {
    const v = new Voxels();
    if (gear === 'bucket') {
      const metal = '#8e9aa3';
      v.add(hw + 0.12, 0.44, hw + 0.12, 0, hh + 0.02, 0, metal);
      v.add(hw + 0.18, 0.05, hw + 0.18, 0, hh - 0.18, 0, shade(metal, 0.8));
      v.add(hw + 0.14, 0.04, hw + 0.14, 0, hh + 0.08, 0, shade(metal, 0.9));
      v.add(0.03, 0.03, hw + 0.3, -hw / 2 - 0.1, hh - 0.02, 0, '#555');
      v.add(0.12, 0.1, 0.02, 0.06, hh + 0.04, -hw / 2 - 0.07, shade(metal, 0.7));
    } else if (gear === 'cone') {
      const orange = '#ff6f00';
      v.add(hw + 0.24, 0.06, hw + 0.24, 0, hh - 0.02, 0, shade(orange, 0.85));
      const layers = [[0.42, 0.12], [0.36, 0.12], [0.3, 0.12], [0.22, 0.12], [0.14, 0.12], [0.08, 0.1]];
      let y = hh + 0.07;
      layers.forEach(([w, h], i) => {
        v.add(w, h, w, 0, y, 0, i === 2 || i === 3 ? '#f5f5f5' : orange);
        y += h;
      });
    } else {
      v.add(hw + 0.08, 0.22, hw + 0.08, 0, hh - 0.04 + 0.11, 0, t.gear || '#5f6b6d');
      v.add(hw + 0.14, 0.04, hw + 0.14, 0, hh - 0.1, 0, shade(t.gear || '#5f6b6d', 0.8));
    }
    z.helmetMesh = v.build(material);
    z.head.add(z.helmetMesh);
  }
  if (z.armor > 0) {
    const v = new Voxels();
    const vest = t.gear || '#4a5459';
    v.add(bodyW + 0.08, 0.56, 0.44, 0, 1.24, 0, vest);
    v.add(0.16, 0.14, 0.04, -0.14, 1.32, -0.24, shade(vest, 0.8));
    v.add(0.16, 0.14, 0.04, 0.14, 1.32, -0.24, shade(vest, 0.8));
    v.add(0.16, 0.12, 0.04, -0.14, 1.12, -0.24, shade(vest, 0.8));
    v.add(0.16, 0.12, 0.04, 0.14, 1.12, -0.24, shade(vest, 0.8));
    z.vestMesh = v.build(material);
    inner.add(z.vestMesh);
  }

  // ---------- El aleti: kürek ----------
  if (t.tool === 'shovel' && !noArms) {
    const v = new Voxels();
    v.add(0.06, 0.95, 0.06, 0, -0.95, -0.02, '#6d4c41');
    v.add(0.2, 0.06, 0.08, 0, -0.5, -0.02, '#3e2723');
    v.add(0.26, 0.32, 0.04, 0, -1.55, -0.02, '#9aa5ad');
    v.add(0.22, 0.06, 0.06, 0, -1.38, -0.02, '#78858d');
    z.armR.add(v.build(material));
  }

  if (crawler) inner.position.y = 0;
  return g;
}

// Zombi sahneden kalkınca geometrileri serbest bırak (paylaşılan kutu geometrisi hariç)
export function disposeZombieMesh(mesh, keep) {
  mesh.traverse((o) => {
    if (o.isMesh && o.geometry !== keep) o.geometry.dispose();
  });
}
