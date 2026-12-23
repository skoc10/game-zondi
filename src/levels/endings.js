// Oyunun sonları: 1. bölümde dört kaçış yolu, istasyonda üç final, Ay'da hikâyenin sonu.
// Bulunan sonlar tarayıcıda saklanır.
export const ENDINGS = {
  car: { title: 'KAÇTIN! — YOL SONU', sub: 'Depo doldu, motor kükredi. Arabayla otoyola çıktın; dikiz aynasında yanan kasaba küçüldü.' },
  heli: { title: 'KAÇTIN! — GÖKYÜZÜ SONU', sub: 'Helikopterle bulutların üstüne çıktın. Telsizden bir askeri gemi yanıt verdi: "Seni görüyoruz, iniş izni verildi."' },
  plane: { title: 'KAÇTIN! — UÇUŞ SONU', sub: 'Pistten havalandın. Okyanusun ötesinde salgının ulaşmadığı bir ada seni bekliyor.' },
  boat: { title: 'KAÇTIN! — GÖL SONU', sub: 'Tekneyle gölün öbür ucundaki dereye süzüldün. Zombiler suya giremiyor; şimdilik güvendesin.' },
  victory: { title: 'DÜNYA KURTARILDI!', sub: 'Uzaylı Kraliçe yok edildi, istasyon kurtarıldı ve zombi salgını sona erdi.' },
  hero: { title: 'KAHRAMANCA SON', sub: 'İstasyonu Kraliçe ve ordusuyla birlikte havaya uçurdun. Kaçış kapsülü seni Dünya\'ya taşıdı; gökyüzünde yeni bir yıldız parladı.' },
  moon: { title: 'AY DOSTLUĞU', sub: 'Son klon yenildi, Silikon Ahtapot özgür kaldı. Dünya da Ay da artık güvende; geceleri gökyüzünden sana el sallıyorlar.' },
  peace: { title: 'BARIŞ', sub: 'Teslim olan Kraliçe ile anlaştın. Uzaylılar zombi virüsünü geri çekti ve Dünya\'dan ayrıldı. İnsanlık yeniden ayağa kalkıyor.' },
};

export const ESCAPE_NAMES = { car: 'Araba', heli: 'Helikopter', plane: 'Uçak', boat: 'Tekne' };
export const ESCAPE_KINDS = ['car', 'heli', 'plane', 'boat'];
export const ALL_ENDINGS = Object.keys(ENDINGS);

const KEY = 'zondi-sonlar';

export function loadEndings(storage = globalThis.localStorage) {
  try {
    const raw = storage && storage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((id) => ENDINGS[id]) : [];
  } catch {
    return [];
  }
}

export function unlockEnding(id, storage = globalThis.localStorage) {
  const list = loadEndings(storage);
  if (!ENDINGS[id]) return { list, isNew: false };
  if (list.includes(id)) return { list, isNew: false };
  const next = [...list, id];
  try {
    if (storage) storage.setItem(KEY, JSON.stringify(next));
  } catch {
    // saklanamazsa yine çalışır
  }
  return { list: next, isNew: true };
}

// Kaçış aracına dökülen bidonlar: hangi araç hazır?
export function readyEscape(fuel, required) {
  return Object.keys(fuel).find((k) => fuel[k] >= required) || null;
}
