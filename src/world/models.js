import * as THREE from 'three';
import { part, mat, glowMat } from './materials.js';
import { AMMO } from '../weapons/weaponData.js';
import { voxelMesh } from './voxels.js';

// Tek parça modeli grup içine koyar (silahın sahibi grubu taşır, döndürür)
function wrap(mesh) {
  const g = new THREE.Group();
  g.add(mesh);
  return g;
}

// Tüm eşya modelleri kutulardan; ileri yön -Z (kamera ile aynı).

// Silahlar küçük kutulardan ayrıntılı (tek parça, köşe renkli)
export function crowbarModel() {
  return wrap(voxelMesh((v) => {
    const red = '#9b1c1c';
    v.add(0.045, 0.045, 0.62, 0, 0, -0.04, red);
    // Boya dökülmüş yerler
    for (const z of [-0.2, 0.05, 0.12]) v.add(0.047, 0.02, 0.04, 0, 0.015, z, '#7a7a7a');
    // Kanca: kıvrık uç ve yarık
    v.add(0.045, 0.045, 0.12, 0, 0.03, -0.39, red, 0.5);
    v.add(0.045, 0.045, 0.1, 0, 0.1, -0.45, red, 1.2);
    v.add(0.05, 0.02, 0.05, 0, 0.15, -0.46, '#5a5a5a');
    v.add(0.012, 0.05, 0.05, 0, 0.15, -0.44, '#222');
    // Düz uç
    v.add(0.06, 0.02, 0.06, 0, -0.01, 0.3, '#7a7a7a');
    // Bantlı sap
    v.add(0.058, 0.058, 0.2, 0, 0, 0.17, '#222');
    for (const z of [0.1, 0.16, 0.22]) v.add(0.062, 0.062, 0.015, 0, 0, z, '#3a3a3a');
  }));
}

export function pistolModel() {
  return wrap(voxelMesh((v) => {
    const slide = '#2d2f33';
    v.add(0.07, 0.07, 0.3, 0, 0.06, -0.05, slide);
    for (let i = 0; i < 4; i++) v.add(0.073, 0.05, 0.012, 0, 0.06, 0.05 + i * 0.022, '#1c1d20');
    v.add(0.015, 0.02, 0.015, 0, 0.105, -0.18, '#111');
    v.add(0.05, 0.02, 0.015, 0, 0.105, 0.085, '#111');
    v.add(0.01, 0.01, 0.012, -0.012, 0.1, 0.085, '#e0e0e0');
    v.add(0.01, 0.01, 0.012, 0.012, 0.1, 0.085, '#e0e0e0');
    v.add(0.03, 0.03, 0.02, 0, 0.055, -0.205, '#0d0d0d');
    v.add(0.02, 0.025, 0.05, 0.036, 0.07, -0.03, '#6b6b6b');
    v.add(0.066, 0.04, 0.22, 0, 0.015, -0.06, '#25272a');
    v.add(0.06, 0.012, 0.075, 0, -0.035, -0.04, '#25272a');
    v.add(0.06, 0.045, 0.012, 0, -0.015, -0.08, '#25272a');
    v.add(0.012, 0.035, 0.012, 0, -0.012, -0.03, '#111');
    v.add(0.064, 0.16, 0.085, 0, -0.07, 0.06, '#3a2a1a', -0.25);
    v.add(0.068, 0.1, 0.06, 0, -0.07, 0.06, '#4a3524', -0.25);
    v.add(0.068, 0.02, 0.09, 0, -0.15, 0.085, '#1a1a1a', -0.25);
    // Altta küçük fener
    v.add(0.04, 0.035, 0.07, 0, -0.022, -0.15, '#3a3a3a');
    v.add(0.034, 0.03, 0.01, 0, -0.022, -0.186, '#fff8e1');
  }));
}

export function shotgunModel() {
  return wrap(voxelMesh((v) => {
    const steel = '#2c2c2c';
    const wood = '#6b4423';
    v.add(0.05, 0.05, 0.9, 0, 0.05, -0.3, steel);
    v.add(0.055, 0.055, 0.03, 0, 0.05, -0.75, '#1a1a1a');
    v.add(0.015, 0.015, 0.015, 0, 0.082, -0.73, '#dddddd');
    v.add(0.045, 0.045, 0.7, 0, -0.01, -0.2, '#262626');
    v.add(0.09, 0.075, 0.25, 0, 0, -0.35, wood);
    for (const z of [-0.43, -0.37, -0.31, -0.27]) v.add(0.093, 0.012, 0.02, 0, 0.02, z, '#4a2f17');
    v.add(0.08, 0.11, 0.3, 0, 0.02, 0.21, '#2a2a2a');
    v.add(0.082, 0.03, 0.12, 0.002, 0.05, 0.18, '#4d4d4d');
    v.add(0.06, 0.012, 0.08, 0, -0.04, 0.27, '#1f1f1f');
    v.add(0.012, 0.035, 0.012, 0, -0.03, 0.27, '#111');
    v.add(0.07, 0.15, 0.16, 0, -0.07, 0.42, wood, 0.35);
    v.add(0.075, 0.16, 0.38, 0, -0.06, 0.63, wood, 0.08);
    v.add(0.08, 0.17, 0.03, 0, -0.08, 0.83, '#111', 0.08);
    // Namlu altı fener
    v.add(0.05, 0.045, 0.12, 0, -0.06, -0.57, '#333');
    v.add(0.042, 0.038, 0.01, 0, -0.06, -0.635, '#fff8e1');
  }));
}

export function smgModel() {
  return wrap(voxelMesh((v) => {
    const body = '#232323';
    v.add(0.08, 0.12, 0.45, 0, 0.02, 0, body);
    v.add(0.05, 0.015, 0.36, 0, 0.087, -0.02, '#111');
    for (let i = 0; i < 7; i++) v.add(0.056, 0.012, 0.02, 0, 0.098, -0.17 + i * 0.05, '#0d0d0d');
    // Kırmızı nokta nişangah
    v.add(0.05, 0.05, 0.08, 0, 0.13, 0.0, '#1a1a1a');
    v.add(0.04, 0.035, 0.01, 0, 0.132, -0.041, '#b71c1c');
    v.add(0.06, 0.06, 0.18, 0, 0.03, -0.31, '#1a1a1a');
    for (const z of [-0.36, -0.31, -0.26]) for (const x of [-0.031, 0.031]) v.add(0.004, 0.02, 0.02, x, 0.03, z, '#3d3d3d');
    v.add(0.035, 0.035, 0.05, 0, 0.03, -0.42, '#0d0d0d');
    v.add(0.015, 0.035, 0.015, 0, 0.075, -0.38, '#111');
    v.add(0.05, 0.22, 0.08, 0, -0.16, -0.09, '#1a1a1a', 0.15);
    v.add(0.054, 0.025, 0.085, 0, -0.27, -0.07, '#333', 0.15);
    v.add(0.06, 0.14, 0.07, 0, -0.1, 0.14, '#1a1a1a', -0.2);
    v.add(0.055, 0.012, 0.08, 0, -0.045, 0.06, '#1f1f1f');
    v.add(0.012, 0.03, 0.012, 0, -0.03, 0.05, '#111');
    v.add(0.015, 0.015, 0.3, -0.03, 0.0, 0.38, '#333');
    v.add(0.015, 0.015, 0.3, 0.03, 0.0, 0.38, '#333');
    v.add(0.08, 0.1, 0.025, 0, -0.02, 0.53, '#222');
    v.add(0.02, 0.03, 0.04, 0.045, 0.04, 0.05, '#555');
  }));
}

export function rocketModel() {
  return wrap(voxelMesh((v) => {
    const olive = '#4b5320';
    v.add(0.17, 0.17, 1.05, 0, 0, -0.05, olive);
    v.add(0.2, 0.2, 0.08, 0, 0, -0.58, '#3a3f1a');
    v.add(0.2, 0.2, 0.08, 0, 0, 0.47, '#3a3f1a');
    v.add(0.14, 0.14, 0.01, 0, 0, -0.625, '#0d0d0d');
    for (const z of [-0.35, 0.25]) v.add(0.175, 0.175, 0.03, 0, 0, z, '#c8b400');
    v.add(0.08, 0.16, 0.1, 0, -0.15, 0.05, '#222', -0.15);
    v.add(0.06, 0.012, 0.08, 0, -0.1, -0.03, '#1f1f1f');
    v.add(0.06, 0.12, 0.08, 0, -0.13, -0.3, '#222');
    // Optik nişangah
    v.add(0.06, 0.08, 0.16, -0.12, 0.1, -0.1, '#222');
    v.add(0.05, 0.05, 0.01, -0.12, 0.1, -0.185, '#4fc3f7');
    v.add(0.03, 0.04, 0.03, -0.1, 0.06, -0.1, '#333');
    v.add(0.17, 0.04, 0.3, 0, 0.1, 0.1, '#3a3f1a');
  }));
}

export function rocketProjectileModel() {
  const g = new THREE.Group();
  part(g, 0.12, 0.12, 0.45, 0, 0, 0, '#5a6328');
  part(g, 0.1, 0.1, 0.12, 0, 0, -0.28, '#b71c1c');
  part(g, 0.08, 0.08, 0.06, 0, 0, 0.25, glowMat('#ffb300', 2));
  return g;
}

export function grenadeModel() {
  const g = new THREE.Group();
  part(g, 0.13, 0.15, 0.13, 0, 0, 0, '#3d4a2a');
  part(g, 0.05, 0.05, 0.05, 0, 0.1, 0, '#888');
  part(g, 0.02, 0.1, 0.03, 0.05, 0.05, 0, '#999');
  return g;
}

export function tntModel() {
  const g = new THREE.Group();
  for (let i = -1; i <= 1; i++) part(g, 0.08, 0.36, 0.08, i * 0.085, 0, 0, '#c0392b');
  part(g, 0.27, 0.05, 0.1, 0, 0.05, 0, '#222');
  part(g, 0.27, 0.05, 0.1, 0, -0.09, 0, '#222');
  part(g, 0.015, 0.12, 0.015, 0, 0.24, 0, '#eee');
  return g;
}

export function c4Model() {
  const g = new THREE.Group();
  part(g, 0.28, 0.08, 0.18, 0, 0, 0, '#b8b08d');
  part(g, 0.1, 0.03, 0.08, 0.04, 0.055, 0, '#222');
  const led = part(g, 0.025, 0.025, 0.025, -0.08, 0.055, 0.03, glowMat('#ff1744', 3));
  led.name = 'led';
  part(g, 0.3, 0.02, 0.02, 0, 0.0, 0.08, '#c62828');
  return g;
}

// Reaktörü patlatan özel C4: Dr. Kaos'un yaptığı dört paketli, ekranlı bomba
export function superC4Model() {
  const g = new THREE.Group();
  part(g, 0.62, 0.1, 0.44, 0, -0.04, 0, '#263238');
  for (const x of [-0.21, -0.07, 0.07, 0.21]) part(g, 0.12, 0.14, 0.36, x, 0.08, 0, '#c6bd8f');
  part(g, 0.64, 0.05, 0.07, 0, 0.13, -0.12, '#ffb300');
  part(g, 0.64, 0.05, 0.07, 0, 0.13, 0.12, '#ffb300');
  part(g, 0.3, 0.1, 0.2, 0, 0.19, 0, '#111');
  part(g, 0.24, 0.02, 0.1, 0, 0.25, 0.02, glowMat('#ff1744', 2.2));
  part(g, 0.02, 0.3, 0.02, 0.27, 0.27, -0.16, '#cfd8dc');
  const led = part(g, 0.06, 0.06, 0.06, 0.27, 0.44, -0.16, glowMat('#ea80fc', 3));
  led.name = 'led';
  for (const [z, c] of [[-0.17, '#e53935'], [0, '#1e88e5'], [0.17, '#fdd835']]) part(g, 0.6, 0.02, 0.02, 0, 0.16, z, c);
  return g;
}

// DNA tüpü: cam tüpün içinde renkli sarmal
export function dnaModel(color = '#76ff03') {
  const g = new THREE.Group();
  part(g, 0.26, 0.07, 0.26, 0, -0.28, 0, '#455a64');
  part(g, 0.26, 0.07, 0.26, 0, 0.32, 0, '#455a64');
  for (let i = 0; i < 7; i++) {
    const a = i * 0.75;
    const y = -0.2 + i * 0.075;
    const x = Math.cos(a) * 0.07;
    const z = Math.sin(a) * 0.07;
    part(g, 0.045, 0.045, 0.045, x, y, z, glowMat(color, 1.8));
    part(g, 0.045, 0.045, 0.045, -x, y, -z, glowMat('#ffffff', 1));
    const bar = part(g, 0.14, 0.012, 0.012, 0, y, 0, '#eceff1');
    bar.rotation.y = -a;
  }
  part(g, 0.22, 0.54, 0.22, 0, 0.02, 0, mat('#e1f5fe', { transparent: true, opacity: 0.22, depthWrite: false }));
  return g;
}

export function moonCrystalModel() {
  const g = new THREE.Group();
  for (const [x, z, h, r] of [[0, 0, 0.6, 0], [0.14, 0.05, 0.36, 0.35], [-0.13, 0.06, 0.4, -0.3], [0.02, -0.13, 0.3, 0.2]]) {
    const c = part(g, 0.13, h, 0.13, x, h / 2 - 0.25, z, glowMat('#40c4ff', 1.6));
    c.rotation.z = -r;
    c.rotation.y = 0.8;
  }
  return g;
}

export function zombieHeadModel() {
  const g = new THREE.Group();
  part(g, 0.42, 0.5, 0.42, 0, 0, 0, glowMat('#8dff4a', 0.6));
  part(g, 0.08, 0.06, 0.02, -0.1, 0.06, -0.215, glowMat('#ffeb3b', 2));
  part(g, 0.08, 0.06, 0.02, 0.1, 0.06, -0.215, glowMat('#ffeb3b', 2));
  part(g, 0.2, 0.05, 0.02, 0, -0.1, -0.215, '#1b3010');
  return g;
}

export function gasCanModel() {
  const g = new THREE.Group();
  part(g, 0.36, 0.45, 0.18, 0, 0, 0, '#c62828');
  part(g, 0.24, 0.05, 0.05, 0.02, 0.26, 0, '#222');
  part(g, 0.05, 0.08, 0.05, -0.13, 0.27, 0, '#222');
  part(g, 0.37, 0.04, 0.19, 0, 0.05, 0, '#8e1b1b');
  return g;
}

// Açık mermi kutusu: rengi ve içindeki mermiler silaha göre değişir
export function ammoBoxModel(id = 'pistol') {
  const a = AMMO[id];
  const [w, h] = a.size;
  return wrap(voxelMesh((v) => {
    v.add(0.36, 0.18, 0.22, 0, 0, 0, a.color);
    v.add(0.375, 0.035, 0.235, 0, 0.075, 0, '#1c1c1c');
    v.add(0.37, 0.05, 0.23, 0, -0.02, 0, a.tip);
    const n = Math.max(2, Math.min(5, Math.floor(0.3 / (w * 1.7))));
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (0.3 / n);
      v.add(w, h, w, x, 0.09 + h / 2, 0, '#c9a227');
      v.add(w * 0.8, h * 0.4, w * 0.8, x, 0.09 + h * 1.15, 0, a.tip);
    }
  }));
}

export function armorModel() {
  const g = new THREE.Group();
  part(g, 0.48, 0.55, 0.18, 0, 0, 0, '#2c3e50');
  part(g, 0.36, 0.3, 0.04, 0, 0.04, -0.1, '#3d566e');
  part(g, 0.1, 0.12, 0.2, -0.17, 0.3, 0, '#2c3e50');
  part(g, 0.1, 0.12, 0.2, 0.17, 0.3, 0, '#2c3e50');
  return g;
}

export function medkitModel() {
  const g = new THREE.Group();
  part(g, 0.4, 0.26, 0.18, 0, 0, 0, '#f5f5f5');
  part(g, 0.18, 0.05, 0.19, 0, 0, 0, '#d32f2f');
  part(g, 0.05, 0.18, 0.19, 0, 0, 0, '#d32f2f');
  part(g, 0.14, 0.04, 0.04, 0, 0.15, 0, '#555');
  return g;
}

// Çiğ et parçası (kemikli)
export function meatModel() {
  const g = new THREE.Group();
  part(g, 0.34, 0.16, 0.24, 0, 0, 0, '#c62828');
  part(g, 0.26, 0.04, 0.2, 0, 0.09, 0, '#ef9a9a');
  part(g, 0.3, 0.06, 0.06, 0.24, 0.02, 0, '#f5f5f5');
  part(g, 0.08, 0.1, 0.1, 0.4, 0.02, 0, '#f5f5f5');
  return g;
}

export function laserModel() {
  const g = wrap(voxelMesh((v) => {
    v.add(0.1, 0.12, 0.42, 0, 0.04, -0.05, '#eceff1');
    v.add(0.13, 0.05, 0.3, 0, 0.12, -0.02, '#90a4ae');
    for (let i = 0; i < 4; i++) v.add(0.104, 0.02, 0.02, 0, 0.0, -0.18 + i * 0.05, '#b0bec5');
    v.add(0.08, 0.2, 0.1, 0, -0.08, 0.08, '#37474f', -0.15);
    v.add(0.06, 0.012, 0.07, 0, -0.025, -0.01, '#546e7a');
    v.add(0.012, 0.03, 0.012, 0, -0.012, -0.02, '#263238');
    v.add(0.04, 0.04, 0.06, 0, 0.17, 0.03, '#263238');
  }));
  part(g, 0.06, 0.06, 0.2, 0, 0.05, -0.33, glowMat('#ff1744', 2));
  part(g, 0.11, 0.06, 0.06, 0, 0.02, 0.12, glowMat('#00e5ff', 1.5));
  return g;
}

// Giyilebilir ekipman (yerde duran hali)
export function gearModel(id) {
  return wrap(voxelMesh((v) => {
    switch (id) {
      case 'headlamp':
        v.add(0.3, 0.05, 0.3, 0, 0, 0, '#222');
        v.add(0.1, 0.08, 0.06, 0, 0.02, -0.16, '#ffd54f');
        v.add(0.07, 0.05, 0.01, 0, 0.02, -0.19, '#fffde7');
        break;
      case 'cone':
        v.add(0.34, 0.04, 0.34, 0, 0, 0, '#e65100');
        [[0.24, '#ff6f00'], [0.19, '#f5f5f5'], [0.14, '#ff6f00'], [0.09, '#ff6f00']].forEach(([w, c], i) => v.add(w, 0.09, w, 0, 0.065 + i * 0.09, 0, c));
        break;
      case 'bucket':
        v.add(0.3, 0.28, 0.3, 0, 0.14, 0, '#8e9aa3');
        v.add(0.34, 0.03, 0.34, 0, 0.27, 0, '#78858d');
        v.add(0.02, 0.02, 0.36, -0.16, 0.3, 0, '#555');
        break;
      case 'helmet':
        v.add(0.32, 0.16, 0.34, 0, 0.08, 0, '#556b2f');
        v.add(0.36, 0.03, 0.38, 0, 0.0, 0, '#3f4f22');
        break;
      case 'hoodie': case 'leather': case 'military': {
        const c = { hoodie: '#5c6bc0', leather: '#5d4037', military: '#4b5320' }[id];
        v.add(0.4, 0.08, 0.34, 0, 0, 0, c);
        v.add(0.14, 0.08, 0.3, -0.26, 0, 0, c);
        v.add(0.14, 0.08, 0.3, 0.26, 0, 0, c);
        v.add(0.04, 0.085, 0.3, 0, 0.002, 0, '#222');
        break;
      }
      case 'jeans': case 'cargo': case 'armyPants': {
        const c = { jeans: '#3f51b5', cargo: '#8d7b5a', armyPants: '#4b5320' }[id];
        v.add(0.34, 0.07, 0.14, 0, 0, -0.12, c);
        v.add(0.14, 0.07, 0.42, -0.09, 0, 0.12, c);
        v.add(0.14, 0.07, 0.42, 0.09, 0, 0.12, c);
        break;
      }
      default: {
        const c = { sneakers: '#eceff1', boots: '#4e342e', armyBoots: '#33302a' }[id] || '#777';
        for (const x of [-0.09, 0.09]) {
          v.add(0.12, 0.08, 0.26, x, 0, 0, c);
          v.add(0.12, 0.12, 0.1, x, 0.07, 0.08, c);
          v.add(0.125, 0.03, 0.27, x, -0.03, 0, '#222');
        }
      }
    }
  }));
}

// Araç tamir parçaları
export function vehiclePartModel(id) {
  return wrap(voxelMesh((v) => {
    switch (id) {
      case 'tire':
        v.add(0.14, 0.28, 0.44, 0, 0, 0, '#1c1c1c');
        v.add(0.14, 0.44, 0.28, 0, 0, 0, '#1c1c1c');
        v.add(0.16, 0.2, 0.2, 0, 0, 0, '#b0bec5');
        v.add(0.18, 0.07, 0.07, 0, 0, 0, '#546e7a');
        break;
      case 'battery':
        v.add(0.36, 0.22, 0.22, 0, 0, 0, '#263238');
        v.add(0.38, 0.05, 0.24, 0, 0.12, 0, '#43a047');
        v.add(0.06, 0.06, 0.06, -0.12, 0.17, 0, '#e53935');
        v.add(0.06, 0.06, 0.06, 0.12, 0.17, 0, '#eceff1');
        break;
      case 'engine':
        v.add(0.32, 0.24, 0.42, 0, 0, 0, '#78909c');
        v.add(0.12, 0.12, 0.36, -0.13, 0.16, 0, '#ff7043');
        v.add(0.12, 0.12, 0.36, 0.13, 0.16, 0, '#ff7043');
        v.add(0.2, 0.2, 0.06, 0, 0, -0.24, '#263238');
        v.add(0.38, 0.06, 0.06, 0, -0.08, 0.1, '#455a64');
        break;
      default:
        v.add(0.46, 0.05, 0.34, 0, 0, 0, '#90a4ae');
        v.add(0.46, 0.14, 0.05, 0, -0.05, -0.17, '#78909c');
        for (const x of [-0.18, 0.18]) v.add(0.04, 0.02, 0.04, x, 0.035, 0.12, '#37474f');
    }
  }));
}

// Yerdeki fener (seviyeye göre büyür)
export function flashlightItemModel(level = 2) {
  const s = level >= 3 ? 1.3 : 1;
  const g = wrap(voxelMesh((v) => {
    v.add(0.07 * s, 0.07 * s, 0.3 * s, 0, 0, 0, level >= 3 ? '#b71c1c' : '#263238');
    v.add(0.11 * s, 0.11 * s, 0.08 * s, 0, 0, -0.18 * s, '#37474f');
  }));
  part(g, 0.09 * s, 0.09 * s, 0.02, 0, 0, -0.225 * s, glowMat('#fff8e1', 2));
  return g;
}

// Zehir şişesi (bilim insanları fırlatır)
export function flaskModel() {
  const g = new THREE.Group();
  part(g, 0.16, 0.2, 0.16, 0, 0, 0, glowMat('#76ff03', 1.2));
  part(g, 0.06, 0.1, 0.06, 0, 0.15, 0, '#eceff1');
  return g;
}

export function knifeModel() {
  return wrap(voxelMesh((v) => {
    const steel = '#cfd8dc';
    v.add(0.012, 0.05, 0.24, 0, 0.005, -0.18, steel);
    v.add(0.012, 0.036, 0.05, 0, 0.012, -0.32, steel);
    v.add(0.012, 0.02, 0.03, 0, 0.02, -0.355, steel);
    v.add(0.014, 0.012, 0.22, 0, -0.018, -0.18, '#f5f7f8');
    // Testere dişleri
    for (let i = 0; i < 4; i++) v.add(0.013, 0.012, 0.012, 0, 0.036, -0.1 - i * 0.028, '#90a4ae');
    v.add(0.05, 0.075, 0.02, 0, 0, -0.05, '#1a1a1a');
    v.add(0.034, 0.046, 0.15, 0, 0, 0.035, '#5d4037');
    for (const z of [0, 0.035, 0.07]) v.add(0.037, 0.049, 0.012, 0, 0, z, '#1a1a1a');
    v.add(0.042, 0.054, 0.025, 0, 0, 0.12, '#1a1a1a');
  }));
}

export function axeModel() {
  return wrap(voxelMesh((v) => {
    v.add(0.042, 0.055, 0.78, 0, 0, -0.02, '#8d5524');
    v.add(0.05, 0.062, 0.2, 0, 0, 0.26, '#1a1a1a');
    for (const z of [0.2, 0.26, 0.32]) v.add(0.053, 0.065, 0.012, 0, 0, z, '#161616');
    // Balta başı: gövde, geniş ağız, parlak keskin kenar
    v.add(0.07, 0.12, 0.13, 0, 0.01, -0.38, '#c62828');
    v.add(0.05, 0.1, 0.17, 0, 0.11, -0.38, '#c62828');
    v.add(0.034, 0.06, 0.24, 0, 0.185, -0.38, '#b0bec5');
    v.add(0.014, 0.03, 0.27, 0, 0.225, -0.38, '#f5f7f8');
    v.add(0.06, 0.05, 0.08, 0, -0.07, -0.38, '#90a4ae');
  }));
}

// Dürbün: iki silahta da ortak
function scopeParts(v, y, z) {
  v.add(0.04, 0.04, 0.26, 0, y, z, '#151515');
  v.add(0.058, 0.058, 0.08, 0, y, z - 0.15, '#181818');
  v.add(0.052, 0.052, 0.06, 0, y, z + 0.14, '#181818');
  v.add(0.044, 0.044, 0.006, 0, y, z - 0.192, '#4fc3f7');
  v.add(0.025, 0.03, 0.03, 0, y + 0.03, z, '#1c1c1c');
  for (const dz of [-0.07, 0.07]) v.add(0.03, 0.05, 0.025, 0, y - 0.035, z + dz, '#1c1c1c');
}

export function sniperModel() {
  return wrap(voxelMesh((v) => {
    const body = '#5d6d3a';
    v.add(0.07, 0.09, 0.42, 0, 0.01, 0, body);
    v.add(0.06, 0.06, 0.32, 0, 0.015, -0.36, body);
    for (const z of [-0.46, -0.38, -0.3]) v.add(0.063, 0.02, 0.04, 0, 0.02, z, '#161616');
    v.add(0.032, 0.032, 0.5, 0, 0.025, -0.72, '#1c1c1c');
    v.add(0.05, 0.05, 0.08, 0, 0.025, -0.98, '#151515');
    v.add(0.045, 0.15, 0.09, 0, -0.1, -0.09, '#1a1a1a', 0.1);
    v.add(0.055, 0.14, 0.07, 0, -0.09, 0.14, '#1a1a1a', -0.25);
    v.add(0.06, 0.1, 0.3, 0, -0.01, 0.36, body);
    v.add(0.05, 0.03, 0.18, 0, 0.055, 0.36, body);
    v.add(0.064, 0.14, 0.03, 0, -0.02, 0.52, '#141414');
    v.add(0.05, 0.02, 0.02, 0.05, 0.03, 0.08, '#9e9e9e');
    scopeParts(v, 0.115, 0.0);
  }));
}

export function awmModel() {
  return wrap(voxelMesh((v) => {
    const body = '#4a6b3f';
    v.add(0.085, 0.11, 0.46, 0, 0, 0.02, body);
    v.add(0.075, 0.075, 0.36, 0, 0, -0.38, body);
    v.add(0.05, 0.05, 0.3, 0, 0.05, -0.2, '#1c1c1c');
    v.add(0.038, 0.038, 0.66, 0, 0.045, -0.82, '#1c1c1c');
    v.add(0.065, 0.06, 0.12, 0, 0.045, -1.18, '#141414');
    for (const z of [-1.15, -1.2]) v.add(0.068, 0.02, 0.018, 0, 0.045, z, '#0c0c0c');
    v.add(0.05, 0.1, 0.12, 0, -0.095, -0.1, '#161616');
    // Başparmak delikli dipçik
    v.add(0.06, 0.14, 0.07, 0, -0.09, 0.17, body, -0.3);
    v.add(0.07, 0.05, 0.34, 0, 0.03, 0.4, body);
    v.add(0.07, 0.05, 0.3, 0, -0.09, 0.42, body);
    v.add(0.075, 0.19, 0.06, 0, -0.03, 0.57, body);
    v.add(0.078, 0.2, 0.025, 0, -0.03, 0.61, '#111');
    // Sürgü ve iki ayak (katlı)
    v.add(0.07, 0.018, 0.018, 0.06, 0.035, 0.14, '#bdbdbd');
    v.add(0.03, 0.03, 0.03, 0.1, 0.03, 0.14, '#161616');
    for (const x of [-0.035, 0.035]) v.add(0.014, 0.014, 0.26, x, -0.055, -0.62, '#161616');
    scopeParts(v, 0.135, 0.0);
  }));
}

export function deagleModel() {
  return wrap(voxelMesh((v) => {
    const steel = '#b0b7bd';
    v.add(0.08, 0.085, 0.38, 0, 0.065, -0.08, steel);
    v.add(0.05, 0.03, 0.36, 0, 0.118, -0.08, '#8d959b');
    for (let i = 0; i < 5; i++) v.add(0.083, 0.06, 0.01, 0, 0.065, 0.04 + i * 0.018, '#6b7278');
    v.add(0.034, 0.034, 0.012, 0, 0.07, -0.275, '#0c0c0c');
    v.add(0.014, 0.022, 0.016, 0, 0.142, -0.24, '#111');
    v.add(0.05, 0.022, 0.016, 0, 0.142, 0.09, '#111');
    v.add(0.066, 0.05, 0.24, 0, 0.0, -0.08, '#7d858c');
    v.add(0.066, 0.2, 0.09, 0, -0.1, 0.06, '#1f1f1f', -0.2);
    v.add(0.07, 0.12, 0.06, 0, -0.09, 0.06, '#5d4037', -0.2);
    v.add(0.05, 0.012, 0.08, 0, -0.06, -0.02, '#30343a');
  }));
}

export function ak47Model() {
  return wrap(voxelMesh((v) => {
    const wood = '#a4582a';
    const metal = '#1b1c1e';
    v.add(0.075, 0.1, 0.42, 0, 0.02, 0, '#2b2d30');
    v.add(0.06, 0.03, 0.36, 0, 0.085, 0, '#34373b');
    v.add(0.07, 0.07, 0.24, 0, 0.02, -0.33, wood);
    v.add(0.05, 0.035, 0.22, 0, 0.075, -0.33, wood);
    v.add(0.03, 0.03, 0.34, 0, 0.03, -0.6, metal);
    v.add(0.045, 0.045, 0.06, 0, 0.03, -0.78, metal);
    v.add(0.014, 0.075, 0.014, 0, 0.085, -0.7, metal);
    v.add(0.03, 0.03, 0.02, 0, 0.115, -0.14, metal);
    // Kavisli şarjör
    v.add(0.045, 0.1, 0.085, 0, -0.07, -0.1, '#3a3d42', 0.1);
    v.add(0.044, 0.1, 0.085, 0, -0.155, -0.125, '#3a3d42', 0.35);
    v.add(0.043, 0.08, 0.085, 0, -0.225, -0.17, '#3a3d42', 0.6);
    v.add(0.05, 0.15, 0.065, 0, -0.1, 0.14, wood, -0.25);
    v.add(0.055, 0.085, 0.28, 0, -0.005, 0.35, wood, -0.12);
    v.add(0.06, 0.13, 0.03, 0, -0.03, 0.49, '#161616');
    v.add(0.05, 0.015, 0.03, 0.045, 0.05, 0.05, '#9e9e9e');
  }));
}

export function m4Model() {
  return wrap(voxelMesh((v) => {
    const body = '#565f66';
    const dark = '#17191b';
    v.add(0.072, 0.11, 0.36, 0, 0.015, 0, body);
    v.add(0.05, 0.02, 0.62, 0, 0.082, -0.14, dark);
    v.add(0.07, 0.075, 0.28, 0, 0.025, -0.32, body);
    for (const z of [-0.42, -0.36, -0.3, -0.24]) v.add(0.074, 0.02, 0.03, 0, 0.025, z, dark);
    v.add(0.028, 0.028, 0.24, 0, 0.03, -0.57, dark);
    v.add(0.042, 0.042, 0.08, 0, 0.03, -0.71, dark);
    // Holografik nişangah
    v.add(0.055, 0.02, 0.09, 0, 0.1, -0.02, dark);
    v.add(0.055, 0.055, 0.014, 0, 0.135, -0.05, dark);
    v.add(0.042, 0.038, 0.006, 0, 0.137, -0.059, '#80deea');
    v.add(0.042, 0.2, 0.08, 0, -0.13, -0.1, '#2d3135', 0.15);
    v.add(0.045, 0.14, 0.06, 0, -0.095, 0.12, dark, -0.25);
    v.add(0.035, 0.06, 0.05, 0, -0.045, -0.34, dark);
    v.add(0.034, 0.034, 0.2, 0, 0.02, 0.28, dark);
    v.add(0.055, 0.12, 0.15, 0, -0.005, 0.38, body);
    v.add(0.058, 0.13, 0.02, 0, -0.005, 0.46, dark);
  }));
}

export function lmgModel() {
  return wrap(voxelMesh((v) => {
    const body = '#59633a';
    const dark = '#191a1c';
    v.add(0.1, 0.14, 0.5, 0, 0.02, 0.02, body);
    v.add(0.08, 0.03, 0.4, 0, 0.105, 0.02, dark);
    v.add(0.085, 0.09, 0.24, 0, 0.0, -0.34, dark);
    v.add(0.04, 0.04, 0.44, 0, 0.04, -0.66, dark);
    for (const z of [-0.5, -0.58, -0.66, -0.74]) v.add(0.052, 0.052, 0.02, 0, 0.04, z, '#3c3f43');
    v.add(0.06, 0.06, 0.07, 0, 0.04, -0.9, dark);
    // Mermi kutusu ve kutudan çıkan şerit
    v.add(0.13, 0.17, 0.17, -0.06, -0.13, -0.08, '#4b5320');
    v.add(0.134, 0.03, 0.174, -0.06, -0.07, -0.08, '#d4b106');
    for (let i = 0; i < 4; i++) v.add(0.05, 0.018, 0.07, -0.075, -0.03 + i * 0.022, -0.08, i % 2 ? '#c9a227' : '#e0b93a');
    v.add(0.02, 0.05, 0.02, 0, 0.14, -0.1, dark);
    v.add(0.02, 0.02, 0.2, 0, 0.17, -0.1, dark);
    v.add(0.05, 0.15, 0.065, 0, -0.11, 0.17, dark, -0.2);
    v.add(0.07, 0.12, 0.26, 0, -0.01, 0.38, body);
    v.add(0.075, 0.15, 0.03, 0, -0.02, 0.52, dark);
    for (const x of [-0.05, 0.05]) v.add(0.016, 0.016, 0.28, x, -0.02, -0.66, dark);
  }));
}

export function crossbowModel() {
  return wrap(voxelMesh((v) => {
    const wood = '#7b4a26';
    v.add(0.06, 0.07, 0.62, 0, 0, -0.06, wood);
    v.add(0.022, 0.012, 0.5, 0, 0.042, -0.14, '#2b2b2b');
    // Yay kolları geriye kıvrılır, kiriş ortadan gerili
    for (const s of [-1, 1]) {
      v.add(0.17, 0.035, 0.045, s * 0.1, 0.02, -0.38, '#37474f', 0, s * 0.25);
      v.add(0.16, 0.028, 0.035, s * 0.245, 0.02, -0.315, '#455a64', 0, s * 0.6);
      v.add(0.36, 0.008, 0.008, s * 0.15, 0.045, -0.155, '#eceff1', 0, -s * 0.62);
    }
    // Ok
    v.add(0.014, 0.014, 0.44, 0, 0.056, -0.27, '#d7ccc8');
    v.add(0.03, 0.02, 0.05, 0, 0.056, -0.5, '#b0bec5');
    v.add(0.04, 0.02, 0.06, 0, 0.056, -0.06, '#e53935');
    v.add(0.05, 0.13, 0.06, 0, -0.09, 0.12, wood, -0.25);
    v.add(0.05, 0.1, 0.2, 0, -0.02, 0.33, wood, -0.1);
    v.add(0.055, 0.13, 0.03, 0, -0.03, 0.44, '#1a1a1a');
    scopeParts(v, 0.12, 0.05);
  }));
}

export function launcherModel() {
  return wrap(voxelMesh((v) => {
    const body = '#4e5a35';
    const dark = '#1d1e20';
    v.add(0.085, 0.09, 0.26, 0, 0.0, 0.08, body);
    // Altılı top
    v.add(0.19, 0.12, 0.2, 0, 0.0, -0.13, dark);
    v.add(0.12, 0.19, 0.2, 0, 0.0, -0.13, dark);
    for (let i = 0; i < 6; i++) v.add(0.045, 0.045, 0.012, Math.cos(i * 1.047) * 0.058, Math.sin(i * 1.047) * 0.058, -0.022, '#c0ca33');
    v.add(0.1, 0.1, 0.34, 0, 0.04, -0.4, '#2f3338');
    v.add(0.114, 0.114, 0.03, 0, 0.04, -0.56, dark);
    v.add(0.07, 0.07, 0.006, 0, 0.04, -0.577, '#050505');
    v.add(0.05, 0.14, 0.06, 0, -0.1, 0.12, dark, -0.25);
    v.add(0.045, 0.12, 0.05, 0, -0.07, -0.36, dark);
    v.add(0.05, 0.04, 0.24, 0, 0.02, 0.3, dark);
    v.add(0.06, 0.14, 0.04, 0, -0.01, 0.43, dark);
    v.add(0.02, 0.08, 0.03, 0, 0.13, -0.26, dark);
  }));
}

const SILENCER_LEN = 0.2;

// Namluya takılan susturucu: arkası model kökünde, ucu -Z'de
export function silencerModel(scale = 1) {
  const g = wrap(voxelMesh((v) => {
    v.add(0.062, 0.062, SILENCER_LEN, 0, 0, -SILENCER_LEN / 2, '#24262a');
    for (const z of [-0.03, -0.07, -0.16]) v.add(0.066, 0.066, 0.01, 0, 0, z, '#3c4046');
    v.add(0.03, 0.03, 0.006, 0, 0, -SILENCER_LEN - 0.002, '#050505');
  }));
  g.scale.set(scale, scale, 1);
  return g;
}

// Silah modelinin namlu ucu: en öndeki (-Z) köşelerin ortası
export function muzzleOf(model) {
  const pos = model.children[0].geometry.attributes.position;
  let min = Infinity;
  for (let i = 0; i < pos.count; i++) min = Math.min(min, pos.getZ(i));
  const lo = new THREE.Vector2(Infinity, Infinity);
  const hi = new THREE.Vector2(-Infinity, -Infinity);
  const p = new THREE.Vector2();
  for (let i = 0; i < pos.count; i++) {
    if (pos.getZ(i) > min + 0.01) continue;
    p.set(pos.getX(i), pos.getY(i));
    lo.min(p);
    hi.max(p);
  }
  return new THREE.Vector3((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, min);
}

export const WEAPON_MODELS = {
  knife: knifeModel,
  axe: axeModel,
  sniper: sniperModel,
  awm: awmModel,
  laser: laserModel,
  crowbar: crowbarModel,
  pistol: pistolModel,
  shotgun: shotgunModel,
  smg: smgModel,
  rocket: rocketModel,
  grenade: grenadeModel,
  head: zombieHeadModel,
  tnt: tntModel,
  c4: c4Model,
  deagle: deagleModel,
  ak47: ak47Model,
  m4: m4Model,
  lmg: lmgModel,
  crossbow: crossbowModel,
  launcher: launcherModel,
};

export function outlineGlow(group, color = '#fff59d') {
  // Gece bulunabilsin diye eşyanın altına zayıf parlayan bir halka
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.35, 0.5, 20),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.name = 'ring';
  group.add(ring);
  return ring;
}

export { mat };
