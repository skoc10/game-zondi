import { describe, it, expect } from 'vitest';
import { cameraAngles, turnCamera } from '../src/ui/Watch.js';

const makeCam = () => ({ pos: { x: 0, y: 6.2, z: 0 }, look: { x: 0, y: 0.8, z: 20 } });

describe('kol saati kamerasını çevirme', () => {
  it('çevrilmeyen kamera kendi kendine tarar', () => {
    const c = makeCam();
    expect(cameraAngles(c, 0).yaw).toBeCloseTo(0);
    expect(cameraAngles(c, 2).yaw).toBeGreaterThan(0.1);
  });
  it('çevirmeye taramanın olduğu yerden başlar ve orada kalır', () => {
    const c = makeCam();
    const before = cameraAngles(c, 2).yaw;
    turnCamera(c, 2, 0.1, 0);
    expect(c.yaw).toBeCloseTo(before - 0.1);
    expect(cameraAngles(c, 9).yaw).toBe(c.yaw);
  });
  it('sağa sola tam tur döner', () => {
    const c = makeCam();
    for (let i = 0; i < 70; i++) turnCamera(c, 0, 0.1, 0);
    expect(c.yaw).toBeCloseTo(-7);
  });
  it('yukarı aşağı sınırlıdır', () => {
    const c = makeCam();
    turnCamera(c, 0, 0, 10);
    expect(c.pitch).toBe(-1);
    turnCamera(c, 0, 0, -10);
    expect(c.pitch).toBe(0.5);
  });
});
