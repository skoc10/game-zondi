import { superC4Model, dnaModel, moonCrystalModel } from '../world/models.js';

// Görev eşyaları: yerde bekler, kaybolmaz; alınınca görevin onQuestItem'ı çağrılır.
export const QUEST_ITEMS = {
  superC4: { name: "Dr. Kaos'un özel C4'ü", got: 'ÖZEL C4 SENDE!', model: superC4Model },
  dnaIron: { name: 'Demir DNA', got: 'DEMİR DNA ALINDI!', model: () => dnaModel('#b0bec5') },
  dnaIce: { name: 'Buz DNA', got: 'BUZ DNA ALINDI!', model: () => dnaModel('#40c4ff') },
  dnaKaos: { name: 'Kaos DNA', got: 'KAOS DNA ALINDI!', model: () => dnaModel('#e040fb') },
  dnaFire: { name: 'Ateş DNA', got: 'ATEŞ DNA ALINDI!', model: () => dnaModel('#ff6d00') },
  dnaVolt: { name: 'Elektrik DNA', got: 'ELEKTRİK DNA ALINDI!', model: () => dnaModel('#ffea00') },
  dnaAlien: { name: 'Uzaylı DNA', got: 'UZAYLI DNA ALINDI!', model: () => dnaModel('#00e5ff') },
  moonCrystal: { name: 'Ay kristali', got: 'AY KRİSTALİ!', model: moonCrystalModel },
};
