// Ay bölümlerinin saf kuralları (test edilir)
export const MOON_GRAVITY = 5;
export const FREE_AT = 0.35; // ahtapotun canı bu orana inince kontrol çipi kırılır

export function moonStage({ crystals, need, powered }) {
  if (powered) return 'cave';
  return crystals >= need ? 'power' : 'collect';
}

export function caveBossStage({ octopusFree, kaosDead }) {
  if (!octopusFree) return 'octopus';
  return kaosDead ? 'done' : 'kaos';
}

// Dost canlıların sevilince verdiği hediye
export const GIFTS = {
  starfish: { health: 20, text: 'Deniz yıldızı sana sarıldı: +20 can' },
  airworm: { ammo: true, text: 'Hava solucanı mermi getirdi!' },
  babyOctopus: { armor: 25, text: 'Yavru ahtapot seni kabuğuyla sardı: +25 zırh' },
};

export function applyGift(gift, { health, armor }) {
  return {
    health: Math.min(100, health + (gift.health || 0)),
    armor: Math.min(100, armor + (gift.armor || 0)),
  };
}
