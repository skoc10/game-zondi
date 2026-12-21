import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Küçük kutulardan model: tüm kutular tek geometride (köşe renkleriyle) birleşir.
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


// Köşe renkli modeller için ortak malzeme (ışıkla gölgelenir)
export const VC_MAT = new THREE.MeshLambertMaterial({ vertexColors: true });

// Kısa yol: kutuları ekleyip ortak malzemeyle tek parça döndür
export function voxelMesh(fn, material = VC_MAT) {
  const v = new Voxels();
  fn(v);
  return v.build(material);
}
