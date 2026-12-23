import { describe, it, expect } from 'vitest';
import { makeBox } from '../src/core/Collision.js';
import { holeAt, subtractBox, chopsNeeded } from '../src/world/demolish.js';
import { sanitizeSkins, DRAW_SIZE } from '../src/weapons/skins.js';
import { SLOTS, KEY_GROUPS, WEAPONS, GUNS } from '../src/weapons/weaponData.js';
import { Inventory } from '../src/player/Inventory.js';
import { starterWeapons } from '../src/levels/loadouts.js';

const vol = (b) => (b.maxX - b.minX) * (b.maxY - b.minY) * (b.maxZ - b.minZ);

describe('balta', () => {
  it('uzun duvarda geçilecek büyüklükte delik açar, kalanı yerinde bırakır', () => {
    const wall = makeBox(0, 0, 0, 12, 3.6, 0.35);
    const h = holeAt(wall, { x: 6, y: 1.6, z: 0.05 });
    expect(h.maxX - h.minX).toBeCloseTo(2.3);
    expect([h.minY, h.minZ, h.maxZ]).toEqual([0, 0, 0.35]);
    expect(h.maxY).toBe(2.5);
    const rest = subtractBox(wall, h);
    expect(rest).toHaveLength(3); // sol, sağ ve üst
    expect(rest.reduce((s, b) => s + vol(b), 0) + vol(h)).toBeCloseTo(vol(wall));
  });

  it('çatıda kare delik açar', () => {
    const roof = makeBox(0, 3, 0, 12, 3.3, 16);
    const rest = subtractBox(roof, holeAt(roof, { x: 6, y: 3.3, z: 8 }));
    expect(rest).toHaveLength(4);
  });

  it('görev yapılarını kırmaz, ağacı iki vuruşta devirir', () => {
    const b = (data) => ({ ...makeBox(0, 0, 0, 1, 1, 1), data });
    expect(chopsNeeded(b({ kind: 'static', mesh: {}, hard: true }))).toBeNull();
    expect(chopsNeeded(b({ kind: 'static' }))).toBeNull();
    expect(chopsNeeded(b({ kind: 'tree', tree: { i: 0 } }))).toBe(2);
    expect(chopsNeeded(b({ kind: 'static', mesh: {} }))).toBe(1);
  });
});

describe('yeni silahlar', () => {
  it('her silahın bir tuşu var ve eski sıra numaraları değişmedi', () => {
    expect(SLOTS.slice(0, 9)).toEqual(['crowbar', 'pistol', 'shotgun', 'smg', 'rocket', 'throwable', 'tnt', 'c4', 'laser']);
    expect(KEY_GROUPS.flat().sort()).toEqual([...SLOTS].sort());
  });

  it('1 tuşu eldeki yakın dövüş silahlarını sırayla gezer', () => {
    const inv = new Inventory();
    inv.addWeapon('axe');
    const seen = [1, 2, 3].map(() => (inv.selectKey(0), inv.activeId));
    expect(seen).toEqual(['knife', 'axe', 'crowbar']);
    inv.addWeapon('pistol', 12);
    inv.selectKey(1);
    inv.selectKey(0);
    expect(inv.activeId).toBe('crowbar'); // son kullanılan
    expect(inv.selectKey(9)).toBe(false);
  });

  it('silah mermisiyle bırakılır ve aynen geri alınır; levye ve bıçak bırakılamaz', () => {
    const inv = new Inventory();
    inv.addWeapon('awm', 12);
    inv.select(SLOTS.indexOf('awm'));
    const d = inv.drop('awm');
    expect(d).toEqual({ type: 'weapon', weapon: 'awm', ammo: 12 });
    expect(inv.owned.awm).toBe(false);
    expect(inv.activeId).toBe('crowbar');
    inv.addWeapon(d.weapon, d.ammo);
    expect([inv.mag.awm, inv.reserve.awm]).toEqual([5, 7]);
    expect(inv.drop('crowbar')).toBeNull();
    expect(inv.drop('knife')).toBeNull();
    expect(inv.drop('pistol')).toBeNull();
    inv.addItem('grenade', 2);
    expect(inv.drop('grenade')).toEqual({ type: 'grenade' });
    expect(inv.counts.grenade).toBe(1);
  });

  it('eski kayıtta olmayan silahlar sorun çıkarmaz', () => {
    const inv = new Inventory();
    inv.restore({ owned: { crowbar: true, smg: true }, mag: { smg: 10 }, reserve: { smg: 20 }, active: 3 });
    expect(inv.activeId).toBe('smg');
    expect(inv.owned.knife).toBe(true);
    expect(inv.owned.awm).toBe(false);
    expect(inv.mag.awm).toBe(0);
  });

  it('AWM patronu tek kafa vuruşuyla bitiremez', () => {
    for (const id of GUNS) if (WEAPONS[id].zoom) expect(WEAPONS[id].bossCap * 2).toBeLessThan(8 * 30);
  });

  it('her bölümün başında balta bulunur', () => {
    for (let l = 1; l <= 9; l++) expect(starterWeapons(l).map(([w]) => w)).toContain('axe');
  });
});

describe('silah desenleri', () => {
  it('bozuk kaydı temizler', () => {
    const s = sanitizeSkins({ of: { awm: 'fire', smg: 'yok', bilinmeyen: 'fire', pistol: 'toString' }, drawing: [1, 2] });
    expect(s.of).toEqual({ awm: 'fire' });
    expect(s.drawing).toHaveLength(DRAW_SIZE * DRAW_SIZE);
    const d = new Array(DRAW_SIZE * DRAW_SIZE).fill(99);
    expect(sanitizeSkins({ drawing: d }).drawing.every((v) => v === -1)).toBe(true);
    expect(sanitizeSkins(null).of).toEqual({});
  });
});
