import * as THREE from 'three';
import { glowMat } from '../world/materials.js';
import { rand, chance } from '../core/math.js';
import { Voxels } from '../world/voxels.js';

// Kutu zombi modeli (eğlenceli, kansız). Her uzuv tek geometriye birleştirilir
// (köşe renkleriyle): zombi başına az çizim çağrısı.

// Renk yardımcıları
const shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const vary = (c, amt = 0.08) => {
  const col = new THREE.Color(c);
  const hsl = {};
  col.getHSL(hsl);
  col.setHSL(hsl.h + rand(-amt, amt) * 0.15, Math.min(1, hsl.s * rand(1 - amt, 1 + amt)), Math.min(1, hsl.l * rand(1 - amt, 1 + amt)));
  return '#' + col.getHexString();
};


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

  // Eğlenceli, çizgi film gibi: parlak yeşil ten, sade giysi, kan ve kemik yok
  const skin = vary(t.skin, 0.04);
  const skinDark = shade(skin, 0.82);
  const cloth = vary(t.cloth, 0.05);
  const pants = t.pants;
  const crawler = !!t.crawler;
  const fat = !!t.exploder;
  const bodyW = fat ? 0.74 : 0.6;
  const noArms = !!t.armless;
  z.missingArm = null;
  // Hafif topallama (komik sallanma)
  z.limp = chance(0.25) ? rand(0.2, 0.5) : 0;

  // ---------- Bacaklar ----------
  z.legL = new THREE.Group();
  z.legR = new THREE.Group();
  if (crawler) {
    // Bacaksız: kalçada kısa yuvarlak güdükler
    z.legL.position.set(-0.14, 0.2, 0.55);
    z.legR.position.set(0.14, 0.2, 0.55);
    for (const leg of [z.legL, z.legR]) {
      const v = new Voxels();
      v.add(0.22, 0.22, 0.3, 0, 0, 0.05, pants);
      v.add(0.2, 0.18, 0.06, 0, 0, 0.22, shade(pants, 0.8));
      leg.add(v.build(material));
    }
  } else {
    z.legL.position.set(-0.14, 0.82, 0);
    z.legR.position.set(0.14, 0.82, 0);
    for (const leg of [z.legL, z.legR]) {
      const v = new Voxels();
      v.add(0.22, 0.7, 0.26, 0, -0.35, 0, pants);
      v.add(0.24, 0.12, 0.32, 0, -0.76, -0.03, shade(pants, 0.6));
      leg.add(v.build(material));
    }
  }
  inner.add(z.legL, z.legR);

  // ---------- Gövde ----------
  const body = new Voxels();
  if (crawler) {
    body.add(0.56, 0.28, 0.72, 0, 0.32, 0.05, cloth);
    body.add(0.5, 0.18, 0.2, 0, 0.26, 0.44, pants);
  } else {
    body.add(bodyW, 0.75, 0.36, 0, 1.2, 0, cloth);
    // Yırtık gömlekten görünen ten (eski oyundaki gibi)
    body.add(bodyW * 0.5, 0.2, 0.37, 0.08, 1.0, -0.01, skin);
    if (fat) {
      // Koca göbek: yuvarlak, açık yeşil, sivilceli
      const belly = '#c5e1a5';
      body.add(0.64, 0.52, 0.3, 0, 1.1, -0.24, belly);
      body.add(0.52, 0.4, 0.16, 0, 1.08, -0.42, belly);
      body.add(0.36, 0.26, 0.1, 0, 1.06, -0.52, belly);
      body.add(0.06, 0.06, 0.02, 0, 1.02, -0.575, '#8bc34a');
      for (const [x, y] of [[0.18, 1.24], [-0.2, 0.98], [0.12, 0.9], [-0.06, 1.3]]) body.add(0.08, 0.08, 0.08, x, y, -0.5, '#dce775');
    }
  }
  inner.add(body.build(material));

  // ---------- Kollar (öne uzanmış) ----------
  z.armL = new THREE.Group();
  z.armR = new THREE.Group();
  if (crawler) {
    z.armL.position.set(-0.36, 0.42, -0.28);
    z.armR.position.set(0.36, 0.42, -0.28);
  } else {
    z.armL.position.set(-bodyW / 2 - 0.1, 1.5, 0);
    z.armR.position.set(bodyW / 2 + 0.1, 1.5, 0);
  }
  for (const arm of [z.armL, z.armR]) {
    const v = new Voxels();
    if (noArms) {
      // Kolsuz: kısa kollu gömlek, kol yok
      v.add(0.2, 0.16, 0.22, 0, -0.07, 0, cloth);
    } else {
      v.add(0.18, 0.7, 0.2, 0, -0.33, 0, skin);
      v.add(0.19, 0.12, 0.21, 0, -0.64, 0, skinDark);
    }
    arm.add(v.build(material));
  }
  z.noArms = noArms;
  inner.add(z.armL, z.armR);

  // ---------- Kafa: dikdörtgen kutu ----------
  z.head = new THREE.Group();
  if (crawler) z.head.position.set(0, 0.3, -0.5);
  else z.head.position.set(0, 1.58, 0);
  inner.add(z.head);
  const hw = crawler ? 0.42 : fat ? 0.5 : 0.46;
  const hh = crawler ? 0.5 : 0.6;
  z.headSize = { w: hw, h: hh };
  const head = new Voxels();
  const front = -hw / 2;
  head.add(hw, hh, hw, 0, hh / 2, 0, fat ? '#b2ff59' : skin);
  // Ağız çizgisi
  head.add(0.24, 0.06, 0.02, 0, hh * 0.25, front - 0.01, '#1b3010');
  z.head.add(head.build(material));
  // Parlayan gözler (ayrı malzeme)
  const eyeColor = fat ? '#ff6d00' : '#d4ff00';
  const eyes = new Voxels();
  eyes.add(0.09, 0.07, 0.02, -0.11, hh * 0.62, front - 0.012, eyeColor);
  eyes.add(0.09, 0.07, 0.02, 0.11, hh * 0.62, front - 0.012, eyeColor);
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
