import * as THREE from 'three';
import { clamp, damp, rand } from '../core/math.js';
import { FLASH_LEVELS } from './gear.js';

const LAG = 0.2; // ışığın elin arkasından gelebileceği en büyük açı (rad)
const DUST = 130;
const BOX = 11; // tozların tekrarlandığı küp (m)
const tmpM = new THREE.Matrix4();
const tmpA = new THREE.Vector3();
const tmpO = new THREE.Vector3();
const tmpP = new THREE.Vector3();

// Işığın duvardaki izi: parlak göbek, zayıf halkalar, yumuşak kenar
let cookie = null;
function cookieTexture() {
  if (cookie) return cookie;
  const S = 256;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  for (const [t, v] of [[0, 255], [0.24, 250], [0.36, 205], [0.52, 175], [0.64, 188], [0.78, 150], [0.92, 90], [1, 30]]) {
    g.addColorStop(t, `rgb(${v},${v},${v})`);
  }
  x.fillStyle = g;
  x.fillRect(0, 0, S, S);
  cookie = new THREE.CanvasTexture(c);
  return cookie;
}

// Fener açılırken: kısa bir titreme, sonra tam güç
export function switchOn(t) {
  if (t < 0.04) return 0;
  if (t < 0.1) return 0.7;
  if (t < 0.16) return 0.15;
  return Math.min(1, 0.4 + (t - 0.16) * 4);
}

// Nişan alınca ışık daralır, uzağa ve güçlü vurur
export function beamShape(level, focus) {
  const fl = FLASH_LEVELS[level] || FLASH_LEVELS[1];
  return {
    angle: fl.angle * (1.25 - focus * 0.7),
    range: fl.range * (1 + focus * 0.45),
    power: fl.power * (1 + focus * 0.8),
  };
}

// El feneri: ışık bakışı biraz geriden izler, yürürken sallanır, yakın duvarda kısılır
// ve vurduğu yerden çevreye hafifçe yansır.
export class FlashBeam {
  constructor(camera) {
    const L = new THREE.SpotLight('#fff4d6', 0, 48, 0.42, 0.35, 1.1);
    L.map = cookieTexture();
    L.castShadow = true;
    L.shadow.mapSize.set(1024, 1024);
    L.shadow.camera.near = 0.3;
    L.shadow.bias = -0.002;
    L.position.set(0.2, -0.15, 0.1);
    L.target.position.set(0, -0.3, -10);
    camera.add(L, L.target);
    this.light = L;
    this.bounce = new THREE.PointLight('#ffe9c0', 0, 10, 1.4);
    camera.add(this.bounce);
    // Huzmenin içinde parlayan toz taneleri: dünyada asılı dururlar, oyuncu yürüdükçe yanından geçer
    this.dust = [];
    for (let i = 0; i < DUST; i++) this.dust.push(new THREE.Vector3(rand(0, BOX), rand(0, BOX), rand(0, BOX)));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DUST * 3), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(DUST * 3), 3));
    this.motes = new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.035, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    }));
    this.motes.frustumCulled = false;
    camera.add(this.motes);
    this.reset();
  }

  reset() {
    this.lagX = 0;
    this.lagY = 0;
    this.focus = 0;
    this.onTime = 1;
    this.near = 1;
    this.wasOn = true;
  }

  update(dt, player, s, night) {
    const L = this.light;
    const on = player.flashOn;
    if (on && !this.wasOn) this.onTime = 0;
    this.wasOn = on;
    this.onTime += dt;
    this.focus = damp(this.focus, on && s.aim ? 1 : 0, 7, dt);
    const look = s.lookScale || 1;
    this.lagX = clamp(damp(this.lagX - s.lookX * look, 0, 8, dt), -LAG, LAG);
    this.lagY = clamp(damp(this.lagY + s.lookY * look, 0, 8, dt), -LAG, LAG);

    const loose = 1 - this.focus * 0.7;
    const bob = player.bob * loose;
    const t = performance.now() / 1000;
    L.target.position.set(
      (this.lagX * loose + Math.cos(player.bobPhase) * 0.02 * bob + Math.sin(t * 0.9) * 0.004) * 10,
      -0.3 * loose + (this.lagY * loose + Math.sin(player.bobPhase * 2) * 0.016 * bob + Math.sin(t * 1.3) * 0.004) * 10,
      -10,
    );

    // Önündeki yüzey: yakındaysa ışık kısılır (duvar bembeyaz olmasın), kalanı odaya yansır
    const dist = Math.min(40, player.aimDist);
    this.near = damp(this.near, clamp(dist / 7, 0.22, 1), 10, dt);

    const shape = beamShape(player.flashLevel, this.focus);
    const k = on ? switchOn(this.onTime) : 0;
    L.angle = shape.angle;
    L.distance = shape.range;
    L.intensity = k * (2 + shape.power * night * 1.45 * this.near);
    const b = clamp(1 - dist / 14, 0, 1);
    this.bounce.position.set(0, -0.1, -Math.max(0.3, dist - 0.9));
    this.bounce.intensity = damp(this.bounce.intensity, k * night * b * 9, 10, dt);

    this.updateDust(k * night, dist);
  }

  updateDust(power, dist) {
    const m = this.motes;
    m.visible = power > 0.2;
    if (!m.visible) return;
    const cam = m.parent;
    cam.updateMatrixWorld();
    const inv = tmpM.copy(cam.matrixWorld).invert();
    const L = this.light;
    const axis = tmpA.subVectors(L.target.position, L.position).normalize();
    const edge = Math.cos(L.angle * 0.95);
    const pos = m.geometry.attributes.position;
    const col = m.geometry.attributes.color;
    const t = performance.now() / 1000;
    const o = tmpO.setFromMatrixPosition(cam.matrixWorld);
    const wrap = (v, c) => c + ((((v - c) % BOX) + BOX * 1.5) % BOX) - BOX / 2;
    this.dust.forEach((d, i) => {
      tmpP.set(
        wrap(d.x + Math.sin(t * 0.3 + i) * 0.3, o.x),
        wrap(d.y - t * 0.05, o.y),
        wrap(d.z + Math.cos(t * 0.25 + i * 2) * 0.3, o.z),
      ).applyMatrix4(inv);
      pos.setXYZ(i, tmpP.x, tmpP.y, tmpP.z);
      tmpP.sub(L.position);
      const far = tmpP.length();
      const inside = (tmpP.dot(axis) / far - edge) / (1 - edge);
      const b = far < dist ? clamp(inside * 1.5, 0, 1) * clamp(1.2 - far / (BOX / 2), 0, 1) * power * 0.8 : 0;
      col.setXYZ(i, b, b * 0.93, b * 0.75);
    });
    pos.needsUpdate = true;
    col.needsUpdate = true;
  }
}
