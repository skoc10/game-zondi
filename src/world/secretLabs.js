import * as THREE from 'three';
import { boxFromBase } from '../core/Collision.js';
import { mat, glowMat, part, box } from './materials.js';
import { flat } from './regions.js';

// "İnsan Birliği" bölümü: ormana gizlenmiş üç DNA laboratuvarı.
// Rastgele haritada bölgeleriyle birlikte taşınırlar (layout.js: lab1–lab3).
export const SECRET_LABS = [
  { dna: 'dnaIron', name: 'Demir Laboratuvarı', color: '#b0bec5', x: 112, z: 108 },
  { dna: 'dnaIce', name: 'Buz Laboratuvarı', color: '#40c4ff', x: 174, z: 112 },
  { dna: 'dnaKaos', name: 'Klon Laboratuvarı', color: '#e040fb', x: 144, z: 172 },
];

// DNA makinesinin laboratuvar merkezine göre yeri
export const MACHINE_DX = 5.2;

export function buildSecretLabs(world) {
  for (const L of SECRET_LABS) {
    flat(world, L.x, L.z, 27, 23, '#5b5f58', 0.013);
    world.extraClear.push([L.x - 14, L.z - 12, L.x + 14, L.z + 12]);
    world.house(L.x, L.z, 16, 11, 4.2, 'w', '#566270', '#37424d', 3);
    // Kapı üstünde laboratuvarın renginde ışık ve çatı anteni
    const lamp = box(0.2, 0.35, 2.6, glowMat(L.color, 1.6));
    lamp.position.set(L.x - 8.25, 3.1, L.z);
    world.root.add(lamp);
    world.block(L.x + 5, 4.5, L.z - 3, 0.2, 4, 0.2, '#90a4ae', false);
    const dish = box(1.6, 1.6, 0.2, mat('#cfd8dc'));
    dish.position.set(L.x + 5, 8.4, L.z - 3);
    dish.rotation.x = -0.6;
    world.root.add(dish);
    // İçeride: parlayan klon tankları, masa ve DNA makinesi
    for (const [dx, dz] of [[-3.5, -4.2], [0.5, -4.2], [-3.5, 4.2], [0.5, 4.2]]) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 2.5, 12), glowMat(L.color, 0.7));
      tank.position.set(L.x + dx, 1.25, L.z + dz);
      world.root.add(tank);
      world.collision.add(boxFromBase(L.x + dx, 0, L.z + dz, 1.4, 2.5, 1.4, { kind: 'static' }));
    }
    const g = new THREE.Group();
    part(g, 1.4, 1, 2.2, 0, 0.5, 0, '#37474f');
    part(g, 0.4, 1.6, 2.2, 0.5, 1.8, 0, '#455a64');
    part(g, 0.06, 0.8, 1.4, 0.28, 1.9, 0, glowMat(L.color, 1.2));
    part(g, 0.5, 0.1, 0.5, -0.2, 1.05, 0, '#cfd8dc');
    g.position.set(L.x + MACHINE_DX, 0, L.z);
    world.root.add(g);
    world.collision.add(boxFromBase(L.x + MACHINE_DX, 0, L.z, 1.4, 2.4, 2.2, { kind: 'static' }));
    const light = new THREE.PointLight(L.color, 26, 15, 1.4);
    light.position.set(L.x, 3.6, L.z);
    world.root.add(light);
    world.addCrate(L.x + 3, L.z - 4, 'medkit', true);
    world.addCrate(L.x + 3, L.z + 4, 'ammo', true);
    world.addCrate(L.x - 11, L.z - 7, null, true);
  }
}
