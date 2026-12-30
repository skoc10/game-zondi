// Silah sesi kuralları (saf, test edilir): her silahın sesi belli bir uzaklıktan duyulur.
// Susturucu sesi birkaç metreye indirir, karşılığında mermi biraz zayıflar.
export const SILENCEABLE = ['pistol', 'shotgun', 'smg', 'sniper', 'awm', 'deagle', 'ak47', 'm4'];
export const NOISE = { pistol: 45, shotgun: 58, smg: 50, rocket: 45, laser: 24, sniper: 75, awm: 90, deagle: 58, ak47: 60, m4: 55, lmg: 65, crossbow: 8, launcher: 35 };
export const SILENCED_NOISE = 6;
export const SILENCED_DAMAGE = 0.85;

// Bir sesi en çok bu kadar zombi merak edip gelir
export const HEAR_CAP = 12;

export const canSilence = (id) => SILENCEABLE.includes(id);

export function noiseRadius(id, silenced) {
  return silenced && canSilence(id) ? SILENCED_NOISE : NOISE[id] || 0;
}

// Çok yakındaki zombi oyuncuyu hemen fark eder, uzaktaki sesin geldiği yere bakmaya gider
export function hearing(dist, radius) {
  if (dist >= radius) return null;
  return dist < radius * 0.4 ? 'notice' : 'investigate';
}

export function sanitizeSilenced(raw) {
  const out = {};
  if (raw && typeof raw === 'object') for (const id of SILENCEABLE) if (raw[id] === true) out[id] = true;
  return out;
}
