// Silah ve eşya tablosu: yeni silah eklemek = yeni satır.
export const WEAPONS = {
  crowbar: { name: 'Levye', kind: 'melee', damage: 30, interval: 0.5, range: 2.5 },
  // Hızlı; fark etmemiş zombiye arkadan vurunca 'backstab' katı hasar
  knife: { name: 'Bıçak', kind: 'melee', damage: 26, interval: 0.26, range: 2.1, backstab: 4 },
  // Ağaç, çit, duvar, eşya, araç: her şeyi kırar
  axe: { name: 'Balta', kind: 'melee', damage: 80, interval: 0.75, range: 2.8, breaks: true },
  // Dürbünlüler: zoom = dürbün görüş açısı, dürbünsüz çok saçar; bossCap: patrona tek mermide en fazla hasar
  sniper: {
    name: 'Sniper', kind: 'hitscan', damage: 120, pellets: 1, interval: 0.75, auto: false,
    mag: 8, maxReserve: 40, spread: 0.12, reload: 1.9, recoil: 0.07, range: 260, sound: 'sniper', zoom: 20, pierce: 1, bossCap: 50,
  },
  awm: {
    name: 'AWM', kind: 'hitscan', damage: 320, pellets: 1, interval: 1.35, auto: false,
    mag: 5, maxReserve: 25, spread: 0.16, reload: 2.4, recoil: 0.12, range: 320, sound: 'awm', zoom: 12, pierce: 3, bossCap: 75,
  },
  pistol: {
    name: 'Tabanca', kind: 'hitscan', damage: 30, pellets: 1, interval: 0.2, auto: false,
    mag: 12, maxReserve: 96, spread: 0.01, reload: 1.1, recoil: 0.03, range: 120, sound: 'pistol',
  },
  shotgun: {
    name: 'Pompalı', kind: 'hitscan', damage: 7.5, pellets: 9, interval: 0.85, auto: false,
    mag: 6, maxReserve: 36, spread: 0.075, reload: 1.9, recoil: 0.09, range: 40, falloff: 14, sound: 'shotgun',
  },
  smg: {
    name: 'Makineli', kind: 'hitscan', damage: 30, pellets: 1, interval: 0.11, auto: true,
    mag: 30, maxReserve: 180, spread: 0.022, reload: 1.6, recoil: 0.018, range: 100, sound: 'smg',
  },
  rocket: {
    name: 'Roketatar', kind: 'rocket', damage: 190, radius: 6.5, interval: 1.0, auto: false,
    mag: 1, maxReserve: 8, reload: 1.7, recoil: 0.12, speed: 34, sound: 'rocket',
  },
  // Bilim insanlarından ve uzaylılardan düşen enerji silahı
  laser: {
    name: 'Lazer', kind: 'hitscan', damage: 30, pellets: 1, interval: 0.13, auto: true,
    mag: 24, maxReserve: 144, spread: 0.006, reload: 1.2, recoil: 0.008, range: 160, sound: 'laser', tracer: '#ff1744',
  },
  deagle: {
    name: 'Deagle', kind: 'hitscan', damage: 68, pellets: 1, interval: 0.36, auto: false,
    mag: 7, maxReserve: 49, spread: 0.014, reload: 1.3, recoil: 0.06, range: 130, sound: 'deagle', bossCap: 50,
  },
  ak47: {
    name: 'AK-47', kind: 'hitscan', damage: 38, pellets: 1, interval: 0.125, auto: true,
    mag: 30, maxReserve: 150, spread: 0.024, reload: 1.8, recoil: 0.026, range: 140, sound: 'ak47',
  },
  m4: {
    name: 'M4', kind: 'hitscan', damage: 31, pellets: 1, interval: 0.1, auto: true,
    mag: 30, maxReserve: 180, spread: 0.013, reload: 1.6, recoil: 0.014, range: 160, sound: 'm4',
  },
  lmg: {
    name: 'Ağır Makineli', kind: 'hitscan', damage: 30, pellets: 1, interval: 0.085, auto: true,
    mag: 100, maxReserve: 200, spread: 0.034, reload: 3.4, recoil: 0.018, range: 140, sound: 'lmg',
  },
  // silent: susturucu olmadan da neredeyse sessiz
  crossbow: {
    name: 'Arbalet', kind: 'hitscan', damage: 135, pellets: 1, interval: 0.5, auto: false,
    mag: 1, maxReserve: 20, spread: 0.006, reload: 1.25, recoil: 0.02, range: 110, sound: 'crossbow', tracer: '#d7ccc8', silent: true, bossCap: 80,
  },
  // Kavisli bomba atar, çarpınca patlar
  launcher: {
    name: 'Bombaatar', kind: 'launch', damage: 150, radius: 5.5, interval: 0.75, auto: false,
    mag: 6, maxReserve: 18, reload: 2.6, recoil: 0.08, speed: 27, sound: 'launcher',
  },
  throwable: { name: 'Fırlatılabilir', kind: 'throw' },
  tnt: { name: 'TNT', kind: 'place', fuse: 3, radius: 8.5, damage: 270, max: 5 },
  c4: { name: 'C4', kind: 'c4', radius: 7, damage: 240, max: 5 },
};

export const GUNS = ['pistol', 'shotgun', 'smg', 'rocket', 'laser', 'sniper', 'awm', 'deagle', 'ak47', 'm4', 'lmg', 'crossbow', 'launcher'];
export const MELEE = ['crowbar', 'knife', 'axe'];

// Eşya çubuğu sırası. Kayıtlar sıra numarası tutar: yenileri hep sona ekle.
export const SLOTS = ['crowbar', 'pistol', 'shotgun', 'smg', 'rocket', 'throwable', 'tnt', 'c4', 'laser', 'sniper', 'awm', 'knife', 'axe', 'deagle', 'ak47', 'm4', 'lmg', 'crossbow', 'launcher'];

// Sayı tuşları: aynı tuşa tekrar basınca gruptaki sıradaki silah gelir
export const KEY_GROUPS = [
  ['crowbar', 'knife', 'axe'], ['pistol', 'deagle'], ['shotgun'], ['smg', 'ak47', 'm4', 'lmg'], ['rocket', 'launcher'], ['throwable'], ['tnt'], ['c4'], ['laser'], ['sniper', 'awm', 'crossbow'],
];
export const keyOf = (id) => (KEY_GROUPS.findIndex((g) => g.includes(id)) + 1) % 10;

export const THROWABLES = {
  grenade: { name: 'Bomba', fuse: 2.2, radius: 6, damage: 170, max: 6, impact: false },
  head: { name: 'Zombi Kafası', fuse: 0, radius: 5.5, damage: 180, max: 4, impact: true },
};

export const ITEM_MAX = { grenade: 6, head: 4, tnt: 5, c4: 5 };

// Zombiden düşen silahın içindeki mermi [min, max]
export const DROP_AMMO = { pistol: [8, 16], shotgun: [4, 9], smg: [18, 36], rocket: [1, 3], laser: [14, 24], sniper: [6, 12], awm: [4, 7], deagle: [6, 12], ak47: [16, 32], m4: [18, 36], lmg: [40, 80], crossbow: [3, 6], launcher: [2, 5] };

// Mermi kutusundan gelen miktar
export const BOX_AMMO = { pistol: 16, shotgun: 8, smg: 40, rocket: 2, laser: 20, sniper: 8, awm: 5, deagle: 14, ak47: 30, m4: 30, lmg: 50, crossbow: 5, launcher: 4 };

// Her silahın kendi mermisi: başka silaha takılmaz. color: kutu, tip: mermi ucu, size: [en, boy]
export const AMMO = {
  pistol: { name: '9 mm mermi', color: '#546e7a', tip: '#ffb300', size: [0.035, 0.09] },
  deagle: { name: '.50 mermi', color: '#8d6e63', tip: '#ffe082', size: [0.05, 0.12] },
  shotgun: { name: 'Fişek', color: '#b71c1c', tip: '#ff5252', size: [0.06, 0.13] },
  smg: { name: '.45 mermi', color: '#37474f', tip: '#d7a86e', size: [0.045, 0.09] },
  ak47: { name: '7.62 mm mermi', color: '#6d4c41', tip: '#e07b39', size: [0.04, 0.17] },
  m4: { name: '5.56 mm mermi', color: '#33691e', tip: '#aed581', size: [0.032, 0.16] },
  lmg: { name: 'Şerit mermi', color: '#4b5320', tip: '#ffd54f', size: [0.04, 0.17] },
  sniper: { name: '.308 mermi', color: '#5d6d3a', tip: '#cfd8dc', size: [0.045, 0.2] },
  awm: { name: '.338 mermi', color: '#1b5e20', tip: '#ff8a65', size: [0.055, 0.24] },
  rocket: { name: 'Roket', color: '#455a64', tip: '#e53935', size: [0.09, 0.24] },
  launcher: { name: '40 mm bomba', color: '#827717', tip: '#c0ca33', size: [0.09, 0.14] },
  laser: { name: 'Enerji pili', color: '#263238', tip: '#ff1744', size: [0.07, 0.12] },
  crossbow: { name: 'Ok', color: '#4e342e', tip: '#eceff1', size: [0.02, 0.3] },
};
