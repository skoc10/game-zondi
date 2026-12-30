import { describe, it, expect } from 'vitest';
import { NOISE, SILENCEABLE, SILENCED_NOISE, noiseRadius, hearing, sanitizeSilenced } from '../src/weapons/noise.js';
import { COMMANDS, orderText, replyText, statusText, labelZones } from '../src/entities/squadOrders.js';
import { Inventory } from '../src/player/Inventory.js';
import { GUNS, WEAPONS, AMMO, BOX_AMMO, DROP_AMMO, SLOTS, keyOf } from '../src/weapons/weaponData.js';
import { beamShape, switchOn } from '../src/player/FlashBeam.js';

describe('silaha özel mermi', () => {
  it('her ateşli silahın adı farklı mermisi, kutusu ve tuşu var', () => {
    expect(new Set(GUNS.map((id) => AMMO[id].name)).size).toBe(GUNS.length);
    for (const id of GUNS) {
      expect(BOX_AMMO[id]).toBeGreaterThan(0);
      expect(DROP_AMMO[id][1]).toBeGreaterThan(0);
      expect(SLOTS).toContain(id);
      expect(keyOf(id)).toBeGreaterThanOrEqual(0);
    }
  });

  it('mermi yalnız kendi silahına gider; silahı olmayan mermi de saklanır', () => {
    const inv = new Inventory();
    inv.addWeapon('m4', 30);
    const m4 = inv.mag.m4 + inv.reserve.m4;
    inv.addAmmo('ak47', 30);
    expect(inv.mag.m4 + inv.reserve.m4).toBe(m4);
    expect(inv.reserve.ak47).toBe(30);
    expect(inv.owned.ak47).toBeFalsy();
    inv.addWeapon('ak47', 0);
    expect(inv.mag.ak47 + inv.reserve.ak47).toBe(30);
  });

  it('eşya çubuğu her tuş için tek silah gösterir', () => {
    const inv = new Inventory();
    for (const id of ['smg', 'ak47', 'm4']) inv.addWeapon(id, 10);
    inv.selectKey(3);
    inv.selectKey(3);
    expect(inv.shownOfKey(3)).toBe('ak47');
    inv.selectKey(0);
    expect(inv.shownOfKey(3)).toBe('ak47');
    expect(inv.ownedOfKey(3)).toHaveLength(3);
  });
});

describe('silah sesi ve susturucu', () => {
  it('her ateşli silahın sesi var; susturucu sesi birkaç metreye indirir', () => {
    for (const id of GUNS) {
      if (WEAPONS[id].silent) expect(NOISE[id]).toBeLessThan(10);
      else expect(NOISE[id]).toBeGreaterThan(20);
    }
    for (const id of SILENCEABLE) expect(noiseRadius(id, true)).toBe(SILENCED_NOISE);
    expect(noiseRadius('rocket', true)).toBe(NOISE.rocket);
  });

  it('yakındaki fark eder, uzaktaki sese gelir, çok uzaktaki duymaz', () => {
    expect(hearing(5, 45)).toBe('notice');
    expect(hearing(40, 45)).toBe('investigate');
    expect(hearing(50, 45)).toBe(null);
    expect(hearing(10, SILENCED_NOISE)).toBe(null);
  });

  it('envanter: tak, çıkar, kaydet, bozuk kaydı temizle', () => {
    const inv = new Inventory();
    expect(inv.toggleSilencer('pistol')).toBe(null);
    inv.addWeapon('pistol', 5);
    expect(inv.toggleSilencer('pistol')).toBe(true);
    expect(inv.toggleSilencer('crowbar')).toBe(null);
    const b = new Inventory();
    b.restore(inv.serialize());
    expect(b.silenced).toEqual({ pistol: true });
    expect(b.toggleSilencer('pistol')).toBe(false);
    expect(sanitizeSilenced({ rocket: true, smg: 'x', awm: true })).toEqual({ awm: true });
    expect(sanitizeSilenced(null)).toEqual({});
  });
});

describe('telsiz', () => {
  it('her komutun hem emri hem her üyeden cevabı var', () => {
    for (const c of COMMANDS) {
      for (const name of [null, 'Mert']) expect(orderText(name, c.id)).not.toMatch(/undefined/);
      for (const id of ['defne', 'mert', 'nil']) expect(replyText(id, c.id)).toBeTruthy();
    }
    expect(orderText('Defne', 'B')).toBe('Defne, B bölgesine git.');
    expect(orderText(null, 'fire', true)).toBe('Birlik, ateş serbest!');
  });

  it('durum cümlesi', () => {
    expect(statusText({ zone: 'A', moving: false, hp: 1, enemies: 3 })).toBe('A bölgesindeyim, canım iyi. Etrafta 3 zombi görüyorum!');
    expect(statusText({ down: true })).toMatch('Yere düştüm');
  });

  it('bölgeler en fazla üç tane, harfler sırayla', () => {
    expect(labelZones([{ x: 1 }, { x: 2 }, { x: 3 }, { x: 4 }]).map((z) => z.id)).toEqual(['A', 'B', 'C']);
  });
});

describe('fener', () => {
  it('odaklanınca daralır, uzağa ve güçlü vurur', () => {
    const wide = beamShape(1, 0);
    const tight = beamShape(1, 1);
    expect(tight.angle).toBeLessThan(wide.angle * 0.6);
    expect(tight.range).toBeGreaterThan(wide.range);
    expect(tight.power).toBeGreaterThan(wide.power);
  });

  it('açılırken titrer, sonra tam güçte kalır', () => {
    expect(switchOn(0)).toBe(0);
    expect(switchOn(0.13)).toBeLessThan(switchOn(0.07));
    expect(switchOn(2)).toBe(1);
  });
});
