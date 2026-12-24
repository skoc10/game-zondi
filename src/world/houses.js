import * as THREE from 'three';
import { boxFromBase } from '../core/Collision.js';
import { voxelMesh } from './voxels.js';
import { glowMat, box } from './materials.js';

// Eşyalı evler: koltuk, masa, TV, kitaplık, mutfak, gardırop ve uyunabilen yatak.
// Mobilyalar evin yerel düzleminde tanımlanır (kapı yerel +z tarafında) ve kapı yönüne döndürülür.
const ROT = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 };

// Yerel (lx, lz) → dünya
function toWorld(x, z, door, lx, lz) {
  const a = ROT[door];
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [x + lx * c + lz * s, z - lx * s + lz * c];
}

// Mobilya modelleri (taban merkezli, ön yüzü yerel +z)
const FURNITURE = {
  sofa: { w: 2.4, d: 0.95, h: 0.9, build: (v) => {
    v.add(2.4, 0.42, 0.95, 0, 0.21, 0, '#8e3b46');
    v.add(2.4, 0.5, 0.25, 0, 0.67, -0.35, '#7a2f3a');
    v.add(0.25, 0.3, 0.95, -1.08, 0.57, 0, '#7a2f3a');
    v.add(0.25, 0.3, 0.95, 1.08, 0.57, 0, '#7a2f3a');
    v.add(0.95, 0.1, 0.6, -0.5, 0.47, 0.08, '#a24a56');
    v.add(0.95, 0.1, 0.6, 0.5, 0.47, 0.08, '#a24a56');
  } },
  armchair: { w: 1.0, d: 0.95, h: 0.9, build: (v) => {
    v.add(1.0, 0.42, 0.95, 0, 0.21, 0, '#4e6a8a');
    v.add(1.0, 0.5, 0.25, 0, 0.67, -0.35, '#40597a');
    v.add(0.2, 0.3, 0.95, -0.4, 0.57, 0, '#40597a');
    v.add(0.2, 0.3, 0.95, 0.4, 0.57, 0, '#40597a');
  } },
  coffee: { w: 1.2, d: 0.6, h: 0.45, build: (v) => {
    v.add(1.2, 0.08, 0.6, 0, 0.41, 0, '#8d6e63');
    for (const [x, z] of [[-0.52, -0.24], [0.52, -0.24], [-0.52, 0.24], [0.52, 0.24]]) v.add(0.07, 0.4, 0.07, x, 0.2, z, '#6d4c41');
    v.add(0.25, 0.12, 0.18, 0.2, 0.51, 0, '#eceff1');
  } },
  tv: { w: 1.6, d: 0.5, h: 1.3, build: (v) => {
    v.add(1.6, 0.5, 0.5, 0, 0.25, 0, '#5d4037');
    v.add(1.3, 0.75, 0.08, 0, 0.95, -0.05, '#111');
    v.add(1.2, 0.66, 0.02, 0, 0.95, 0.0, '#263544');
  } },
  shelf: { w: 1.4, d: 0.4, h: 2.0, build: (v) => {
    v.add(1.4, 2.0, 0.4, 0, 1.0, 0, '#6d4c41');
    const books = ['#c62828', '#1565c0', '#2e7d32', '#f9a825', '#6a1b9a', '#00838f'];
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) v.add(0.16, 0.34, 0.3, -0.5 + i * 0.2, 0.3 + r * 0.46, 0.06, books[(i + r) % 6]);
  } },
  bed: { w: 1.8, d: 2.2, h: 0.95, build: (v) => {
    v.add(1.8, 0.35, 2.2, 0, 0.2, 0, '#6d4c41');
    v.add(1.7, 0.18, 2.05, 0, 0.45, 0.05, '#eceff1');
    v.add(1.72, 0.12, 1.4, 0, 0.58, 0.38, '#3f51b5');
    v.add(0.6, 0.14, 0.4, -0.42, 0.6, -0.78, '#fafafa');
    v.add(0.6, 0.14, 0.4, 0.42, 0.6, -0.78, '#fafafa');
    v.add(1.8, 0.95, 0.12, 0, 0.47, -1.06, '#5d4037');
  } },
  nightstand: { w: 0.5, d: 0.45, h: 1.0, build: (v) => {
    v.add(0.5, 0.55, 0.45, 0, 0.27, 0, '#8d6e63');
    v.add(0.12, 0.3, 0.12, 0, 0.7, 0, '#9e9e9e');
    v.add(0.3, 0.22, 0.3, 0, 0.95, 0, '#ffe082');
  } },
  wardrobe: { w: 1.6, d: 0.6, h: 2.2, build: (v) => {
    v.add(1.6, 2.2, 0.6, 0, 1.1, 0, '#795548');
    v.add(0.02, 2.0, 0.62, 0, 1.1, 0, '#4e342e');
    v.add(0.05, 0.25, 0.05, -0.1, 1.15, 0.32, '#ffd54f');
    v.add(0.05, 0.25, 0.05, 0.1, 1.15, 0.32, '#ffd54f');
  } },
  counter: { w: 2.4, d: 0.65, h: 1.0, build: (v) => {
    v.add(2.4, 0.9, 0.65, 0, 0.45, 0, '#eceff1');
    v.add(2.45, 0.08, 0.7, 0, 0.94, 0, '#616161');
    v.add(0.5, 0.05, 0.4, 0.6, 0.99, 0, '#9e9e9e');
    for (const x of [-0.8, -0.2, 0.4]) v.add(0.05, 0.05, 0.02, x, 0.75, 0.33, '#424242');
  } },
  fridge: { w: 0.8, d: 0.75, h: 1.9, build: (v) => {
    v.add(0.8, 1.9, 0.75, 0, 0.95, 0, '#e0e0e0');
    v.add(0.82, 0.03, 0.77, 0, 1.3, 0, '#9e9e9e');
    v.add(0.05, 0.4, 0.05, 0.3, 1.55, 0.4, '#757575');
  } },
  table: { w: 1.4, d: 0.9, h: 0.8, build: (v) => {
    v.add(1.4, 0.08, 0.9, 0, 0.76, 0, '#a1887f');
    for (const [x, z] of [[-0.62, -0.37], [0.62, -0.37], [-0.62, 0.37], [0.62, 0.37]]) v.add(0.07, 0.72, 0.07, x, 0.36, z, '#795548');
  } },
  chair: { w: 0.45, d: 0.45, h: 1.0, build: (v) => {
    v.add(0.45, 0.06, 0.45, 0, 0.47, 0, '#8d6e63');
    for (const [x, z] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) v.add(0.05, 0.47, 0.05, x, 0.23, z, '#6d4c41');
    v.add(0.45, 0.5, 0.05, 0, 0.75, -0.2, '#8d6e63');
  } },
  rug: { w: 3, d: 2, h: 0.02, flat: true, build: (v) => {
    v.add(3, 0.02, 2, 0, 0.035, 0, '#7e57c2');
    v.add(2.6, 0.02, 1.6, 0, 0.04, 0, '#9575cd');
  } },
};

// Mobilya koy: yerel konum ve yerel dönüş (0, ±π/2, π)
export function place(world, x, z, door, kind, lx, lz, lrot = 0) {
  const f = FURNITURE[kind];
  const [wx, wz] = toWorld(x, z, door, lx, lz);
  const yaw = ROT[door] + lrot;
  const g = new THREE.Group();
  g.add(voxelMesh(f.build));
  g.position.set(wx, 0, wz);
  g.rotation.y = yaw;
  world.root.add(g);
  if (kind === 'nightstand') {
    // Gece lambası: ışık değil, parlayan abajur (performans için)
    const shade = box(0.32, 0.24, 0.32, glowMat('#ffe082', 0.9));
    shade.position.set(wx, 0.95, wz);
    shade.castShadow = false;
    world.root.add(shade);
  }
  if (f.flat) return null;
  const quarter = Math.abs(Math.sin(yaw)) > 0.7;
  const w = quarter ? f.d : f.w;
  const d = quarter ? f.w : f.d;
  world.collision.add(boxFromBase(wx, 0, wz, w, f.h, d, { kind: 'static', mesh: g, whole: true, hard: kind === 'bed' }));
  return { x: wx, z: wz };
}

export function addBed(world, x, z, door, lx, lz, lrot) {
  const p = place(world, x, z, door, 'bed', lx, lz, lrot);
  world.beds.push({ x: p.x, z: p.z });
}

// Büyük iki odalı ev (w×d, kapı tarafı). Yerel: kapı +z'de, salon solda, yatak odası sağda.
export function bigHouse(world, x, z, door, wallColor, roofColor) {
  const along = door === 's' || door === 'n';
  const W = 16;
  const D = 12;
  const w = along ? W : D;
  const d = along ? D : W;
  world.house(x, z, w, d, 3.6, door, wallColor, roofColor, 2.4);
  // Ara duvar (yerel x=2, kapı boşluğu yerel z=3 civarı)
  const t = 0.25;
  const seg = (lz0, lz1) => {
    const len = Math.abs(lz1 - lz0);
    const [cx, cz] = toWorld(x, z, door, 2, (lz0 + lz1) / 2);
    const wx = along ? t : len;
    const wz = along ? len : t;
    world.block(cx, 0, cz, wx, 3.6, wz, wallColor);
  };
  seg(-D / 2, 1.6);
  seg(4.0, D / 2);
  // Salon ve mutfak (yerel x < 2)
  place(world, x, z, door, 'rug', -3, -0.5);
  place(world, x, z, door, 'sofa', -3, 1.2, Math.PI);
  place(world, x, z, door, 'armchair', -5.8, -0.6, Math.PI / 2);
  place(world, x, z, door, 'coffee', -3, -0.4);
  place(world, x, z, door, 'tv', -3, -2.6);
  place(world, x, z, door, 'shelf', -7.6, 3.2, Math.PI / 2);
  place(world, x, z, door, 'counter', -4.8, -5.4);
  place(world, x, z, door, 'fridge', -7.3, -5.3);
  place(world, x, z, door, 'table', -2.2, -4.0);
  place(world, x, z, door, 'chair', -2.2, -3.2, Math.PI);
  place(world, x, z, door, 'chair', -2.2, -4.8);
  // Yatak odası (yerel x > 2)
  addBed(world, x, z, door, 5.6, -3.8, 0);
  place(world, x, z, door, 'nightstand', 7.2, -4.7);
  place(world, x, z, door, 'nightstand', 4.0, -4.7);
  place(world, x, z, door, 'wardrobe', 7.4, 2.5, -Math.PI / 2);
  place(world, x, z, door, 'rug', 5.4, 0.8);
}

// Küçük ev (köy): yatak, koltuk ve masa
export function furnishSmall(world, x, z, w, d, door) {
  const along = door === 's' || door === 'n';
  const lw = along ? w : d; // yerel genişlik
  const ld = along ? d : w;
  addBed(world, x, z, door, lw / 2 - 1.2, -ld / 2 + 1.3, 0);
  place(world, x, z, door, 'nightstand', lw / 2 - 2.5, -ld / 2 + 0.4);
  place(world, x, z, door, 'sofa', -lw / 2 + 1.6, -ld / 2 + 0.8);
  place(world, x, z, door, 'table', -lw / 2 + 1.5, 1.2);
  place(world, x, z, door, 'chair', -lw / 2 + 1.5, 2.0, Math.PI);
}
