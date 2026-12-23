// Hikâyenin sırası. Kod içindeki bölüm numarası (level) ile oyuncunun gördüğü numara (no) ayrıdır:
// 5 hayatta kalma modudur, sonradan eklenen bölümler 6'dan başlar. Eski kayıtlar böylece çalışmaya devam eder.
export const STORY = [
  { no: 1, level: 1, sub: null, action: 'level-1', title: 'Benzin Bitmeden' },
  { no: 2, level: 2, sub: null, action: 'level-2', title: 'Mahsur Çocuklar' },
  { no: 3, level: 3, sub: null, action: 'level-3', title: 'Nükleer Tesis' },
  { no: 4, level: 6, sub: null, action: 'level-6', title: 'İnsan Birliği' },
  { no: 5, level: 7, sub: null, action: 'level-7', title: 'Yeraltı Laboratuvarı' },
  { no: 6, level: 4, sub: null, action: 'level-4', title: 'Roket Üssü' },
  { no: 7, level: 4, sub: 'space', action: 'level-4s', title: 'Uzay İstasyonu' },
  { no: 8, level: 8, sub: null, action: 'level-8', title: 'Ay Yüzeyi' },
  { no: 9, level: 9, sub: null, action: 'level-9', title: 'Ay Mağarası' },
];

export const MAX_LEVEL = 9;

// Bölümün hikâyedeki yeri (0'dan başlar), hikâyede yoksa -1
export function stepOf(level, sub = null) {
  return STORY.findIndex((c) => c.level === level && c.sub === (sub || null));
}

export function chapterOf(level, sub = null) {
  return STORY[stepOf(level, sub)] || null;
}

export function nextChapter(level, sub = null) {
  const i = stepOf(level, sub);
  return i < 0 ? null : STORY[i + 1] || null;
}

export function chapterByAction(action) {
  return STORY.find((c) => c.action === action) || null;
}
