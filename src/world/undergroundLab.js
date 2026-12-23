import * as THREE from 'three';
import { boxFromBase } from '../core/Collision.js';
import { SpaceWorld } from './spaceStation.js';
import { glowMat, part, mat } from './materials.js';

// "Yeraltı Laboratuvarı": Dr. Kaos'un klon üretim tesisi. Odalar istasyondaki gibi -Z yönünde dizilir.
export const LAB_PLAN = {
  start: { x: 0, z: -4 },
  rooms: [
    { key: 'entry', name: 'Asansör girişi', x: 0, z: -10, w: 20, d: 20, h: 5 },
    { key: 'archive', name: 'DNA arşivi', x: 0, z: -50, w: 28, d: 20, h: 5 },
    { key: 'clones', name: 'Klon fabrikası', x: 0, z: -92, w: 30, d: 24, h: 6 },
    { key: 'throne', name: "Dev Kaos'un salonu", x: 0, z: -142, w: 38, d: 36, h: 9 },
  ],
  halls: [[-20, -40], [-60, -80], [-104, -124]],
  hallW: 6,
};

// Arşivdeki DNA tüpleri [tür, x, z]
export const DNA_VIALS = [['dnaFire', -10, -55], ['dnaVolt', 10, -55], ['dnaAlien', 0, -57]];

// Klon tanklarının yerleri
export const CLONE_TANKS = [[-11, -86], [11, -86], [-11, -99], [11, -99]];

export class LabWorld extends SpaceWorld {
  get plan() {
    return LAB_PLAN;
  }

  get theme() {
    return {
      wall: '#5d6b63', floor: '#3b423f', line: '#fbc02d', roof: '#434d48', strip: '#d7ffd9', light: '#d9ffe0',
      hallFloor: '#343a37', hallWall: '#4d5953', hallGlow: '#76ff03', field: '#76ff03', window: false,
    };
  }

  buildSky() {}

  decorate() {
    this.pylons = [];
    // Giriş: asansör ve sandıklar
    this.block(0, 0, -0.6, 5, 4, 0.6, '#78909c');
    this.block(-0.05, 0.1, -1, 0.1, 3.6, 0.1, '#263238', false);
    this.addCrate(-7, -5, 'ammo', true);
    this.addCrate(7, -5, 'medkit', true);
    this.addCrate(7, -7, 'grenade', true);
    // Arşiv: raflar ve parlayan tüplü kaideler
    for (const x of [-10, -5, 5, 10]) {
      this.block(x, 0, -45, 3, 2.4, 0.9, '#37474f');
      for (let k = -1; k <= 1; k++) for (const y of [0.7, 1.5]) this.glow(x + k * 0.9, y, -44.5, 0.4, 0.5, 0.1, k % 2 ? '#40c4ff' : '#e040fb');
    }
    for (const [, x, z] of DNA_VIALS) this.block(x, 0, z - 1.3, 1.4, 0.9, 1.2, '#455a64');
    this.addCrate(-12, -42, 'medkit', true);
    // Fabrika: boru hatları (tankları görev diker)
    for (const x of [-14, 14]) for (const y of [1.2, 2.2]) this.block(x, y, -92, 0.4, 0.4, 20, y < 2 ? '#8d6e63' : '#fbc02d', false);
    this.block(0, 0, -92, 4, 1.1, 2, '#37474f');
    this.glow(0, 1.12, -92, 3, 0.06, 1.4, '#76ff03');
    this.addCrate(-4, -82, 'ammo', true);
    this.addCrate(4, -82, 'medkit', true);
    // Salon: sütunlar siper olur, arkada taht
    for (const [x, z] of [[-10, -135], [10, -135], [-10, -148], [10, -148]]) {
      this.block(x, 0, z, 2, 9, 2, '#546e7a');
      this.glow(x, 3, z, 2.1, 0.3, 2.1, '#d500f9');
    }
    this.block(0, 0, -158, 5, 1, 2.4, '#4a148c');
    this.block(0, 1, -159, 4, 4, 0.6, '#6a1b9a');
    for (const x of [-16, 16]) {
      this.addCrate(x, -128, 'medkit', true);
      this.addCrate(x, -130, 'ammo', true);
    }
    // Radyoaktif işaretli zemin şeritleri
    const stripe = mat('#fbc02d');
    for (const [z1] of this.plan.halls) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.5), stripe);
      m.rotation.x = -Math.PI / 2;
      m.position.set(0, 0.03, z1 + 0.6);
      this.root.add(m);
    }
  }

  glow(x, y, z, w, h, d, color) {
    const m = part(this.root, w, h, d, x, y, z, glowMat(color, 1.3));
    m.castShadow = false;
    return m;
  }

  // Klon tankı: yıkılana kadar klon üretir. Kalkan direkleriyle aynı kayıt ve hasar yolunu kullanır.
  addCrystalPylon(x, z) {
    const g = new THREE.Group();
    part(g, 2, 0.5, 2, 0, 0.25, 0, '#37474f');
    part(g, 2, 0.4, 2, 0, 3.3, 0, '#37474f');
    const orb = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 2.6, 14), new THREE.MeshLambertMaterial({ color: '#b2ff59', emissive: '#76ff03', emissiveIntensity: 0.7, transparent: true, opacity: 0.55, depthWrite: false }));
    orb.position.y = 1.8;
    g.add(orb);
    // İçinde bekleyen küçük Kaos
    part(g, 0.5, 0.8, 0.35, 0, 1.4, 0, '#eceff1');
    part(g, 0.42, 0.46, 0.42, 0, 2.1, 0, '#8bc34a');
    part(g, 0.5, 0.14, 0.46, 0, 2.38, 0, '#cfd8dc');
    g.position.set(x, 0, z);
    this.root.add(g);
    const pylon = { mesh: g, orb, pos: new THREE.Vector3(x, 1.5, z), hp: 90, alive: true, toast: 'Klon tankı parçalandı!' };
    pylon.box = this.collision.add(boxFromBase(x, 0, z, 1.8, 3.5, 1.8, { kind: 'pylon', ref: pylon }));
    this.pylons.push(pylon);
    return pylon;
  }
}
