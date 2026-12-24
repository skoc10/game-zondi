// Telsiz komutları (saf kurallar, test edilir)
export const ZONE_IDS = ['A', 'B', 'C'];
export const ZONE_COLORS = { A: '#ff7043', B: '#42a5f5', C: '#ffee58' };

// Sıra, sayı tuşlarıyla aynıdır
export const COMMANDS = [
  { id: 'A', zone: 'A', label: 'A bölgesine gidin' },
  { id: 'B', zone: 'B', label: 'B bölgesine gidin' },
  { id: 'C', zone: 'C', label: 'C bölgesine gidin' },
  { id: 'follow', label: 'Beni takip edin' },
  { id: 'hold', label: 'Burada bekleyip koruyun' },
  { id: 'attack', label: 'Zombilere saldırın' },
  { id: 'fire', label: 'Ateş etmeyin, sessiz olun', labelOff: 'Ateş serbest' },
  { id: 'report', label: 'Durum bildirin' },
];

const ONE = {
  A: 'A bölgesine git.', B: 'B bölgesine git.', C: 'C bölgesine git.', follow: 'beni takip et.', hold: 'burada bekle, etrafı koru.',
  attack: 'zombilere saldır!', fire: 'ateş etme, sessiz ol.', fireOff: 'ateş serbest!', report: 'durumun ne?',
};
const ALL = {
  A: 'A bölgesine gidin.', B: 'B bölgesine gidin.', C: 'C bölgesine gidin.', follow: 'beni takip edin.', hold: 'burada bekleyin, etrafı koruyun.',
  attack: 'zombilere saldırın!', fire: 'ateş etmeyin, sessiz olun.', fireOff: 'ateş serbest!', report: 'durum bildirin.',
};

// Oyuncunun telsizden söylediği cümle
export function orderText(name, cmd, off = false) {
  const key = off && cmd === 'fire' ? 'fireOff' : cmd;
  return name ? `${name}, ${ONE[key]}` : `Birlik, ${ALL[key]}`;
}

const REPLY = {
  defne: { zone: (z) => `Anlaşıldı, ${z} bölgesine gidiyorum. Tamam!`, follow: 'Geliyorum, arkanı kolluyorum.', hold: 'Burası bende. Kimse geçemez!', attack: 'Hadi bakalım zombiler, ben geldim!', fire: 'Sessiz moddayım. Şşşt!', fireOff: 'Sonunda! Ateş serbest.' },
  mert: { zone: (z) => `${z} bölgesi mi? Yola çıktım bile!`, follow: 'Beni bekle, koşuyorum!', hold: 'Tamam, burada nöbetteyim.', attack: 'Pompalım hazır, saldırıyorum!', fire: 'Tamam, parmağım tetikten uzak.', fireOff: 'Oh be! Ateş serbest.' },
  nil: { zone: (z) => `Tamam, ilk yardım çantamla ${z} bölgesine gidiyorum.`, follow: 'Yanına geliyorum.', hold: 'Burada bekliyorum, dikkatli ol.', attack: 'Doktorum ama vurmayı da bilirim!', fire: 'Çıt çıkarmıyorum.', fireOff: 'Anlaşıldı, ateş serbest.' },
};

export function replyText(id, cmd, off = false) {
  const r = REPLY[id] || REPLY.defne;
  if (ZONE_IDS.includes(cmd)) return r.zone(cmd);
  return r[off && cmd === 'fire' ? 'fireOff' : cmd] || 'Anlaşıldı!';
}

// "Durum bildirin" cevabı
export function statusText({ down, zone, moving, kind, hp, enemies }) {
  if (down) return 'Yere düştüm! Birazdan kalkarım...';
  const where = zone ? (moving ? `${zone} bölgesine gidiyorum` : `${zone} bölgesindeyim`) : kind === 'hold' ? 'Beklediğin yerdeyim' : kind === 'attack' ? 'Saldırıdayım' : 'Senin yanındayım';
  const health = hp > 0.7 ? 'canım iyi' : hp > 0.35 ? 'biraz yaralıyım' : 'canım çok az';
  return `${where}, ${health}. ${enemies ? `Etrafta ${enemies} zombi görüyorum!` : 'Etraf temiz.'}`;
}

// Kayıttan ya da görevden gelen bölgeler: harfleri sırayla dağıt
export function labelZones(points) {
  return points.slice(0, ZONE_IDS.length).map((p, i) => ({ ...p, id: ZONE_IDS[i], color: ZONE_COLORS[ZONE_IDS[i]] }));
}
