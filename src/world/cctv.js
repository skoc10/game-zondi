import * as THREE from 'three';
import { part, glowMat } from './materials.js';
import { boxFromBase } from '../core/Collision.js';

// Güvenlik kameraları: direğin tepesinde, bölgeye bakar. Kol saatinden izlenir.
// Konumlar özgün haritada; rastgele haritada bölgeleriyle birlikte taşınır.
const CAMERAS = [
  { name: 'Başlangıç', pos: [8, 8], look: [0, 0] },
  { name: 'Benzinlik', pos: [44, -33], look: [24, -45] },
  { name: 'Çiftlik', pos: [-32, 62], look: [-55, 42] },
  { name: 'Köy', pos: [-102, 46], look: [-150, 20] },
  { name: 'Okul', pos: [-118, -36], look: [-135, -22] },
  { name: 'Askeri üs', pos: [102, -102], look: [150, -150] },
  { name: 'Pist', pos: [60, -66], look: [139, -80] },
  { name: 'Güvenli kamp', pos: [24, 194], look: [0, 170] },
  { name: 'Nükleer tesis', pos: [98, 94], look: [152, 140], levels: [1, 2, 3, 4, 5] },
  { name: 'Demir laboratuvarı', pos: [100, 98], look: [112, 108], levels: [6] },
  { name: 'Buz laboratuvarı', pos: [162, 102], look: [174, 112], levels: [6] },
  { name: 'Klon laboratuvarı', pos: [132, 162], look: [144, 172], levels: [6] },
  { name: 'Roket üssü', pos: [-128, -128], look: [-165, -165] },
  { name: 'Göl', pos: [-70, 85], look: [-95, 105], levels: [1, 5] },
  { name: 'Hastane', pos: [-26, -105], look: [-38, -114] },
  { name: 'Karakol', pos: [34, -104], look: [44, -112] },
  { name: 'Market', pos: [-150, 110], look: [-162, 101] },
  { name: 'Tamirhane', pos: [124, 47], look: [135, 39] },
  { name: 'Telsiz Kulesi', pos: [160, -17], look: [148, -26] },
  { name: 'İtfaiye', pos: [56, 168], look: [45, 159] },
];

export const CAM_HEIGHT = 6.2;

export function buildCameras(world) {
  world.cctv = [];
  for (const c of CAMERAS) {
    if (c.levels && !c.levels.includes(world.level)) continue;
    const [x, z] = c.pos;
    const [tx, tz] = c.look;
    world.block(x, 0, z, 0.22, CAM_HEIGHT - 0.2, 0.22, '#78909c');
    const head = new THREE.Group();
    part(head, 0.34, 0.3, 0.62, 0, 0, -0.15, '#37474f');
    part(head, 0.2, 0.2, 0.06, 0, 0, -0.48, '#111');
    part(head, 0.42, 0.06, 0.7, 0, 0.18, -0.15, '#cfd8dc');
    const led = part(head, 0.06, 0.06, 0.06, 0.12, 0.08, -0.47, glowMat('#ff1744', 3));
    head.position.set(x, CAM_HEIGHT, z);
    head.rotation.y = Math.atan2(-(tx - x), -(tz - z));
    head.rotation.x = -0.25;
    world.root.add(head);
    world.collision.add(boxFromBase(x, 0, z, 0.25, CAM_HEIGHT, 0.25, { kind: 'static' }));
    world.cctv.push({ name: c.name, pos: new THREE.Vector3(x, CAM_HEIGHT, z), look: new THREE.Vector3(tx, 0.8, tz), head, led });
  }
}
