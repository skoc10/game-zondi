// Araç hasarı ve tamir parçaları. Saf kurallar (test edilir).
// repair: takılınca aracın sağlamlığına eklenen oran
export const PARTS = {
  plate: { name: 'Kaporta parçası', desc: 'Küçük hasarı kapatır', color: '#90a4ae', repair: 0.2 },
  tire: { name: 'Yedek tekerlek', desc: 'Orta hasar için', color: '#3a3a3a', repair: 0.3 },
  battery: { name: 'Akü', desc: 'Aracı canlandırır', color: '#43a047', repair: 0.4 },
  engine: { name: 'Motor', desc: 'Ağır hasarı onarır', color: '#ff7043', repair: 0.7 },
};
export const PART_IDS = Object.keys(PARTS);
export const PARTS_MAX = 6; // toplam taşınabilen parça
export const REPAIR_TIME = 2; // sn, parça başına
// Haritada hasarlı duran araçlar: VEHICLE_SPOTS sırası → sağlamlık oranı
export const DAMAGED_SPOTS = { 2: 0.3, 3: 0.5 };

const SLOWEST = 0.35;
// Hava araçları bu orandan yavaşlamaz: uçak kalkabilmeli ve havada kalabilmeli
const SLOWEST_AIR = 0.7;

// Hasar arttıkça hız düzgün biçimde düşer: sağlamken 1, patlamak üzereyken en düşük
export function speedFactor(health, air = false) {
  const low = air ? SLOWEST_AIR : SLOWEST;
  return low + (1 - low) * Math.max(0, Math.min(1, health));
}

// Aracın hasarlı haldeki sürüş değerleri
export function damagedSpec(spec, health) {
  const k = speedFactor(health, spec.kind !== 'ground');
  if (k >= 1) return spec;
  const out = { ...spec, maxSpeed: spec.maxSpeed * k, accel: spec.accel * k };
  if (spec.reverse) out.reverse = spec.reverse * k;
  return out;
}

export function emptyParts() {
  return Object.fromEntries(PART_IDS.map((id) => [id, 0]));
}

export function partCount(parts) {
  return PART_IDS.reduce((n, id) => n + parts[id], 0);
}

export function sanitizeParts(data) {
  const out = emptyParts();
  let room = PARTS_MAX;
  for (const id of PART_IDS) {
    const n = data && Number.isFinite(data[id]) ? Math.max(0, Math.floor(data[id])) : 0;
    out[id] = Math.min(room, n);
    room -= out[id];
  }
  return out;
}

// Takılacak parça: hasarı tek başına kapatan en küçüğü, yoksa eldekilerin en büyüğü
export function choosePart(parts, health) {
  const missing = 1 - health;
  const owned = PART_IDS.filter((id) => parts[id] > 0).sort((a, b) => PARTS[a].repair - PARTS[b].repair);
  if (missing < 0.01 || !owned.length) return null;
  return owned.find((id) => PARTS[id].repair >= missing - 1e-9) || owned[owned.length - 1];
}
