import { HIT } from '../core/combat.js';

// Zombi türleri tablosu. Zombiler yeşil (özel haller kendi renginde), kafaları dikdörtgen kutu.
// bodyHits/headHits: tabanca/levye ile kaç vuruşta öldüğü. Can = bodyHits × HIT.
// Kask ve yelek ayrıca birer vuruş yutar.
export const ZOMBIE_TYPES = {
  small: {
    name: 'Küçük', bodyHits: 1, headHits: 1, speed: 5.0, scale: 0.62, damage: 6, attackRate: 0.7,
    skin: '#9ccc65', cloth: '#558b2f', pants: '#33691e', pitch: 1.7,
  },
  normal: {
    name: 'Normal', bodyHits: 2, headHits: 1, speed: 2.8, scale: 1, damage: 11, attackRate: 1.0,
    skin: '#6aa84f', cloth: '#38761d', pants: '#274e13', pitch: 1,
  },
  big: {
    name: 'Büyük', bodyHits: 3, headHits: 2, speed: 1.9, scale: 1.8, damage: 26, attackRate: 1.5, knockback: 11,
    skin: '#4b7f32', cloth: '#2e5a1c', pants: '#1b3a10', pitch: 0.55,
  },
  gunner: {
    name: 'Silahlı', bodyHits: 2, headHits: 1, speed: 2.6, scale: 1, damage: 9, attackRate: 1.0, ranged: true,
    skin: '#7cb342', cloth: '#3d5c1f', pants: '#2a3f14', pitch: 0.9,
  },
  armored: {
    name: 'Zırhlı', bodyHits: 2, headHits: 1, armor: HIT, helmet: HIT, speed: 2.5, scale: 1.05, damage: 12, attackRate: 1.0,
    skin: '#689f38', cloth: '#2e4d14', pants: '#1f3a0d', pitch: 0.8,
  },
  soldier: {
    name: 'Asker', bodyHits: 2, headHits: 1, armor: HIT, helmet: HIT, speed: 2.7, scale: 1.05, damage: 12, attackRate: 1.0, ranged: true,
    skin: '#7cb342', cloth: '#5b6b3a', pants: '#4a5530', pitch: 0.85, gear: '#3f4a22',
  },
  // 3. bölüm: çılgın bilim insanları (yeşil değil; zombiler onlara saldırmaz)
  scientist: {
    name: 'Bilim insanı', bodyHits: 2, headHits: 1, speed: 3.0, scale: 1, damage: 8, attackRate: 1.0, ranged: true, human: true,
    skin: '#f1c27d', cloth: '#eceff1', pants: '#37474f', pitch: 1, gear: '#263238',
  },
  chemist: {
    name: 'Kimyager', bodyHits: 2, headHits: 1, speed: 2.8, scale: 1, damage: 8, attackRate: 1.0, ranged: true, human: true,
    skin: '#e0ac69', cloth: '#c5e1a5', pants: '#37474f', pitch: 1, gear: '#263238',
  },
  drKaos: {
    name: 'Dr. Kaos', bodyHits: 8, headHits: 4, speed: 2.1, scale: 1.2, damage: 15, attackRate: 1.0, ranged: true, human: true, boss: true,
    skin: '#f1c27d', cloth: '#fafafa', pants: '#4a148c', pitch: 0.8, gear: '#6a1b9a',
  },
  // 4. bölüm: uzay istasyonunu ele geçiren uzaylılar (mor/camgöbeği, yeşil değil)
  alien: {
    name: 'Uzaylı', bodyHits: 2, headHits: 1, speed: 3.4, scale: 1.05, damage: 10, attackRate: 0.9, ranged: true, alien: true,
    skin: '#7e57c2', cloth: '#311b92', pants: '#1a237e', pitch: 2.2, gear: '#00e5ff',
  },
  alienDrone: {
    name: 'Uzaylı drone', bodyHits: 1, headHits: 1, speed: 5.5, scale: 0.75, damage: 0, attackRate: 1.0, exploder: true, alien: true, flying: true, blast: { radius: 4, damage: 38 },
    skin: '#26c6da', cloth: '#006064', pants: '#004d40', pitch: 2.6, gear: '#ff4081',
  },
  alienQueen: {
    name: 'Uzaylı Kraliçe', bodyHits: 15, headHits: 6, speed: 2.0, scale: 2.3, damage: 30, attackRate: 1.3, ranged: true, alien: true, boss: true, knockback: 12,
    skin: '#ab47bc', cloth: '#4a148c', pants: '#311b92', pitch: 0.7, gear: '#ff4081',
  },
  // Kafasına kova geçirmiş, elinde kürek: kova iki kafa vuruşu yutar, kürek geri iter
  bucket: {
    name: 'Kovalı', bodyHits: 2, headHits: 1, helmet: HIT * 2, headgear: 'bucket', tool: 'shovel', speed: 2.6, scale: 1.05, damage: 16, attackRate: 1.2, knockback: 7,
    skin: '#6f9e4f', cloth: '#5d4037', pants: '#3e3a32', pitch: 0.9,
  },
  // Kafasında trafik hunisi: bir kafa vuruşu yutar
  cone: {
    name: 'Hunili', bodyHits: 2, headHits: 1, helmet: HIT, headgear: 'cone', speed: 3.0, scale: 1, damage: 11, attackRate: 1.0,
    skin: '#78a95a', cloth: '#455a64', pants: '#2f3b52', pitch: 1.05,
  },
  // Bacaksız: yerde sürünür, alçakta; yavaş ama fark etmesi zor
  crawler: {
    name: 'Sürünen', bodyHits: 1, headHits: 1, speed: 1.5, scale: 1, damage: 9, attackRate: 0.9, crawler: true,
    skin: '#5f8f45', cloth: '#4e5d6c', pants: '#2b2b2b', pitch: 1.2,
  },
  // Kolsuz: ısırarak saldırır, daha hızlı yürür
  armless: {
    name: 'Kolsuz', bodyHits: 2, headHits: 1, speed: 3.4, scale: 1, damage: 10, attackRate: 0.8, armless: true,
    skin: '#72a352', cloth: '#7a5c2e', pants: '#3e3a32', pitch: 1.1,
  },
  // ---- Yeni zombi halleri (3. bölümden sonra ortaya çıkar) ----
  // Demir: çelik levha kaplı, çok yavaş. Yelek ve kask ikişer vuruş yutar; patlayıcı en iyisi
  iron: {
    name: 'Demir', bodyHits: 2, headHits: 1, armor: HIT * 2, helmet: HIT * 2, look: 'iron', eyes: '#ff9100', speed: 1.7, scale: 1.2, damage: 18, attackRate: 1.4, knockback: 8,
    skin: '#90a4ae', cloth: '#607d8b', pants: '#37474f', pitch: 0.6, gear: '#78909c',
  },
  // Buzlu: vurunca üşütür, kısa süre yavaşlatır
  ice: {
    name: 'Buzlu', bodyHits: 2, headHits: 1, look: 'ice', eyes: '#ffffff', chill: 2.5, speed: 2.4, scale: 1.05, damage: 8, attackRate: 1.1,
    skin: '#81d4fa', cloth: '#4fc3f7', pants: '#0277bd', pitch: 1.2,
  },
  // Ateşli: hızlı koşar, vurunca kısa süre yakar
  fire: {
    name: 'Ateşli', bodyHits: 1, headHits: 1, look: 'fire', eyes: '#ffee58', burn: 2.5, speed: 3.9, scale: 0.95, damage: 7, attackRate: 1.0,
    skin: '#ff8a50', cloth: '#bf360c', pants: '#4e2a1e', pitch: 1.4,
  },
  // Elektrikli: birkaç adım öteden kıvılcım atar
  volt: {
    name: 'Elektrikli', bodyHits: 2, headHits: 1, look: 'volt', eyes: '#fff176', weapon: 'zap', ranged: true, speed: 2.7, scale: 1, damage: 8, attackRate: 1.1,
    skin: '#d4e157', cloth: '#f9a825', pants: '#33331a', pitch: 1.5,
  },
  // Yaylı: ayaklarındaki yaylarla zıplaya zıplaya gelir
  spring: {
    name: 'Yaylı', bodyHits: 1, headHits: 1, look: 'spring', hop: 0.85, speed: 3.6, scale: 0.9, damage: 8, attackRate: 0.9,
    skin: '#80cbc4', cloth: '#ad1457', pants: '#4a148c', pitch: 1.6,
  },
  // Dr. Kaos'un yardımcıları: onun zombileşmiş klonları
  kaosKlon: {
    name: 'Kaos Klonu', bodyHits: 2, headHits: 1, look: 'kaos', eyes: '#ea80fc', weapon: 'cloneLaser', ranged: true, speed: 2.8, scale: 1.05, damage: 9, attackRate: 1.0,
    skin: '#8bc34a', cloth: '#eceff1', pants: '#4a148c', pitch: 0.9,
  },
  // Yeraltı laboratuvarının bekçisi: dev Kaos klonu
  devKaos: {
    name: 'Dev Kaos', bodyHits: 12, headHits: 6, look: 'kaos', eyes: '#ea80fc', weapon: 'flask', ranged: true, boss: true, speed: 1.9, scale: 2.2, damage: 20, attackRate: 1.6, knockback: 9,
    skin: '#7cb342', cloth: '#eceff1', pants: '#4a148c', pitch: 0.5,
  },
  // Ay'daki son klon: kendini yarı uzaylı yapmış
  kozmikKaos: {
    name: 'Kozmik Kaos', bodyHits: 12, headHits: 6, look: 'kaos', eyes: '#00e5ff', helmet: HIT * 2, gear: '#4dd0e1', weapon: 'cosmicLaser', ranged: true, boss: true, speed: 2.2, scale: 1.6, damage: 14, attackRate: 1.2, knockback: 7,
    skin: '#4db6ac', cloth: '#b39ddb', pants: '#1a237e', pitch: 0.7,
  },
  // ---- Ay'ın canlıları ----
  // passive: zararsız; vurulmaz, saldırmaz, sevilince hediye verir
  starfish: {
    name: 'Deniz yıldızı', creature: 'starfish', alien: true, passive: true, bodyHits: 1, headHits: 1, speed: 0.8, scale: 1, damage: 0, attackRate: 1,
    skin: '#ff8a65', cloth: '#ffcc80', pants: '#ff7043', pitch: 2.8, gear: '#ffcc80',
  },
  airworm: {
    name: 'Hava solucanı', creature: 'airworm', alien: true, passive: true, bodyHits: 1, headHits: 1, speed: 1.8, scale: 1, damage: 0, attackRate: 1,
    skin: '#f48fb1', cloth: '#f8bbd0', pants: '#ec407a', pitch: 3, gear: '#fff59d',
  },
  babyOctopus: {
    name: 'Yavru ahtapot', creature: 'octopus', alien: true, passive: true, bodyHits: 1, headHits: 1, speed: 1.3, scale: 0.7, damage: 0, attackRate: 1,
    skin: '#80deea', cloth: '#4dd0e1', pants: '#26c6da', pitch: 3, gear: '#e0f7fa',
  },
  scorpion: {
    name: 'Ay akrebi', creature: 'scorpion', alien: true, bodyHits: 2, headHits: 1, burn: 1.5, burnText: 'Akrep iğnesi! Biraz canın yanıyor', speed: 3.4, scale: 1.1, damage: 9, attackRate: 1.2,
    skin: '#7e57c2', cloth: '#4527a0', pants: '#311b92', pitch: 1.8, gear: '#ff5252',
  },
  // Ruh kemirgesi: hayalet gibi bir görünür bir kaybolur, dayanıklılığı kemirir
  soulGnawer: {
    name: 'Ruh kemirgesi', creature: 'ghost', alien: true, ghost: true, drain: 0.5, bodyHits: 2, headHits: 1, speed: 2.6, scale: 1, damage: 7, attackRate: 1.3,
    skin: '#e1f5fe', cloth: '#b3e5fc', pants: '#81d4fa', pitch: 2, gear: '#18ffff',
  },
  // Silikon ahtapot: Kaos'un kontrol ettiği dev; kurtarılınca dost olur
  siliconOctopus: {
    name: 'Silikon Ahtapot', creature: 'octopus', alien: true, boss: true, weapon: 'ink', ranged: true, bodyHits: 12, headHits: 6, speed: 1.5, scale: 2.6, damage: 20, attackRate: 1.6, knockback: 10,
    skin: '#26c6da', cloth: '#00acc1', pants: '#00838f', pitch: 0.6, gear: '#ff4081',
  },
  // Koca göbekli: yanına gelip patlar
  exploder: {
    name: 'Patlayan', bodyHits: 2, headHits: 1, speed: 3.2, scale: 1.0, damage: 0, attackRate: 1.0, exploder: true,
    skin: '#aed581', cloth: '#689f38', pants: '#33691e', pitch: 1.3,
  },
};

for (const t of Object.values(ZOMBIE_TYPES)) {
  t.hp = t.bodyHits * HIT;
  t.headMult = t.bodyHits / t.headHits;
}

// Silahlı zombilerin kullandığı silahlar (oyuncuya ateş)
export const GUNNER_WEAPONS = {
  pistol: { damage: 7, interval: [1.3, 2.1], burst: 1, range: 28, accuracy: 0.6 },
  shotgun: { damage: 16, interval: [1.9, 2.7], burst: 1, range: 13, accuracy: 0.75 },
  smg: { damage: 4, interval: [2.0, 2.8], burst: 5, burstGap: 0.1, range: 26, accuracy: 0.4 },
  deagle: { damage: 11, interval: [1.8, 2.6], burst: 1, range: 30, accuracy: 0.55 },
  ak47: { damage: 5, interval: [2.0, 2.9], burst: 4, burstGap: 0.13, range: 30, accuracy: 0.42 },
  m4: { damage: 4, interval: [1.9, 2.7], burst: 5, burstGap: 0.1, range: 32, accuracy: 0.45 },
  rocket: { damage: 0, interval: [4, 5.5], burst: 1, range: 38, rocket: true },
  laser: { damage: 8, interval: [0.9, 1.6], burst: 2, burstGap: 0.15, range: 34, accuracy: 0.55, laser: true },
  flask: { damage: 0, interval: [2.6, 3.8], burst: 1, range: 20, flask: true },
  alienLaser: { damage: 7, interval: [1.1, 1.8], burst: 2, burstGap: 0.14, range: 36, accuracy: 0.5, laser: true, color: '#e040fb' },
  queenLaser: { damage: 8, interval: [1.7, 2.4], burst: 4, burstGap: 0.1, range: 45, accuracy: 0.6, laser: true, color: '#ff4081' },
  bossLaser: { damage: 6, interval: [1.8, 2.6], burst: 3, burstGap: 0.18, range: 34, accuracy: 0.45, laser: true },
  cloneLaser: { damage: 6, interval: [1.8, 2.8], burst: 1, range: 26, accuracy: 0.5, laser: true, color: '#ea80fc' },
  cosmicLaser: { damage: 6, interval: [1.6, 2.4], burst: 3, burstGap: 0.18, range: 38, accuracy: 0.45, laser: true, color: '#00e5ff' },
  zap: { damage: 6, interval: [2.0, 3.0], burst: 1, range: 11, accuracy: 0.85, laser: true, color: '#fff176' },
  ink: { damage: 0, interval: [3.2, 4.6], burst: 1, range: 30, flask: true },
};

export const EXPLODER_BLAST = { radius: 5, damage: 95 };
