import * as THREE from 'three';
import { VC_MAT } from '../world/voxels.js';
import { mulberry32 } from '../core/math.js';
import { GUNS, MELEE } from './weaponData.js';

// Silah desenleri: hazır kaplamalar ve oyuncunun 16×16 kendi çizimi.
// Seçimler tarayıcıda saklanır; bütün bölümlerde geçerlidir.
export const SKINNABLE = [...MELEE, ...GUNS];
export const DRAW_SIZE = 16;
export const PALETTE = ['#ffffff', '#212121', '#e53935', '#fb8c00', '#fdd835', '#43a047', '#00acc1', '#1e88e5', '#8e24aa', '#ec407a', '#8d6e63', '#90a4ae'];
const KEY = 'zondi-desenler';
const S = 256;

const px = (rows, colors) => (c) => {
  const n = rows[0].length;
  const u = S / n;
  rows.forEach((row, y) => {
    for (let x = 0; x < n; x++) {
      const col = colors[row[x]];
      if (!col) continue;
      c.fillStyle = col;
      c.fillRect(Math.floor(x * u), Math.floor(y * u), Math.ceil(u), Math.ceil(u));
    }
  });
};
const fill = (c, color) => {
  c.fillStyle = color;
  c.fillRect(0, 0, S, S);
};
const blobs = (c, r, colors, n, min, max) => {
  for (let i = 0; i < n; i++) {
    c.fillStyle = colors[i % colors.length];
    const w = min + r() * (max - min);
    const h = min + r() * (max - min);
    const x = r() * S;
    const y = r() * S;
    // Kenardan taşan parça karşı kenarda devam eder: desen eksiz döner
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) c.fillRect(x + dx, y + dy, w, h);
  }
};

// tile: desenin bir karesinin silah üstündeki boyu (metre)
export const SKINS = {
  none: { name: 'Desensiz' },
  camo: {
    name: 'Kamuflaj', tile: 0.3,
    draw(c, r) {
      fill(c, '#6b7d3f');
      blobs(c, r, ['#3e4f27', '#a59a63', '#2a331c'], 60, 18, 62);
    },
  },
  fire: {
    name: 'Alev', tile: 0.22,
    draw(c, r) {
      fill(c, '#b71c1c');
      for (const [color, h] of [['#e53935', 200], ['#fb8c00', 140], ['#fdd835', 80], ['#fff9c4', 34]]) {
        c.fillStyle = color;
        for (let i = 0; i < 8; i++) {
          const x = i * 32;
          const top = S - h * (0.6 + r() * 0.5);
          c.beginPath();
          c.moveTo(x - 4, S);
          c.lineTo(x + 16, top);
          c.lineTo(x + 36, S);
          c.fill();
        }
      }
    },
  },
  dragon: {
    name: 'Ejderha', tile: 0.15, bg: '#4a148c',
    draw(c) {
      fill(c, '#4a148c');
      px([
        '................',
        '..o......o......',
        '..go....og......',
        '..gggggggg......',
        '.gggggggggg.....',
        '.gwbggggwbg...o.',
        '.gwbggggwbg..oo.',
        '.gggggggggg.ooo.',
        'ggnggggnggggooo.',
        'gggggggggggg.oo.',
        '.wgwgwgwgwggg...',
        '..rrrrrrr.gggg..',
        '.wgwgwgwggggggg.',
        '..ggggggggg.ggg.',
        '..yy.......yyy..',
        '................',
      ], { g: '#43a047', o: '#ff9800', w: '#ffffff', b: '#111111', n: '#1b5e20', r: '#e53935', y: '#fdd835' })(c);
    },
  },
  ice: {
    name: 'Buz', tile: 0.26,
    draw(c, r) {
      fill(c, '#81d4fa');
      c.lineWidth = 5;
      for (let i = 0; i < 26; i++) {
        c.fillStyle = ['#e1f5fe', '#4fc3f7', '#b3e5fc', '#ffffff'][i % 4];
        const x = r() * S;
        const y = r() * S;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 20 + r() * 50, y + r() * 30);
        c.lineTo(x + r() * 30, y + 25 + r() * 50);
        c.fill();
      }
    },
  },
  neon: {
    name: 'Neon', tile: 0.2, glow: 0.7,
    draw(c) {
      fill(c, '#12002b');
      const cols = ['#00e5ff', '#ff00c8', '#76ff03'];
      c.lineWidth = 14;
      for (let i = -4; i < 9; i++) {
        c.strokeStyle = cols[(i + 6) % 3];
        c.beginPath();
        c.moveTo(i * 42.67, 0);
        c.lineTo(i * 42.67 + 64, 128);
        c.lineTo(i * 42.67, 256);
        c.stroke();
      }
    },
  },
  galaxy: {
    name: 'Galaksi', tile: 0.3, glow: 0.4,
    draw(c, r) {
      fill(c, '#1a1046');
      blobs(c, r, ['#311b92', '#4a148c', '#0d2b6b', '#6a1b9a'], 26, 30, 80);
      blobs(c, r, ['#ffffff', '#fff59d', '#80d8ff', '#ff80ab'], 70, 3, 9);
    },
  },
  tiger: {
    name: 'Kaplan', tile: 0.24,
    draw(c, r) {
      fill(c, '#fb8c00');
      c.fillStyle = '#1a1a1a';
      for (let i = 0; i < 8; i++) {
        const x = i * 32;
        const k = 90 + r() * 60;
        for (const [y0, y1] of [[0, k], [S, S - k * 0.8]]) {
          c.beginPath();
          c.moveTo(x, y0);
          c.lineTo(x + 18, y0);
          c.lineTo(x + 16 + r() * 8, y1);
          c.fill();
        }
      }
    },
  },
  gold: {
    name: 'Altın', tile: 0.2, glow: 0.25,
    draw(c) {
      fill(c, '#ffc107');
      for (let i = 0; i < 8; i++) {
        c.fillStyle = i % 2 ? '#ffe082' : '#ff9f00';
        c.fillRect(i * 32, 0, 10, S);
        c.fillRect(0, i * 32, S, 5);
      }
    },
  },
  zombie: {
    name: 'Zombi', tile: 0.13,
    draw(c) {
      fill(c, '#7cb342');
      px([
        'hhhhhhhh',
        'hddhhddh',
        '........',
        '.wwb.ww.',
        '.wwb.bw.',
        '........',
        '.kwkwkk.',
        '..kkkk..',
      ], { h: '#33691e', d: '#5d4037', w: '#ffffff', b: '#b71c1c', k: '#1b2e0f' })(c);
    },
  },
  candy: {
    name: 'Şeker', tile: 0.18,
    draw(c) {
      fill(c, '#ffffff');
      c.lineWidth = 32;
      ['#f06292', '#4dd0e1'].forEach((col, k) => {
        c.strokeStyle = col;
        for (let i = -2; i < 4; i++) {
          c.beginPath();
          c.moveTo(i * 128 + k * 64 - 20, -20);
          c.lineTo(i * 128 + k * 64 + 276, 276);
          c.stroke();
        }
      });
    },
  },
  own: { name: 'Kendi çizimim', tile: 0.13, pixel: true },
};

const blank = () => new Array(DRAW_SIZE * DRAW_SIZE).fill(-1);

// Başlangıç çizimi: gülen yüz
function defaultDrawing() {
  const d = blank();
  const put = (x, y, c) => {
    d[y * DRAW_SIZE + x] = c;
  };
  for (let y = 2; y < 14; y++) for (let x = 2; x < 14; x++) if (Math.hypot(x - 7.5, y - 7.5) < 6) put(x, y, 4);
  for (const x of [5, 10]) for (const y of [5, 6]) put(x, y, 1);
  for (const [x, y] of [[4, 9], [5, 10], [6, 11], [7, 11], [8, 11], [9, 11], [10, 10], [11, 9]]) put(x, y, 1);
  return d;
}

// Kayıttan gelen her şey denetlenir
export function sanitizeSkins(raw) {
  const out = { of: {}, drawing: defaultDrawing() };
  if (!raw || typeof raw !== 'object') return out;
  for (const id of SKINNABLE) {
    const v = raw.of && raw.of[id];
    if (typeof v === 'string' && v !== 'none' && Object.hasOwn(SKINS, v)) out.of[id] = v;
  }
  if (Array.isArray(raw.drawing) && raw.drawing.length === DRAW_SIZE * DRAW_SIZE) {
    out.drawing = raw.drawing.map((v) => (Number.isInteger(v) && v >= -1 && v < PALETTE.length ? v : -1));
  }
  return out;
}

function load() {
  try {
    return sanitizeSkins(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return sanitizeSkins(null);
  }
}

export const skins = load();

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(skins));
  } catch {
    // Saklanamazsa bu oturumda yine görünür
  }
}

export const skinOf = (weapon) => skins.of[weapon] || 'none';

export function setSkin(weapon, id) {
  if (id === 'none') delete skins.of[weapon];
  else skins.of[weapon] = id;
  save();
}

const cache = new Map();

export function paintSkin(ctx, id) {
  if (id === 'own') {
    fill(ctx, '#eceff1');
    const u = S / DRAW_SIZE;
    skins.drawing.forEach((v, i) => {
      if (v < 0) return;
      ctx.fillStyle = PALETTE[v];
      ctx.fillRect((i % DRAW_SIZE) * u, Math.floor(i / DRAW_SIZE) * u, u, u);
    });
  } else SKINS[id].draw(ctx, mulberry32(7));
}

export function skinCanvas(id) {
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  paintSkin(c.getContext('2d'), id);
  return c;
}

// Boyanan kare: v = palet sırası, -1 = sil
export function drawPixel(x, y, v) {
  if (x < 0 || y < 0 || x >= DRAW_SIZE || y >= DRAW_SIZE) return;
  skins.drawing[y * DRAW_SIZE + x] = v;
  refreshOwn();
}

export function clearDrawing() {
  skins.drawing = blank();
  refreshOwn();
  save();
}

export const saveDrawing = save;

function refreshOwn() {
  const m = cache.get('own');
  if (!m) return;
  paintSkin(m.map.image.getContext('2d'), 'own');
  m.map.needsUpdate = true;
}

function skinMaterial(id) {
  if (cache.has(id)) return cache.get(id);
  const s = SKINS[id];
  const t = new THREE.CanvasTexture(skinCanvas(id));
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / s.tile, 1 / s.tile);
  t.offset.y = 0.5 - 0.02 / s.tile; // çizim silah gövdesinin ortasına denk gelsin
  t.anisotropy = 4;
  if (s.pixel) t.magFilter = THREE.NearestFilter;
  const m = new THREE.MeshLambertMaterial({ map: t });
  if (s.glow) {
    m.emissive.set('#ffffff');
    m.emissiveMap = t;
    m.emissiveIntensity = s.glow;
  }
  cache.set(id, m);
  return m;
}

// Boyanacak yüzleri ayırır: koyu parçalar (namlu, tetik, şarjör) boyanmaz.
// UV'ler yüzün baktığı yöne göre metre cinsinden verilir, desen parçalar arasında sürer.
function prepare(geo) {
  if (geo.userData.skinReady) return;
  geo.userData.skinReady = true;
  const pos = geo.attributes.position;
  const nor = geo.attributes.normal;
  const col = geo.attributes.color;
  const uv = geo.attributes.uv;
  const c = new THREE.Color();
  const hsl = {};
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i));
    const ny = Math.abs(nor.getY(i));
    const nz = Math.abs(nor.getZ(i));
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (nx >= ny && nx >= nz) uv.setXY(i, nor.getX(i) > 0 ? -z : z, y);
    else if (ny >= nz) uv.setXY(i, -z, x);
    else uv.setXY(i, x, y);
  }
  uv.needsUpdate = true;
  const idx = geo.index.array;
  const paint = [];
  const plain = [];
  for (let i = 0; i < idx.length; i += 3) {
    c.setRGB(col.getX(idx[i]), col.getY(idx[i]), col.getZ(idx[i])).getHSL(hsl, THREE.SRGBColorSpace);
    (hsl.l >= 0.125 ? paint : plain).push(idx[i], idx[i + 1], idx[i + 2]);
  }
  geo.setIndex([...paint, ...plain]);
  geo.clearGroups();
  geo.addGroup(0, paint.length, 0);
  geo.addGroup(paint.length, plain.length, 1);
}

export function applySkin(model, weapon, id = skinOf(weapon)) {
  model.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.color) return;
    if (id === 'none') {
      o.material = VC_MAT;
      return;
    }
    prepare(o.geometry);
    o.material = [skinMaterial(id), VC_MAT];
  });
}
