import { describe, it, expect } from 'vitest';
import { PARTS, PARTS_MAX, speedFactor, damagedSpec, emptyParts, sanitizeParts, choosePart, partCount } from '../src/vehicles/parts.js';
import { VEHICLE_TYPES } from '../src/vehicles/vehicleTypes.js';
import { stepGround, stepPlane } from '../src/vehicles/vehiclePhysics.js';
import { Inventory } from '../src/player/Inventory.js';

const state = () => ({ x: 0, y: 0, z: 0, yaw: 0, speed: 0, vy: 0, pitch: 0, roll: 0, fuel: 100, onGround: true, throttleSet: 0 });
const gas = { throttle: 1, steer: 0, handbrake: false, ascend: 0, descend: 0, pitch: 0 };
const topSpeed = (step, spec, health) => {
  const st = state();
  for (let t = 0; t < 25; t += 1 / 60) step(st, gas, damagedSpec(spec, health), 1 / 60);
  return st.speed;
};

describe('hasarlı araç yavaşlar', () => {
  it('hasar arttıkça azami hız her adımda düşer', () => {
    const speeds = [1, 0.75, 0.5, 0.25, 0].map((h) => topSpeed(stepGround, VEHICLE_TYPES.jeep, h));
    expect(speeds[0]).toBeCloseTo(VEHICLE_TYPES.jeep.maxSpeed);
    for (let i = 1; i < speeds.length; i++) expect(speeds[i]).toBeLessThan(speeds[i - 1]);
    expect(speeds[4]).toBeGreaterThan(5);
  });
  it('en hasarlı uçak bile kalkış hızına ulaşır', () => {
    expect(topSpeed(stepPlane, VEHICLE_TYPES.plane, 0.01)).toBeGreaterThan(VEHICLE_TYPES.plane.takeoff);
  });
  it('oran sınırların dışına taşmaz', () => {
    expect(speedFactor(2)).toBe(1);
    expect(speedFactor(-1)).toBe(speedFactor(0));
  });
});

describe('tamir parçaları', () => {
  it('hasarı kapatan en küçük parça, yoksa en büyüğü seçilir', () => {
    const parts = { ...emptyParts(), plate: 1, battery: 1, engine: 1 };
    expect(choosePart(parts, 0.85)).toBe('plate');
    expect(choosePart(parts, 0.65)).toBe('battery');
    expect(choosePart(parts, 0.1)).toBe('engine');
  });
  it('sağlam araçta ya da parça yokken tamir yok', () => {
    expect(choosePart({ ...emptyParts(), plate: 1 }, 1)).toBe(null);
    expect(choosePart(emptyParts(), 0.2)).toBe(null);
  });
  it('envanter sınırı, kullanma ve kayıt', () => {
    const inv = new Inventory();
    for (let i = 0; i < PARTS_MAX; i++) expect(inv.addPart('tire')).toBe(true);
    expect(inv.addPart('engine')).toBe(false);
    expect(inv.usePart('tire')).toBe(true);
    expect(inv.usePart('engine')).toBe(false);
    const other = new Inventory();
    other.restore(inv.serialize());
    expect(other.parts).toEqual(inv.parts);
  });
  it('bozuk ya da eski kayıt temizlenir', () => {
    expect(sanitizeParts(undefined)).toEqual(emptyParts());
    expect(partCount(sanitizeParts({ plate: 99, engine: 'x', yok: 3 }))).toBe(PARTS_MAX);
    expect(Object.keys(PARTS).length).toBe(4);
  });
});
