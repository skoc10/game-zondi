import { describe, it, expect } from 'vitest';
import { GEAR, emptyGear, gearStats, equip, unequip, dropFromBag, pickUpGear, sanitizeGear, BAG_MAX, DR_CAP } from '../src/player/gear.js';
import { Inventory } from '../src/player/Inventory.js';

describe('giyilebilir ekipman', () => {
  it('yerden alınan eşya boş yuvaya giyilir, doluysa çantaya girer', () => {
    let g = emptyGear();
    let r = pickUpGear(g, 'cone');
    expect(r.result).toBe('equipped');
    g = r.gear;
    r = pickUpGear(g, 'bucket');
    expect(r.result).toBe('bag');
    expect(r.gear.bag).toEqual(['bucket']);
    expect(pickUpGear(g, 'yok').result).toBe('invalid');
  });

  it('çantadan giyince eski eşya çantaya döner; çıkarınca çantaya girer', () => {
    let g = { equipped: { head: 'cone', top: null, bottom: null, shoes: null }, bag: ['headlamp'] };
    g = equip(g, 0);
    expect(g.equipped.head).toBe('headlamp');
    expect(g.bag).toEqual(['cone']);
    g = unequip(g, 'head');
    expect(g.equipped.head).toBeNull();
    expect(g.bag).toEqual(['cone', 'headlamp']);
    const d = dropFromBag(g, 0);
    expect(d.dropped).toBe('cone');
    expect(d.gear.bag).toEqual(['headlamp']);
  });

  it('çanta sınırı', () => {
    let g = { equipped: { head: 'cone', top: null, bottom: null, shoes: null }, bag: Array(BAG_MAX).fill('jeans') };
    expect(pickUpGear(g, 'bucket').result).toBe('full');
    expect(unequip(g, 'head')).toBe(g);
  });

  it('etkiler toplanır, hasar azaltma sınırlıdır', () => {
    const st = gearStats({ head: 'headlamp', top: 'hoodie', bottom: 'cargo', shoes: 'sneakers' });
    expect(st.headlamp).toBe(true);
    expect(st.speed).toBeCloseTo(GEAR.cargo.speed + GEAR.sneakers.speed);
    expect(st.stamina).toBeGreaterThan(0);
    const max = gearStats({ head: 'helmet', top: 'military', bottom: 'armyPants', shoes: 'armyBoots' });
    expect(max.dr).toBeLessThanOrEqual(DR_CAP);
    expect(gearStats({ head: 'bucket' }).vision).toBeGreaterThan(0);
  });

  it('bozuk kayıt temizlenir, yanlış yuvadaki eşya atılır', () => {
    const g = sanitizeGear({ equipped: { head: 'jeans', top: 'leather' }, bag: ['x', 'cone', 5] });
    expect(g.equipped.head).toBeNull();
    expect(g.equipped.top).toBe('leather');
    expect(g.bag).toEqual(['cone']);
    expect(sanitizeGear(null)).toEqual(emptyGear());
  });

  it('envanterle birlikte bölümler arası taşınır', () => {
    const a = new Inventory();
    a.gear = { equipped: { head: 'headlamp', top: null, bottom: null, shoes: 'boots' }, bag: ['cone'] };
    a.flashLevel = 3;
    const b = new Inventory();
    b.restore(a.serialize());
    expect(b.gear.equipped.head).toBe('headlamp');
    expect(b.gear.bag).toEqual(['cone']);
    expect(b.flashLevel).toBe(3);
  });
});
