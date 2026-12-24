import * as THREE from 'three';
import { boxFromBase } from '../core/Collision.js';
import { box, mat, glowMat, part } from './materials.js';
import { voxelMesh } from './voxels.js';
import { flat, signTexture } from './regions.js';
import { addBed, place } from './houses.js';

// Gezilebilen yeni yapılar. Şimdilik görevleri yok: içlerinde işe yarar eşya var,
// ileride görevler bu konumları kullanabilsin diye PLACES dışa açık (rastgele haritada taşınır).
// Hepsinin kapısı güneye (+z) bakar. doorX/doorZ: kapının önündeki nokta.
export const PLACES = [
  { id: 'hospital', name: 'Hastane', tip: 'ilk yardım çantaları', x: -38, z: -118, doorX: -38, doorZ: -110 },
  { id: 'police', name: 'Karakol', tip: 'silah ve mermi', x: 44, z: -115, doorX: 44, doorZ: -108 },
  { id: 'market', name: 'Market', tip: 'karışık malzeme', x: -162, z: 97, doorX: -162, doorZ: 105 },
  { id: 'garage', name: 'Tamirhane', tip: 'araba parçaları', x: 135, z: 36, doorX: 135, doorZ: 43 },
  { id: 'radio', name: 'Telsiz Kulesi', tip: 'askeri sandık', x: 150, z: -26, doorX: 146, doorZ: -19 },
  { id: 'fire', name: 'İtfaiye', tip: 'balta ve ekipman', x: 45, z: 155, doorX: 45, doorZ: 162 },
];

const at = (id) => PLACES.find((p) => p.id === id);

// Tek parça eşya: birleşik model ve bir çarpışma kutusu
function prop(world, x, z, w, h, d, build, y = 0) {
  const m = voxelMesh(build);
  m.position.set(x, y, z);
  world.root.add(m);
  if (w) world.collision.add(boxFromBase(x, y, z, w, h, d, { kind: 'static', mesh: m, whole: true }));
  return m;
}

function sign(world, text, x, y, z, bg, fg = '#ffffff', w = 5) {
  const tex = signTexture(text, bg, fg);
  const side = mat(bg);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.2, 0.15), [side, side, side, side,
    new THREE.MeshLambertMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.4 }), side]);
  m.position.set(x, y, z);
  world.root.add(m);
}

// Tavanda parlayan lamba panelleri
function lamps(world, x, z, y, xs) {
  for (const dx of xs) {
    const l = box(1.6, 0.06, 0.4, glowMat('#fffde7', 0.9));
    l.castShadow = false;
    l.position.set(x + dx, y - 0.05, z);
    world.root.add(l);
  }
}

// Ön cephe camları (kapının iki yanında, çerçeveli)
function frontWindows(world, x, z, xs, w = 2.6) {
  for (const dx of xs) {
    const frame = box(w + 0.2, 1.4, 0.06, mat('#37474f'));
    frame.position.set(x + dx, 1.6, z + 0.2);
    const glass = box(w, 1.2, 0.08, glowMat('#80deea', 0.25));
    glass.position.set(x + dx, 1.6, z + 0.21);
    world.root.add(frame, glass);
  }
}

// Gövdesi, camları, tekerleri ve tepe lambası olan park hâlinde görev aracı
function serviceVan(world, x, z, len, body, stripe, details = null) {
  prop(world, x, z, 2.3, 2.6, len, (v) => {
    v.add(2.2, 1.5, len, 0, 1.45, 0, body);
    v.add(2.0, 0.6, len * 0.92, 0, 2.45, 0, body);
    v.add(2.24, 0.28, len * 0.98, 0, 1.35, 0, stripe);
    v.add(2.04, 0.55, 0.06, 0, 2.05, -len / 2 - 0.01, '#263238');
    for (const s of [-1, 1]) v.add(0.05, 0.5, 0.9, s * 1.1, 2.0, -len / 2 + 0.8, '#263238');
    v.add(2.26, 0.3, 0.2, 0, 0.75, -len / 2 - 0.05, '#424242');
    for (const s of [-1, 1]) for (const e of [-1, 1]) {
      v.add(0.32, 0.85, 0.85, s * 1.0, 0.43, e * (len / 2 - 0.95), '#1b1b1b');
      v.add(0.34, 0.36, 0.36, s * 1.0, 0.43, e * (len / 2 - 0.95), '#b0bec5');
      v.add(0.35, 0.2, 0.06, s * 0.75, 1.1, -len / 2 - 0.02, '#fff8e1');
    }
    if (details) details(v);
  });
  for (const [dx, c] of [[-0.45, '#d50000'], [0.45, '#2962ff']]) {
    const l = box(0.7, 0.2, 0.35, glowMat(c, 0.9));
    l.position.set(x + dx, 2.85, z - len / 2 + 1);
    world.root.add(l);
  }
}

// Kırmızı artı
function cross(v, x, y, z, s) {
  v.add(s, s * 0.32, 0.1, x, y, z, '#d50000');
  v.add(s * 0.32, s, 0.1, x, y, z, '#d50000');
}

function buildHospital(world) {
  const { x, z } = at('hospital');
  flat(world, x, z + 9, 24, 7, '#4a4f55', 0.02);
  world.house(x, z, 20, 12, 4.2, 's', '#eceff1', '#00897b', 3);
  sign(world, 'HASTANE', x, 3.3, z + 6.3, '#00796b');
  prop(world, x, z + 6.4, 0, 0, 0, (v) => cross(v, 0, 5.7, 0, 1.8));
  lamps(world, x, z, 4.2, [-6, 0, 6]);
  frontWindows(world, x, z + 6, [-7.6, -4, 4, 7.6]);
  // Danışma
  prop(world, x, z + 1.6, 3.4, 1.1, 0.7, (v) => {
    v.add(3.4, 1.05, 0.7, 0, 0.52, 0, '#b2dfdb');
    v.add(3.5, 0.08, 0.8, 0, 1.08, 0, '#00796b');
    v.add(0.6, 0.45, 0.08, 0.8, 1.38, 0, '#212121');
    cross(v, -0.6, 0.6, 0.36, 0.5);
  });
  // Hasta yatakları (uyunabilir) ve aralarındaki perdeler
  for (const dx of [-8.4, -4.8, 4.8, 8.4]) addBed(world, x, z, 's', dx, -4.4, 0);
  for (const dx of [-6.6, 6.6]) {
    prop(world, x + dx, z - 4.5, 0.1, 2.2, 2.6, (v) => {
      v.add(0.05, 1.8, 2.6, 0, 1.2, 0, '#80cbc4');
      v.add(0.07, 0.07, 2.7, 0, 2.15, 0, '#b0bec5');
    });
  }
  // İlaç dolabı
  prop(world, x, z - 5.4, 2.4, 2.1, 0.5, (v) => {
    v.add(2.4, 2.1, 0.5, 0, 1.05, 0, '#cfd8dc');
    const jar = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa'];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) v.add(0.16, 0.26, 0.1, -0.95 + i * 0.27, 0.5 + r * 0.6, 0.27, jar[(i + r) % 5]);
  });
  world.addCrate(x - 8.6, z + 4.4, 'medkit');
  world.addCrate(x + 8.6, z + 4.4, 'medkit');
  world.addCrate(x + 2.6, z - 4.8, 'medkit');
  serviceVan(world, x + 7.5, z + 9.8, 5.4, '#fafafa', '#e53935', (v) => {
    for (const s of [-1, 1]) {
      v.add(0.06, 0.24, 0.8, s * 1.12, 1.85, 0.8, '#d50000');
      v.add(0.06, 0.8, 0.24, s * 1.12, 1.85, 0.8, '#d50000');
    }
  });
}

function buildPolice(world) {
  const { x, z } = at('police');
  flat(world, x, z + 8, 20, 6, '#4a4f55', 0.02);
  world.house(x, z, 17, 11, 4, 's', '#90a4ae', '#1a237e', 2.6);
  sign(world, 'KARAKOL', x, 3.2, z + 5.8, '#0d47a1');
  lamps(world, x, z, 4, [-5, 0, 5]);
  frontWindows(world, x, z + 5.5, [-6, -3.2, 3.2, 6], 2);
  // İki nezarethane: parmaklıklı ön, aralık kapı
  for (const cx of [x - 6.6, x - 2.4]) {
    const bars = (bx, w) => prop(world, bx, z - 1.4, w, 2.6, 0.12, (v) => {
      const n = Math.round(w / 0.26);
      for (let i = 0; i < n; i++) v.add(0.06, 2.6, 0.06, -w / 2 + 0.13 + (i * w) / n, 1.3, 0, '#37474f');
      for (const y of [0.15, 1.3, 2.5]) v.add(w, 0.08, 0.08, 0, y, 0, '#263238');
    });
    bars(cx - 1.25, 1.5);
    bars(cx + 1.45, 1.1);
    place(world, cx, z - 4, 's', 'chair', -0.8, -0.6);
  }
  for (const wx of [x - 4.5, x - 0.3]) world.block(wx, 0, z - 3.4, 0.15, 2.7, 4, '#78909c');
  // Masalar, silah dolabı
  place(world, x, z, 's', 'table', 3.2, 0.8);
  place(world, x, z, 's', 'chair', 3.2, 0.0);
  place(world, x, z, 's', 'table', 6.4, 0.8);
  place(world, x, z, 's', 'chair', 6.4, 0.0);
  prop(world, x + 4.6, z - 5, 3.4, 2.2, 0.5, (v) => {
    v.add(3.4, 2.2, 0.5, 0, 1.1, 0, '#455a64');
    for (let i = 0; i < 6; i++) {
      v.add(0.08, 1.2, 0.08, -1.3 + i * 0.52, 1.2, 0.28, '#212121');
      v.add(0.12, 0.4, 0.1, -1.3 + i * 0.52, 0.6, 0.28, '#6d4c41');
    }
  });
  world.addCrate(x + 1.4, z - 4.4, 'weapon:shotgun', true);
  world.addCrate(x + 7.4, z - 4.4, 'weapon:m4', true);
  world.addCrate(x - 7.2, z + 4.0, 'ammo');
  world.addCrate(x + 7.2, z + 4.0, 'armor');
  // Polis arabası
  const car = world.carModel('#0d47a1');
  part(car, 1.94, 0.3, 1.5, 0, 0.95, 0, '#fafafa');
  part(car, 0.5, 0.16, 0.3, -0.35, 1.98, 0, glowMat('#d50000', 0.9));
  part(car, 0.5, 0.16, 0.3, 0.35, 1.98, 0, glowMat('#2962ff', 0.9));
  car.position.set(x + 6.5, 0, z + 8.6);
  world.root.add(car);
  world.collision.add(boxFromBase(x + 6.5, 0, z + 8.6, 2, 1.8, 4.4, { kind: 'static', mesh: car, whole: true }));
}

function buildMarket(world) {
  const { x, z } = at('market');
  flat(world, x, z + 9, 24, 7, '#4a4f55', 0.02);
  world.house(x, z, 20, 12, 4, 's', '#fff3e0', '#ef6c00', 3.4);
  sign(world, 'MARKET', x, 3.25, z + 6.3, '#e65100');
  lamps(world, x, z, 4, [-6, 0, 6]);
  frontWindows(world, x, z + 6, [-7.6, -4, 4, 7.6], 3);
  // Renkli tente
  prop(world, x, z + 7, 0, 0, 0, (v) => {
    for (let i = 0; i < 16; i++) v.add(1.25, 0.08, 1.4, -9.4 + i * 1.253, 2.62, 0, i % 2 ? '#fafafa' : '#ef6c00', 0.2);
  });
  // Raflar
  const goods = ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#fb8c00', '#00acc1'];
  [-7, -3.6, 3.6, 7].forEach((dx, k) => prop(world, x + dx, z - 2, 0.9, 1.9, 5.4, (v) => {
    v.add(0.1, 1.9, 5.4, 0, 0.95, 0, '#b0bec5');
    for (let r = 0; r < 3; r++) {
      v.add(0.9, 0.06, 5.4, 0, 0.25 + r * 0.6, 0, '#cfd8dc');
      for (let i = 0; i < 11; i++) for (const s of [-1, 1]) {
        if ((i * 7 + r * 3 + k + s) % 5 === 0) continue; // boşalmış yerler
        v.add(0.26, 0.24 + ((i + r) % 3) * 0.06, 0.32, s * 0.25, 0.44 + r * 0.6, -2.4 + i * 0.48, goods[(i + r * 2 + k) % 7]);
      }
    }
  }));
  // Kasa ve buzdolapları
  prop(world, x + 5.5, z + 3.4, 2.8, 1.1, 0.8, (v) => {
    v.add(2.8, 1.0, 0.8, 0, 0.5, 0, '#8d6e63');
    v.add(1.7, 0.05, 0.6, -0.4, 1.02, 0, '#212121');
    v.add(0.45, 0.35, 0.4, 0.95, 1.2, 0, '#37474f');
    v.add(0.3, 0.14, 0.02, 0.95, 1.25, 0.21, '#69f0ae');
  });
  for (const dx of [-1, 0, 1]) place(world, x, z, 's', 'fridge', dx, -5.4);
  // Alışveriş arabaları
  for (const [dx, dz] of [[-7.5, 8.6], [-6.4, 8.9]]) {
    prop(world, x + dx, z + dz, 0.7, 1, 1.0, (v) => {
      v.add(0.62, 0.4, 0.85, 0, 0.72, 0, '#90a4ae');
      v.add(0.54, 0.36, 0.77, 0, 0.77, 0, '#37474f');
      v.add(0.66, 0.05, 0.06, 0, 1.0, 0.5, '#ef6c00');
      for (const a of [-0.26, 0.26]) for (const b of [-0.36, 0.36]) v.add(0.06, 0.5, 0.06, a, 0.27, b, '#546e7a');
    });
  }
  world.addCrate(x - 8.8, z + 4.4);
  world.addCrate(x - 5.2, z + 4.2);
  world.addCrate(x + 8.8, z + 4.6, 'medkit');
  world.addCrate(x, z + 0.2, 'grenade');
}

function buildGarage(world) {
  const { x, z } = at('garage');
  flat(world, x, z + 8, 22, 6, '#4a4f55', 0.02);
  world.house(x, z, 18, 11, 4.4, 's', '#b0bec5', '#ff8f00', 5);
  sign(world, 'TAMİRHANE', x, 3.6, z + 5.8, '#263238', '#ffca28', 5.6);
  lamps(world, x, z, 4.4, [-5, 0, 5]);
  frontWindows(world, x, z + 5.5, [-6, 6], 3.4);
  // Kaldıraçta araba (altından geçilir)
  for (const s of [-1, 1]) world.block(x - 5 + s * 1.5, 0, z - 1.4, 0.3, 2.1, 0.4, '#fbc02d');
  const car = world.carModel('#2e7d32', true);
  car.position.set(x - 5, 1.9, z - 1.4);
  world.root.add(car);
  world.collision.add(boxFromBase(x - 5, 2.1, z - 1.4, 2, 1.7, 4.2, { kind: 'static', mesh: car, whole: true }));
  // Tezgâh ve takım panosu
  prop(world, x + 5, z - 4.9, 5, 1, 0.8, (v) => {
    v.add(5, 0.1, 0.8, 0, 0.95, 0, '#8d6e63');
    for (const a of [-2.3, 0, 2.3]) v.add(0.2, 0.9, 0.7, a, 0.45, 0, '#5d4037');
    v.add(5, 1.2, 0.06, 0, 2, -0.35, '#37474f');
    const tool = ['#e53935', '#b0bec5', '#fdd835', '#b0bec5', '#1e88e5', '#b0bec5'];
    for (let i = 0; i < 9; i++) {
      v.add(0.08, 0.6 - (i % 3) * 0.12, 0.05, -2.1 + i * 0.52, 2, -0.3, tool[i % 6]);
      v.add(0.2, 0.12, 0.06, -2.1 + i * 0.52, 2.28 - (i % 3) * 0.06, -0.3, '#cfd8dc');
    }
    v.add(0.5, 0.3, 0.3, 1.4, 1.15, 0, '#d32f2f');
  });
  // Lastik yığınları
  for (const [dx, dz, n] of [[8, 0, 4], [8, 1.3, 3], [-8, 4.4, 4]]) {
    prop(world, x + dx, z + dz, 0.95, n * 0.27, 0.95, (v) => {
      for (let i = 0; i < n; i++) {
        v.add(0.95, 0.24, 0.6, 0, 0.13 + i * 0.27, 0, '#1b1b1b');
        v.add(0.6, 0.24, 0.95, 0, 0.13 + i * 0.27, 0, '#1b1b1b');
        v.add(0.4, 0.25, 0.4, 0, 0.13 + i * 0.27, 0, '#616161');
      }
    });
  }
  for (const [dx, dz] of [[2, -2.8], [7.6, -3.4], [5, 3.8], [-8, 2.4]]) world.addCrate(x + dx, z + dz, 'part');
}

function buildRadioTower(world) {
  const { x, z } = at('radio');
  flat(world, x, z, 20, 18, '#6d7466', 0.02);
  // Kafes kule
  const H = 26;
  prop(world, x + 4, z - 2, 3, H, 3, (v) => {
    const half = (y) => 1.4 - (y / H) * 1.05;
    for (let i = 0; i < 13; i++) {
      const y = i * 2;
      const r = half(y + 1);
      const c = i % 4 < 2 ? '#d32f2f' : '#eceff1';
      for (const s of [-1, 1]) {
        for (const e of [-1, 1]) v.add(0.16, 2.02, 0.16, s * r, y + 1, e * r, c);
        v.add(r * 2, 0.1, 0.1, 0, y + 2, s * r, c);
        v.add(0.1, 0.1, r * 2, s * r, y + 2, 0, c);
        v.add(0.07, Math.hypot(2, r * 2), 0.07, 0, y + 1, s * r, c, 0, 0, (i % 2 ? 1 : -1) * Math.atan2(r * 2, 2));
        v.add(0.07, Math.hypot(2, r * 2), 0.07, s * r, y + 1, 0, c, (i % 2 ? 1 : -1) * Math.atan2(r * 2, 2));
      }
    }
    v.add(0.12, 3.5, 0.12, 0, H + 1.7, 0, '#eceff1');
    for (const [y, a] of [[19, 0], [22, 2.1]]) v.add(1.5, 1.5, 0.3, Math.sin(a) * 0.9, y, Math.cos(a) * 0.9, '#cfd8dc', 0, a);
    v.add(3.4, 0.3, 3.4, 0, 0.15, 0, '#9e9e9e');
  });
  const light = box(0.5, 0.5, 0.5, glowMat('#ff1744', 3));
  light.position.set(x + 4, H + 3.6, z - 2);
  world.root.add(light);
  // Telsiz kulübesi
  world.house(x - 4, z, 7, 6, 3.2, 's', '#8d9e8a', '#3e4a3a', 2);
  sign(world, 'TELSİZ', x - 4, 2.85, z + 3.3, '#33691e', '#ffffff', 2.8);
  lamps(world, x - 4, z, 3.2, [0]);
  prop(world, x - 4, z - 2.3, 4, 1.7, 0.8, (v) => {
    v.add(4, 0.9, 0.8, 0, 0.45, 0, '#455a64');
    v.add(4, 0.8, 0.4, 0, 1.3, -0.2, '#37474f');
    for (let i = 0; i < 4; i++) v.add(0.6, 0.4, 0.03, -1.4 + i * 0.95, 1.4, 0.02, i % 2 ? '#69f0ae' : '#4dd0e1');
    for (let i = 0; i < 14; i++) v.add(0.1, 0.06, 0.1, -1.7 + i * 0.26, 0.93, 0.15, ['#e53935', '#fdd835', '#43a047'][i % 3]);
  });
  place(world, x - 4, z, 's', 'chair', 0, -1.2, Math.PI);
  world.addCrate(x - 6.4, z + 0.6, null, true);
  world.addCrate(x + 7.6, z + 3, null, true);
  // Jeneratör
  prop(world, x - 9, z - 3, 1.2, 1.3, 2, (v) => {
    v.add(1.2, 1.1, 2, 0, 0.6, 0, '#f9a825');
    for (let i = 0; i < 5; i++) v.add(1.22, 0.06, 1.2, 0, 0.35 + i * 0.13, 0.2, '#424242');
    v.add(0.12, 0.6, 0.12, 0.3, 1.4, -0.7, '#616161');
  });
}

function buildFireStation(world) {
  const { x, z } = at('fire');
  flat(world, x, z + 8.5, 22, 7, '#4a4f55', 0.02);
  world.house(x, z, 18, 11, 4.6, 's', '#c62828', '#eeeeee', 5);
  sign(world, 'İTFAİYE', x, 3.7, z + 5.8, '#ffffff', '#b71c1c');
  lamps(world, x, z, 4.6, [-5, 0, 5]);
  frontWindows(world, x, z + 5.5, [-6, 6], 3.4);
  // Soyunma dolapları, kask ve ceketler
  prop(world, x - 5, z - 5, 6, 2.1, 0.6, (v) => {
    for (let i = 0; i < 6; i++) {
      v.add(0.94, 2.1, 0.6, -2.5 + i, 1.05, 0, i % 2 ? '#ef5350' : '#e53935');
      v.add(0.6, 0.9, 0.1, -2.5 + i, 1.0, 0.33, '#37474f');
      v.add(0.62, 0.1, 0.11, -2.5 + i, 0.85, 0.335, '#eeff41');
      v.add(0.4, 0.22, 0.3, -2.5 + i, 1.7, 0.36, '#fdd835');
    }
  });
  // İtfaiyeci direği
  world.block(x + 6, 0, z - 3, 0.16, 4.6, 0.16, '#ffd54f');
  place(world, x, z, 's', 'sofa', 6.5, 1.5, -Math.PI / 2);
  // Yangın muslukları
  for (const dx of [-10, 10]) {
    prop(world, x + dx, z + 7, 0.5, 0.95, 0.5, (v) => {
      v.add(0.34, 0.7, 0.34, 0, 0.4, 0, '#e53935');
      v.add(0.42, 0.12, 0.42, 0, 0.78, 0, '#fdd835');
      v.add(0.56, 0.16, 0.16, 0, 0.5, 0, '#fdd835');
    });
  }
  world.addCrate(x - 1, z - 4.4, 'weapon:axe');
  world.addCrate(x + 3, z - 4.4, 'gear:military');
  world.addCrate(x - 7.8, z + 3.8, 'flashlight');
  serviceVan(world, x - 6.5, z + 9.6, 6.6, '#d32f2f', '#fafafa', (v) => {
    // Merdiven
    for (const s of [-1, 1]) v.add(0.1, 0.12, 5.4, s * 0.4, 3.0, 0.4, '#cfd8dc');
    for (let i = 0; i < 11; i++) v.add(0.8, 0.08, 0.08, 0, 3.0, -2.1 + i * 0.5, '#cfd8dc');
  });
}

export function buildPlaces(world) {
  buildHospital(world);
  buildPolice(world);
  buildMarket(world);
  buildGarage(world);
  buildRadioTower(world);
  buildFireStation(world);
  world.places = PLACES;
  world.seenPlaces = new Set();
}
