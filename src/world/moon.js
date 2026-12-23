import * as THREE from 'three';
import { boxFromBase } from '../core/Collision.js';
import { SpaceWorld } from './spaceStation.js';
import { BOX_GEO, box, mat, glowMat, part } from './materials.js';

// Ay yüzeyi: ortada Ay üssü, çevrede beş krater. Her kraterde bir Ay kristali ve kendi canlıları var.
export const MOON = {
  start: { x: 0, z: 20 },
  rover: { x: 7, z: 16 },
  generator: { x: 0, z: -8 },
  cave: { x: 0, z: -118 },
  radius: 150,
  craters: [
    { key: 'star', name: 'Yıldız Krateri', x: 62, z: 58, r: 17, color: '#ff8a65' },
    { key: 'worm', name: 'Solucan Vadisi', x: -66, z: 52, r: 18, color: '#f48fb1' },
    { key: 'scorpion', name: 'Akrep Krateri', x: 92, z: -28, r: 19, color: '#7e57c2' },
    { key: 'ghost', name: 'Hayalet Krateri', x: -92, z: -36, r: 19, color: '#18ffff' },
    { key: 'octopus', name: 'Ahtapot Gölü', x: 54, z: -92, r: 18, color: '#4dd0e1' },
  ],
};

const GREY = '#8f939b';

export class MoonWorld extends SpaceWorld {
  build() {
    this.car = null;
    this.forceFields = [];
    this.pylons = [];
    this.buildSky();
    this.earth.position.set(120, 120, -260);
    this.buildSurface();
    this.buildBase();
    for (const c of MOON.craters) this.buildCrater(c);
    this.buildCave();
    this.buildMountains();
    this.scatterRocks();
  }

  buildSurface() {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(720, 720), mat(GREY));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.root.add(ground);
    const shades = [mat('#7d8189'), mat('#9ea2aa'), mat('#868a92')];
    for (let i = 0; i < 150; i++) {
      const s = 3 + this.rng() * 10;
      const m = new THREE.Mesh(new THREE.CircleGeometry(s, 10), shades[i % 3]);
      m.rotation.x = -Math.PI / 2;
      m.position.set((this.rng() - 0.5) * 340, 0.01 + (i % 3) * 0.004, (this.rng() - 0.5) * 340);
      m.receiveShadow = true;
      this.root.add(m);
    }
  }

  buildBase() {
    // İniş aracı
    const l = new THREE.Group();
    part(l, 3.4, 1.6, 3.4, 0, 2.2, 0, '#fbc02d');
    part(l, 2.6, 1.8, 2.6, 0, 3.9, 0, '#eceff1');
    part(l, 1, 0.8, 0.1, 0, 4, -1.32, glowMat('#4fc3f7', 0.6));
    part(l, 0.12, 1.4, 0.12, 0.8, 5.4, 0.8, '#cfd8dc');
    for (const [x, z] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) {
      const leg = part(l, 0.2, 2.2, 0.2, x, 1.1, z, '#b0bec5');
      leg.rotation.set(z * 0.12, 0, -x * 0.12);
      part(l, 0.8, 0.12, 0.8, x * 1.15, 0.06, z * 1.15, '#b0bec5');
    }
    l.position.set(-7, 0, 22);
    this.root.add(l);
    this.collision.add(boxFromBase(-7, 0, 22, 4, 5, 4, { kind: 'static' }));
    // Kubbeler
    for (const [x, z, r] of [[-15, -6, 6], [15, -8, 5]]) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#eceff1'));
      d.position.set(x, 0, z);
      d.castShadow = true;
      d.receiveShadow = true;
      this.root.add(d);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.05, r + 0.05, 0.5, 16, 1, true), mat('#ef6c00'));
      band.position.set(x, 0.5, z);
      this.root.add(band);
      this.collision.add(boxFromBase(x, 0, z, r * 1.6, r, r * 1.6, { kind: 'static' }));
    }
    // Güneş panelleri
    for (const x of [-9, 9]) {
      this.block(x, 0, -18, 0.3, 2, 0.3, '#90a4ae');
      const p = box(5, 0.12, 2.6, mat('#1565c0'));
      p.position.set(x, 2.3, -18);
      p.rotation.x = 0.5;
      this.root.add(p);
    }
    // Jeneratör: kristaller buraya takılır
    const G = MOON.generator;
    const g = new THREE.Group();
    part(g, 3, 1, 2, 0, 0.5, 0, '#455a64');
    part(g, 2.6, 0.2, 1.6, 0, 1.1, 0, '#263238');
    this.sockets = MOON.craters.map((c, i) => {
      const m = part(g, 0.32, 0.8, 0.32, -1 + i * 0.5, 1.6, 0, new THREE.MeshLambertMaterial({ color: '#546e7a', emissive: '#40c4ff', emissiveIntensity: 0 }));
      m.rotation.y = 0.8;
      return m;
    });
    g.position.set(G.x, 0, G.z);
    this.root.add(g);
    this.collision.add(boxFromBase(G.x, 0, G.z, 3, 1.9, 2, { kind: 'static' }));
    // Bayrak
    this.block(4, 0, 6, 0.1, 4, 0.1, '#eceff1', false);
    part(this.root, 1.8, 1.1, 0.05, 4.95, 3.4, 6, '#e53935');
    part(this.root, 0.4, 0.4, 0.07, 4.9, 3.4, 6, '#ffffff');
    this.addCrate(-4, 12, 'ammo', true);
    this.addCrate(-5.4, 12.4, 'medkit', true);
    this.addCrate(10, 6, 'armor', true);
  }

  // Alçak taş halka: birkaç geçidi var, düşük yerçekiminde üstünden de atlanır
  buildCrater(c) {
    const floor = new THREE.Mesh(new THREE.CircleGeometry(c.r, 28), mat('#6f737b'));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(c.x, 0.03, c.z);
    floor.receiveShadow = true;
    this.root.add(floor);
    const n = 26;
    for (let i = 0; i < n; i++) {
      // Merkeze bakan ve karşısındaki aralıklar araca açık
      if (i % 13 < 2) continue;
      const a = (i / n) * Math.PI * 2 + Math.atan2(-c.x, -c.z);
      const x = c.x + Math.sin(a) * c.r;
      const z = c.z + Math.cos(a) * c.r;
      const h = 1.1 + this.rng() * 1.1;
      const s = 2.8 + this.rng() * 1.2;
      const m = box(s, h, s, mat(i % 2 ? '#7b7f87' : '#878b93'));
      m.position.set(x, h / 2, z);
      m.rotation.y = this.rng() * 0.5;
      this.root.add(m);
      this.collision.add(boxFromBase(x, 0, z, s, h, s, { kind: 'static', mesh: m, whole: true }));
    }
    // Krateri uzaktan belli eden renkli ışıklı taşlar
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + 0.4;
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.4 + this.rng() * 0.3), glowMat(c.color, 0.9));
      m.position.set(c.x + Math.sin(a) * (c.r - 3), 0.5, c.z + Math.cos(a) * (c.r - 3));
      m.scale.y = 1.7;
      this.root.add(m);
    }
    const light = new THREE.PointLight(c.color, 60, c.r * 2, 1.3);
    light.position.set(c.x, 5, c.z);
    this.root.add(light);
    if (c.key === 'star') {
      // Kristale basamaklarla çıkılır (düşük yerçekimi)
      // (3,3 m'den geniş: baltayla kırılmaz, kristale çıkan yol kapanmasın)
      this.block(c.x + 5, 0, c.z, 3.4, 1.8, 3.4, '#7b7f87');
      this.block(c.x + 1, 0, c.z + 5, 3.4, 3.8, 3.4, '#878b93');
    } else if (c.key === 'octopus') {
      const pool = new THREE.Mesh(new THREE.CircleGeometry(c.r * 0.55, 24), glowMat('#00838f', 0.5));
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(c.x, 0.05, c.z);
      this.root.add(pool);
    }
  }

  // Mağara girişi: jeneratör çalışınca enerji kapısı açılır
  buildCave() {
    const { x, z } = MOON.cave;
    this.block(x - 7, 0, z, 8, 9, 10, '#5f636b');
    this.block(x + 7, 0, z, 8, 9, 10, '#5f636b');
    this.block(x, 5, z, 6, 4, 10, '#666a72');
    this.block(x, 0, z - 5.5, 22, 11, 2, '#53575f');
    const dark = box(6, 5, 0.2, mat('#05060a'));
    dark.position.set(x, 2.5, z - 4.4);
    this.root.add(dark);
    const m = new THREE.Mesh(new THREE.BoxGeometry(6, 5, 0.2), new THREE.MeshBasicMaterial({ color: '#ff4081', transparent: true, opacity: 0.4, depthWrite: false }));
    m.position.set(x, 2.5, z + 4.6);
    this.root.add(m);
    const ff = { mesh: m, z: z + 4.6, open: false };
    ff.box = this.collision.add(boxFromBase(x, 0, z + 4.6, 6, 5, 0.6, { kind: 'static' }));
    this.forceFields.push(ff);
    for (const sx of [-3.3, 3.3]) {
      const l = box(0.4, 5, 0.4, glowMat('#ff4081', 1.4));
      l.position.set(x + sx, 2.5, z + 5.1);
      this.root.add(l);
    }
  }

  // Dağ halkası haritanın sınırıdır
  buildMountains() {
    const n = 64;
    const R = MOON.radius;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const h = 9 + this.rng() * 16;
      const s = 17 + this.rng() * 5;
      this.block(Math.sin(a) * (R + 8), 0, Math.cos(a) * (R + 8), s, h, s, i % 2 ? '#6b6f77' : '#777b83');
      const top = box(s * 0.55, h * 0.4, s * 0.55, mat('#858991'));
      top.position.set(Math.sin(a) * (R + 9), h * 1.15, Math.cos(a) * (R + 9));
      this.root.add(top);
    }
  }

  scatterRocks() {
    const keep = [[0, 0, 32], [MOON.cave.x, MOON.cave.z, 20], ...MOON.craters.map((c) => [c.x, c.z, c.r + 4])];
    const list = [];
    for (let k = 0; k < 500 && list.length < 190; k++) {
      const a = this.rng() * Math.PI * 2;
      const r = Math.sqrt(this.rng()) * (MOON.radius - 6);
      const x = Math.sin(a) * r;
      const z = Math.cos(a) * r;
      if (Math.abs(x) < 6 || keep.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr)) continue;
      const s = 0.4 + this.rng() * 1.5;
      list.push([x, z, s]);
      if (s > 1.1) this.collision.add(boxFromBase(x, 0, z, s, s * 0.8, s, { kind: 'static' }));
    }
    const im = new THREE.InstancedMesh(BOX_GEO, mat('#747880'), list.length);
    const m = new THREE.Matrix4();
    list.forEach(([x, z, s], i) => {
      m.compose(new THREE.Vector3(x, s * 0.35, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i), new THREE.Vector3(s, s * 0.8, s));
      im.setMatrixAt(i, m);
    });
    im.castShadow = true;
    im.receiveShadow = true;
    this.root.add(im);
  }
}

// Ay mağarası: üç oda, sonda Silikon Ahtapot'un yuvası
export const CAVE_PLAN = {
  start: { x: 0, z: -4 },
  rooms: [
    { key: 'tunnel', name: 'Akrep tüneli', x: 0, z: -12, w: 22, d: 24, h: 6 },
    { key: 'garden', name: 'Kristal bahçe', x: 0, z: -56, w: 30, d: 26, h: 7 },
    { key: 'nest', name: 'Ahtapot yuvası', x: 0, z: -112, w: 46, d: 44, h: 13 },
  ],
  halls: [[-24, -43], [-69, -90]],
  hallW: 6,
};

export const CHIP_CRYSTALS = [[-15, -102], [15, -102], [-15, -124], [15, -124]];

export class CaveWorld extends SpaceWorld {
  get plan() {
    return CAVE_PLAN;
  }

  get theme() {
    return {
      wall: '#5a5668', floor: '#454254', line: '#454254', roof: '#3d3a4b', strip: '#80deea', light: '#c3ecff',
      hallFloor: '#3f3c4d', hallWall: '#514d60', hallGlow: '#ff80ab', field: '#ff4081', window: false,
    };
  }

  buildSky() {}

  decorate() {
    this.pylons = [];
    const crystal = (x, y, z, s, color) => {
      const c = new THREE.Mesh(new THREE.OctahedronGeometry(s), glowMat(color, 1.1));
      c.position.set(x, y, z);
      c.scale.y = 2;
      this.root.add(c);
    };
    const colors = ['#40c4ff', '#ff80ab', '#b388ff', '#69f0ae'];
    for (const r of this.plan.rooms) {
      // Duvar diplerinde kaya ve kristal kümeleri, tavanda sarkıtlar
      for (let i = 0; i < 14; i++) {
        const side = i % 2 ? 1 : -1;
        const x = r.x + side * (r.w / 2 - 1.2);
        const z = r.z - r.d / 2 + 2 + ((r.d - 4) * i) / 13;
        const h = 1 + this.rng() * 2.4;
        this.block(x, 0, z, 1.8, h, 2, i % 3 ? '#4f4b5d' : '#625e72');
        if (i % 3 === 0) crystal(x - side * 1.2, 0.8, z, 0.5, colors[(i / 3) % 4 | 0]);
        const sx = r.x + (this.rng() - 0.5) * (r.w - 5);
        const sh = 0.6 + this.rng() * 1.4;
        const m = box(0.6, sh, 0.6, mat('#4a4658'));
        m.position.set(sx, r.h - sh / 2, z);
        this.root.add(m);
      }
    }
    this.addCrate(-7, -4, 'ammo', true);
    this.addCrate(7, -4, 'medkit', true);
    this.addCrate(-11, -46, 'ammo', true);
    this.addCrate(11, -46, 'medkit', true);
    this.addCrate(-19, -93, 'medkit', true);
    this.addCrate(19, -93, 'ammo', true);
    this.addCrate(17, -93, 'grenade', true);
    // Yuva: ortada parlayan göl, siper olacak kayalar
    const pool = new THREE.Mesh(new THREE.CircleGeometry(8, 28), glowMat('#006978', 0.6));
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.04, -114);
    this.root.add(pool);
    for (const [x, z] of [[-9, -98], [9, -98], [-10, -113], [10, -113]]) this.block(x, 0, z, 2.6, 2.6, 2.2, '#625e72');
    const glow = new THREE.PointLight('#4dd0e1', 80, 45, 1.3);
    glow.position.set(0, 7, -114);
    this.root.add(glow);
  }
}
