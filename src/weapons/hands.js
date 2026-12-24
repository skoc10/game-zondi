import * as THREE from 'three';
import { Voxels, VC_MAT } from '../world/voxels.js';
import { glowMat } from '../world/materials.js';

// Birinci şahıs elleri: yumruk, başparmak, bilek ve kol (kol rengi giyilen üste göre değişir)
const SKIN = '#d29c76';

export function handModel(sleeveMat, side = 1) {
  const g = new THREE.Group();
  const v = new Voxels();
  v.add(0.085, 0.1, 0.1, 0, 0, 0, SKIN);
  v.add(0.09, 0.085, 0.022, 0, -0.005, -0.055, '#b98563');
  for (const y of [-0.03, 0.0, 0.03]) v.add(0.092, 0.006, 0.024, 0, y, -0.056, '#9c6d50');
  v.add(0.03, 0.03, 0.08, -0.05 * side, 0.035, -0.01, SKIN);
  v.add(0.075, 0.08, 0.07, 0, -0.01, 0.08, SKIN);
  if (side < 0) {
    // Sol bilekte kol saati (T ile kameralara bakılır)
    v.add(0.085, 0.09, 0.045, 0, -0.01, 0.1, '#2b2b2b');
    v.add(0.07, 0.02, 0.06, 0, 0.04, 0.1, '#8a929b');
    v.add(0.055, 0.012, 0.045, 0, 0.051, 0.1, '#69f0ae');
  }
  g.add(v.build(VC_MAT));
  const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.115, 0.42), sleeveMat);
  sleeve.position.set(0, -0.02, 0.33);
  g.add(sleeve);
  const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.122, 0.122, 0.03), sleeveMat);
  cuff.position.set(0, -0.02, 0.13);
  cuff.scale.setScalar(1.02);
  g.add(cuff);
  return g;
}

// Elde tutulan fener (tek elli silahlarda sol el)
export function handFlashlight(sleeveMat) {
  const g = handModel(sleeveMat, -1);
  const v = new Voxels();
  v.add(0.05, 0.05, 0.22, 0, 0.01, -0.06, '#2b2b2b');
  v.add(0.07, 0.07, 0.06, 0, 0.01, -0.19, '#3a3a3a');
  for (const z of [-0.02, 0.02, 0.06]) v.add(0.054, 0.054, 0.012, 0, 0.01, z, '#1a1a1a');
  v.add(0.016, 0.02, 0.03, 0, 0.042, -0.02, '#c62828');
  g.add(v.build(VC_MAT));
  const lens = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.058, 0.012), glowMat('#fff8e1', 2).clone());
  lens.position.set(0, 0.01, -0.222);
  g.add(lens);
  g.userData.lens = lens;
  return g;
}

// Silaha göre el yerleşimi (silah tutucusunun uzayında): [x, y, z, rx, ry, rz]
export const HAND_POSE = {
  crowbar: { R: [0, -0.05, 0.14, 0.35, 0.25, 0] },
  knife: { R: [0, -0.02, 0.1, 0.35, 0.25, 0] },
  axe: { R: [0, -0.05, 0.2, 0.35, 0.25, 0] },
  sniper: { R: [0, -0.1, 0.02, 0.3, 0.25, 0], L: [-0.01, -0.05, -0.42, 0.2, -0.45, 0.4] },
  awm: { R: [0, -0.1, 0.02, 0.3, 0.25, 0], L: [-0.01, -0.06, -0.44, 0.2, -0.45, 0.4] },
  pistol: { R: [0, -0.07, -0.13, 0.3, 0.25, 0], L: [-0.03, -0.085, -0.11, 0.45, -0.35, 0.3] },
  laser: { R: [0, -0.08, -0.04, 0.3, 0.25, 0], L: [-0.03, -0.09, -0.02, 0.45, -0.35, 0.3] },
  shotgun: { R: [0, -0.06, -0.07, 0.35, 0.25, 0], L: [-0.01, -0.035, -0.52, 0.2, -0.45, 0.4] },
  smg: { R: [0, -0.09, -0.08, 0.3, 0.25, 0], L: [-0.01, -0.04, -0.4, 0.2, -0.45, 0.4] },
  rocket: { R: [0.02, -0.08, -0.27, 0.3, 0.25, 0], L: [0.0, -0.06, -0.5, 0.2, -0.45, 0.4] },
  deagle: { R: [0, -0.07, -0.12, 0.3, 0.25, 0], L: [-0.03, -0.085, -0.1, 0.45, -0.35, 0.3] },
  ak47: { R: [0, -0.07, -0.09, 0.3, 0.25, 0], L: [-0.01, -0.045, -0.4, 0.2, -0.45, 0.4] },
  m4: { R: [0, -0.07, -0.1, 0.3, 0.25, 0], L: [-0.01, -0.045, -0.4, 0.2, -0.45, 0.4] },
  lmg: { R: [0, -0.09, -0.08, 0.3, 0.25, 0], L: [-0.01, -0.07, -0.42, 0.2, -0.45, 0.4] },
  crossbow: { R: [0, -0.07, -0.06, 0.3, 0.25, 0], L: [-0.01, -0.06, -0.33, 0.2, -0.45, 0.4] },
  launcher: { R: [0, -0.08, -0.06, 0.3, 0.25, 0], L: [-0.01, -0.09, -0.4, 0.2, -0.45, 0.4] },
  grenade: { R: [-0.04, 0.01, 0.04, 0.5, 0.25, 0] },
  head: { R: [-0.04, -0.03, 0.04, 0.5, 0.25, 0] },
  tnt: { R: [-0.04, -0.02, 0.04, 0.5, 0.25, 0] },
  c4: { R: [-0.04, 0.05, 0.05, 0.5, 0.25, 0] },
};

// Tek elli: sol elde fener taşınır
export const ONE_HANDED = new Set(['crowbar', 'knife', 'axe', 'grenade', 'head', 'tnt', 'c4']);
