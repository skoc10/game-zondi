import { describe, it, expect } from 'vitest';
import { generateLayout, setLayout, shiftPoint, roadPlan, SITES } from '../src/world/layout.js';

const overlap = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

describe('rastgele harita yerleşimi', () => {
  it('tohum 0 özgün haritayı verir', () => {
    const l = generateLayout(0, 1);
    for (const o of Object.values(l.offsets)) expect(o).toEqual({ dx: 0, dz: 0 });
  });

  it('her tohumda bölgeler çakışmaz ve harita içinde kalır', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const l = generateLayout(seed * 7919, [1, 5, 6][seed % 3]);
      const rects = Object.values(l.rects);
      for (const r of rects) {
        expect(r[0]).toBeGreaterThanOrEqual(-215);
        expect(r[2]).toBeLessThanOrEqual(215);
        expect(r[1]).toBeGreaterThanOrEqual(-215);
        expect(r[3]).toBeLessThanOrEqual(215);
      }
      for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) expect(overlap(rects[i], rects[j])).toBe(false);
    }
  });

  it('aynı tohum aynı haritayı, farklı tohum farklı haritayı verir', () => {
    expect(generateLayout(1234, 1)).toEqual(generateLayout(1234, 1));
    expect(generateLayout(1234, 1).rects.base).not.toEqual(generateLayout(4321, 1).rects.base);
  });

  it('göl 1. bölümde (tekne) ve hayatta kal modunda var', () => {
    expect(generateLayout(5, 2).rects.lake).toBeUndefined();
    expect(generateLayout(5, 1).rects.lake).toBeDefined();
    expect(generateLayout(5, 5).rects.lake).toBeDefined();
  });

  it('gizli laboratuvarlar yalnız 6. sahnede var, yanan tesis yok', () => {
    const l = generateLayout(5, 6);
    expect(Object.keys(l.rects).filter((k) => k.startsWith('lab'))).toHaveLength(3);
    expect(l.rects.facility).toBeUndefined();
    expect(generateLayout(5, 3).rects.lab1).toBeUndefined();
  });

  it('noktalar bölgeleriyle birlikte taşınır, bölge dışı noktalar kalır', () => {
    const l = generateLayout(99, 1);
    setLayout(l);
    const o = l.offsets.base;
    expect(shiftPoint(150, -150)).toEqual([150 + o.dx, -150 + o.dz]);
    expect(shiftPoint(-90, 300)).toEqual([-90, 300]);
    setLayout(null);
  });

  it('yol ağı tüm bölgeleri bağlar', () => {
    setLayout(generateLayout(555, 1));
    const segs = roadPlan();
    const sites = SITES.filter((s) => !s.levels || s.levels.includes(1)).length;
    // Her bölge için iki parçalı L yol + köy caddesi
    expect(segs.length).toBeGreaterThanOrEqual(sites - 1);
    for (const [x1, z1, x2, z2] of segs) expect(x1 === x2 || z1 === z2).toBe(true);
    setLayout(null);
  });
});
