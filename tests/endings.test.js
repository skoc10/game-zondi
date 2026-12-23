import { describe, it, expect } from 'vitest';
import { ENDINGS, ALL_ENDINGS, ESCAPE_KINDS, loadEndings, unlockEnding, readyEscape } from '../src/levels/endings.js';

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

describe('sonlar', () => {
  it('dört kaçış yolu, üç istasyon finali ve Ay sonu var, hepsinin başlığı ve metni dolu', () => {
    expect(ESCAPE_KINDS).toEqual(['car', 'heli', 'plane', 'boat']);
    expect(ALL_ENDINGS).toHaveLength(8);
    for (const id of ALL_ENDINGS) {
      expect(ENDINGS[id].title.length).toBeGreaterThan(3);
      expect(ENDINGS[id].sub.length).toBeGreaterThan(10);
    }
    expect(new Set(ALL_ENDINGS.map((id) => ENDINGS[id].title)).size).toBe(8);
  });

  it('bulunan sonlar bir kez sayılır, bilinmeyen son yok sayılır', () => {
    const st = memoryStorage();
    expect(loadEndings(st)).toEqual([]);
    expect(unlockEnding('boat', st).isNew).toBe(true);
    expect(unlockEnding('boat', st).isNew).toBe(false);
    expect(unlockEnding('peace', st).list).toEqual(['boat', 'peace']);
    expect(unlockEnding('yok', st).isNew).toBe(false);
    st.setItem('zondi-sonlar', '{bozuk');
    expect(loadEndings(st)).toEqual([]);
  });

  it('üç bidon dökülen araç kaçışa hazırdır', () => {
    expect(readyEscape({ car: 2, heli: 1, plane: 0, boat: 0 }, 3)).toBeNull();
    expect(readyEscape({ car: 2, heli: 3, plane: 0, boat: 0 }, 3)).toBe('heli');
  });
});
