import { mulberry32 } from '../core/math.js';

// Rastgele harita: her bölge (köy, benzinlik, çiftlik, üs, pist, tesis, roket üssü,
// kamp, evler, göl) önce özgün yerinde kurulur, sonra bütün halinde rastgele yere taşınır.
// Tohum 0 → özgün harita (testler için).

// Özgün dikdörtgenler [minX, minZ, maxX, maxZ] ve yolun bağlandığı kapı noktası
export const SITES = [
  { id: 'runway', rect: [56, -96, 222, -64], door: [56, -80] },
  { id: 'facility', rect: [96, 92, 208, 194], door: [100, 120], levels: [1, 2, 3, 4, 5] },
  // Tesis patladıktan sonraki bölümde gizli DNA laboratuvarları
  { id: 'lab1', rect: [98, 96, 126, 120], door: [98, 108], levels: [6] },
  { id: 'lab2', rect: [160, 100, 188, 124], door: [160, 112], levels: [6] },
  { id: 'lab3', rect: [130, 160, 158, 184], door: [130, 172], levels: [6] },
  { id: 'launch', rect: [-208, -208, -94, -126], door: [-96, -150] },
  { id: 'base', rect: [99, -201, 201, -99], door: [101, -150] },
  { id: 'village', rect: [-200, -38, -100, 48], door: [-100, 20], street: [[-100, 20], [-196, 20]] },
  { id: 'safe', rect: [-24, 146, 26, 196], door: [1, 148] },
  { id: 'lake', rect: [-120, 82, -62, 128], door: [-64, 105], levels: [1, 5] },
  { id: 'farm', rect: [-80, 22, -30, 64], door: [-32, 42] },
  { id: 'gas', rect: [2, -62, 46, -30], door: [4, -45] },
  { id: 'start', rect: [-14, -14, 14, 14], door: [0, 12] },
  { id: 'house1', rect: [-71, -81, -49, -59], door: [-48, -70] },
  { id: 'house2', rect: [-49, -39, -27, -17], door: [-26, -28] },
  { id: 'house3', rect: [37, 21, 59, 43], door: [36, 32] },
  { id: 'house4', rect: [60, -23, 82, -1], door: [59, -12] },
  { id: 'house5', rect: [-25, 71, -15, 81], door: [-20, 82] },
  // Gezilebilen yapılar (places.js). Sonda durur: eski kayıtlardaki bölgeler yerinden oynamaz
  { id: 'hospital', rect: [-51, -126, -25, -104], door: [-38, -105] },
  { id: 'police', rect: [33, -122, 55, -103], door: [44, -104] },
  { id: 'market', rect: [-175, 89, -149, 111], door: [-162, 110] },
  { id: 'garage', rect: [123, 29, 147, 48], door: [135, 47] },
  { id: 'radio', rect: [139, -36, 161, -16], door: [146, -17] },
  { id: 'fire', rect: [33, 148, 57, 169], door: [45, 168] },
];

const LIMIT = 214;
const GAP = 12;

let current = null; // { seed, offsets: {id: {dx, dz}}, rects: {id: [..]} }

const inRect = (r, x, z, m = 0) => x >= r[0] - m && x <= r[2] + m && z >= r[1] - m && z <= r[3] + m;
const overlap = (a, b, m) => a[0] - m < b[2] && a[2] + m > b[0] && a[1] - m < b[3] && a[3] + m > b[1];

// Bölgeleri çakışmadan rastgele yerleştir
export function generateLayout(seed, level = 1) {
  const sites = SITES.filter((s) => !s.levels || s.levels.includes(level));
  const offsets = {};
  const rects = {};
  if (!seed) {
    for (const s of sites) {
      offsets[s.id] = { dx: 0, dz: 0 };
      rects[s.id] = s.rect.slice();
    }
    return { seed: 0, level, offsets, rects };
  }
  const rng = mulberry32(seed);
  const placed = [];
  for (const s of sites) {
    const [x0, z0, x1, z1] = s.rect;
    const w = x1 - x0;
    const d = z1 - z0;
    let best = null;
    for (let gap = GAP; gap >= 2 && !best; gap -= 5) {
      for (let k = 0; k < 400; k++) {
        const nx = -LIMIT + rng() * (2 * LIMIT - w);
        const nz = -LIMIT + rng() * (2 * LIMIT - d);
        const r = [nx, nz, nx + w, nz + d];
        if (placed.some((p) => overlap(p, r, gap))) continue;
        best = r;
        break;
      }
    }
    // Yer kalmadıysa özgün yerinde kalır
    const r = best || s.rect.slice();
    placed.push(r);
    rects[s.id] = r;
    offsets[s.id] = { dx: r[0] - x0, dz: r[1] - z0 };
  }
  return { seed, level, offsets, rects };
}

export function setLayout(layout) {
  current = layout;
}

export function getLayout() {
  return current;
}

// Özgün koordinattaki bir noktanın ait olduğu bölge
export function siteAt(x, z) {
  if (!current) return null;
  for (const s of SITES) if (current.offsets[s.id] && inRect(s.rect, x, z)) return s;
  return null;
}

// Özgün koordinatı yeni haritaya taşı (bölge dışındaysa aynı kalır)
export function shiftPoint(x, z) {
  const s = siteAt(x, z);
  if (!s) return [x, z];
  const o = current.offsets[s.id];
  return [x + o.dx, z + o.dz];
}

export function offsetAt(x, z) {
  const s = siteAt(x, z);
  return s ? current.offsets[s.id] : null;
}

// Yeni yerdeki bölgelerin dikdörtgenleri
export function newRects() {
  return current ? Object.values(current.rects) : [];
}

export function insideNewSite(x, z, m = 1) {
  return newRects().some((r) => inRect(r, x, z, m));
}

// Yeni kapı noktaları ve köy caddesi
export function siteDoors() {
  const out = [];
  for (const s of SITES) {
    const o = current && current.offsets[s.id];
    if (!o) continue;
    out.push({ id: s.id, x: s.door[0] + o.dx, z: s.door[1] + o.dz, rect: current.rects[s.id] });
  }
  return out;
}

export function streets() {
  const out = [];
  for (const s of SITES) {
    const o = current && current.offsets[s.id];
    if (!o || !s.street) continue;
    out.push(s.street.map(([x, z]) => [x + o.dx, z + o.dz]));
  }
  return out;
}

// Kapılar arası yol ağı: başlangıçtan en kısa ağaç (Prim), her bağlantı L biçiminde;
// L'nin dönüşü diğer bölgeleri en az kesecek şekilde seçilir
export function roadPlan() {
  const doors = siteDoors();
  if (!doors.length) return [];
  const start = doors.find((d) => d.id === 'start') || doors[0];
  const inTree = [start];
  const rest = doors.filter((d) => d !== start);
  const segs = [];
  const crosses = (x1, z1, x2, z2, skip) => doors.filter((d) => !skip.includes(d.id) && overlap(d.rect, [Math.min(x1, x2), Math.min(z1, z2), Math.max(x1, x2), Math.max(z1, z2)], 2)).length;
  while (rest.length) {
    let bi = 0;
    let bj = 0;
    let bd = Infinity;
    rest.forEach((r, i) => inTree.forEach((t, j) => {
      const d = Math.abs(r.x - t.x) + Math.abs(r.z - t.z);
      if (d < bd) {
        bd = d;
        bi = i;
        bj = j;
      }
    }));
    const a = inTree[bj];
    const b = rest.splice(bi, 1)[0];
    const skip = [a.id, b.id];
    // Önce x sonra z mi, önce z sonra x mi?
    const c1 = crosses(a.x, a.z, b.x, a.z, skip) + crosses(b.x, a.z, b.x, b.z, skip);
    const c2 = crosses(a.x, a.z, a.x, b.z, skip) + crosses(a.x, b.z, b.x, b.z, skip);
    if (c1 <= c2) segs.push([a.x, a.z, b.x, a.z], [b.x, a.z, b.x, b.z]);
    else segs.push([a.x, a.z, a.x, b.z], [a.x, b.z, b.x, b.z]);
    inTree.push(b);
  }
  for (const st of streets()) for (let i = 0; i < st.length - 1; i++) segs.push([...st[i], ...st[i + 1]]);
  return segs.filter(([x1, z1, x2, z2]) => Math.abs(x2 - x1) + Math.abs(z2 - z1) > 1);
}
