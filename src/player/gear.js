// Giyilebilir ekipman: kafa, üst, alt, ayakkabı. Saf kurallar (test edilir).
// dr: hasar azaltma (oran), speed: yürüme/koşu hız çarpanı eki, stamina: dayanıklılık dolum eki
export const GEAR_SLOTS = ['head', 'top', 'bottom', 'shoes'];
export const SLOT_NAMES = { head: 'Kafa', top: 'Üst', bottom: 'Alt', shoes: 'Ayakkabı' };

export const GEAR = {
  headlamp: { slot: 'head', name: 'Kafa feneri', desc: 'Başından geniş ışık; eller serbest', color: '#ffd54f', dr: 0, headlamp: true },
  cone: { slot: 'head', name: 'Trafik hunisi', desc: 'Kafana geçir. Biraz korur, çok komik', color: '#ff6f00', dr: 0.05 },
  bucket: { slot: 'head', name: 'Kova', desc: 'İyi korur ama görüşü daraltır', color: '#8e9aa3', dr: 0.12, speed: -0.03, vision: 0.35 },
  helmet: { slot: 'head', name: 'Asker kaskı', desc: 'Sağlam koruma', color: '#556b2f', dr: 0.14 },
  hoodie: { slot: 'top', name: 'Kapüşonlu', desc: 'Rahat: dayanıklılık hızlı dolar', color: '#5c6bc0', dr: 0.03, stamina: 0.2 },
  leather: { slot: 'top', name: 'Deri ceket', desc: 'Isırıklara karşı iyi', color: '#5d4037', dr: 0.1 },
  military: { slot: 'top', name: 'Askeri ceket', desc: 'En iyi üst koruma', color: '#4b5320', dr: 0.15, speed: -0.02 },
  jeans: { slot: 'bottom', name: 'Kot pantolon', desc: 'Dayanıklı kumaş', color: '#3f51b5', dr: 0.04 },
  cargo: { slot: 'bottom', name: 'Kargo pantolon', desc: 'Rahat ve hafif', color: '#8d7b5a', dr: 0.04, speed: 0.03 },
  armyPants: { slot: 'bottom', name: 'Askeri pantolon', desc: 'Sağlam koruma', color: '#4b5320', dr: 0.08 },
  sneakers: { slot: 'shoes', name: 'Spor ayakkabı', desc: 'Daha hızlı koşu', color: '#eceff1', speed: 0.1, stamina: 0.15 },
  boots: { slot: 'shoes', name: 'Bot', desc: 'Sağlam ve hızlı', color: '#4e342e', dr: 0.04, speed: 0.04 },
  armyBoots: { slot: 'shoes', name: 'Askeri bot', desc: 'Koruma ve hız', color: '#33302a', dr: 0.06, speed: 0.06 },
};

export const BAG_MAX = 8;
export const DR_CAP = 0.4;

// Fener seviyeleri: menzil (m), koni açısı (rad), gece gücü
export const FLASH_LEVELS = {
  1: { name: 'Fener', range: 48, angle: 0.42, power: 70 },
  2: { name: 'Güçlü fener', range: 74, angle: 0.47, power: 115 },
  3: { name: 'Projektör fener', range: 100, angle: 0.53, power: 165 },
};

export function emptyGear() {
  return { equipped: { head: null, top: null, bottom: null, shoes: null }, bag: [] };
}

// Kuşanılan ekipmanın toplam etkisi
export function gearStats(equipped) {
  let dr = 0;
  let speed = 0;
  let stamina = 0;
  let headlamp = false;
  let vision = 0;
  for (const slot of GEAR_SLOTS) {
    const g = GEAR[equipped[slot]];
    if (!g) continue;
    dr += g.dr || 0;
    speed += g.speed || 0;
    stamina += g.stamina || 0;
    vision = Math.max(vision, g.vision || 0);
    if (g.headlamp) headlamp = true;
  }
  return { dr: Math.min(DR_CAP, dr), speed, stamina, headlamp, vision };
}

// Çantadaki bir eşyayı kuşan: yuvadaki eski eşya çantaya döner
export function equip(gear, bagIndex) {
  const id = gear.bag[bagIndex];
  const g = GEAR[id];
  if (!g) return gear;
  const bag = gear.bag.slice();
  bag.splice(bagIndex, 1);
  const old = gear.equipped[g.slot];
  if (old) bag.push(old);
  return { equipped: { ...gear.equipped, [g.slot]: id }, bag };
}

export function unequip(gear, slot) {
  const id = gear.equipped[slot];
  if (!id || gear.bag.length >= BAG_MAX) return gear;
  return { equipped: { ...gear.equipped, [slot]: null }, bag: [...gear.bag, id] };
}

export function dropFromBag(gear, bagIndex) {
  const bag = gear.bag.slice();
  const [id] = bag.splice(bagIndex, 1);
  return { gear: { ...gear, bag }, dropped: id || null };
}

// Yerden alınan eşya: yuva boşsa hemen kuşanılır, değilse çantaya girer
export function pickUpGear(gear, id) {
  const g = GEAR[id];
  if (!g) return { gear, result: 'invalid' };
  if (!gear.equipped[g.slot]) return { gear: { ...gear, equipped: { ...gear.equipped, [g.slot]: id } }, result: 'equipped' };
  if (gear.bag.length >= BAG_MAX) return { gear, result: 'full' };
  return { gear: { ...gear, bag: [...gear.bag, id] }, result: 'bag' };
}

export function sanitizeGear(data) {
  const out = emptyGear();
  if (!data || typeof data !== 'object') return out;
  for (const slot of GEAR_SLOTS) {
    const id = data.equipped && data.equipped[slot];
    if (GEAR[id] && GEAR[id].slot === slot) out.equipped[slot] = id;
  }
  if (Array.isArray(data.bag)) out.bag = data.bag.filter((id) => GEAR[id]).slice(0, BAG_MAX);
  return out;
}
