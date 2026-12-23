// "İnsan Birliği" bölümünün saf kuralları (test edilir)
export const DNA_HOLD = 2.5; // DNA makinesinde E basılı tutma süresi (sn)
export const DEFEND_WAVE = 9; // kamp baskınındaki düşman sayısı

// leader: Yüzbaşı Defne ile tanışıldı mı, dna: toplanan örnek sayısı,
// delivered: örnekler kampa verildi mi, raidLeft: baskından kalan düşman
export function squadStage({ leader, dna, need, delivered, raidLeft }) {
  if (!leader) return 'meet';
  if (dna < need) return 'collect';
  if (!delivered) return 'return';
  if (raidLeft > 0) return 'raid';
  return 'done';
}
