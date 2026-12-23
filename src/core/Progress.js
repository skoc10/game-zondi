import { STORY, stepOf } from '../levels/story.js';
import { loadEndings } from '../levels/endings.js';

// Bölüm ilerlemesi (bir sonraki bölüm ve taşınan eşyalar). Depolama yoksa sessizce çalışmaz.
const KEY = 'zondi-ilerleme';
const UNLOCK_KEY = 'zondi-acik';

export function loadProgress(storage = globalThis.localStorage) {
  try {
    const raw = storage && storage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || !Number.isInteger(data.level)) return null;
    // 1. bölüm için ilerleme tutulmaz; hikâyede olmayan bölüm (hayatta kalma) geçersiz
    if (stepOf(data.level, data.sub) < 1) return null;
    return data;
  } catch {
    return null;
  }
}

export function saveProgress(data, storage = globalThis.localStorage) {
  try {
    if (storage) storage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Kaydedilemezse oyun yine çalışır
  }
}

// Bölüm kilitleri: hikâyede açılmış en ileri bölümün sırası. 1. bölüm hep açık.
export function loadUnlocked(storage = globalThis.localStorage) {
  let step = 0;
  try {
    const raw = storage && storage.getItem(UNLOCK_KEY);
    const d = raw ? JSON.parse(raw) : null;
    if (d && Number.isInteger(d.step)) step = d.step;
    // Eski biçim: { level, space }
    else if (d && Number.isInteger(d.level)) step = stepOf(d.level, d.space === true ? 'space' : null);
  } catch {
    // bozuk kayıt: sadece 1. bölüm
  }
  // Kayıtlı ilerlemedeki bölüm de açık sayılır
  const prog = loadProgress(storage);
  if (prog) step = Math.max(step, stepOf(prog.level, prog.sub));
  // İstasyonu yeni bölümlerden önce bitirmiş oyuncular Ay'a gidebilir
  if (loadEndings(storage).some((id) => id === 'victory' || id === 'hero' || id === 'peace')) step = Math.max(step, stepOf(8));
  return Math.max(0, Math.min(STORY.length - 1, step));
}

export function unlockLevel(level, sub = null, storage = globalThis.localStorage) {
  const step = Math.max(loadUnlocked(storage), stepOf(level, sub));
  try {
    if (storage) storage.setItem(UNLOCK_KEY, JSON.stringify({ step }));
  } catch {
    // kaydedilemezse oyun yine çalışır
  }
  return step;
}

export function isUnlocked(level, sub = null, storage = globalThis.localStorage) {
  const i = stepOf(level, sub);
  return i >= 0 && i <= loadUnlocked(storage);
}
