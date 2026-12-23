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
  throwable: { name: 'Fırlatılabilir', kind: 'throw' },
  tnt: { name: 'TNT', kind: 'place', fuse: 3, radius: 8.5, damage: 270, max: 5 },
  c4: { name: 'C4', kind: 'c4', radius: 7, damage: 240, max: 5 },
};

export const GUNS = ['pistol', 'shotgun', 'smg', 'rocket', 'laser', 'sniper', 'awm'];
export const MELEE = ['crowbar', 'knife', 'axe'];

// Eşya çubuğu sırası. Kayıtlar sıra numarası tutar: yenileri hep sona ekle.
export const SLOTS = ['crowbar', 'pistol', 'shotgun', 'smg', 'rocket', 'throwable', 'tnt', 'c4', 'laser', 'sniper', 'awm', 'knife', 'axe'];

// Sayı tuşları: aynı tuşa tekrar basınca gruptaki sıradaki silah gelir
export const KEY_GROUPS = [
  ['crowbar', 'knife', 'axe'], ['pistol'], ['shotgun'], ['smg'], ['rocket'], ['throwable'], ['tnt'], ['c4'], ['laser'], ['sniper', 'awm'],
];
export const keyOf = (id) => (KEY_GROUPS.findIndex((g) => g.includes(id)) + 1) % 10;

export const THROWABLES = {
  grenade: { name: 'Bomba', fuse: 2.2, radius: 6, damage: 170, max: 6, impact: false },
  head: { name: 'Zombi Kafası', fuse: 0, radius: 5.5, damage: 180, max: 4, impact: true },
};

export const ITEM_MAX = { grenade: 6, head: 4, tnt: 5, c4: 5 };

// Zombiden düşen silahın içindeki mermi [min, max]
export const DROP_AMMO = { pistol: [8, 16], shotgun: [4, 9], smg: [18, 36], rocket: [1, 3], laser: [14, 24], sniper: [6, 12], awm: [4, 7] };

// Mermi kutusundan gelen miktar
export const BOX_AMMO = { pistol: 16, shotgun: 8, smg: 40, rocket: 2, laser: 20, sniper: 8, awm: 5 };
