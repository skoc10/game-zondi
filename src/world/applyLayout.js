import { shiftPoint, offsetAt } from './layout.js';
import { GAS_SPOTS, VEHICLE_SPOTS, CAR_POS, PLAYER_START } from './World.js';
import { BASE, RUNWAY, VILLAGE, SCHOOL, SAFE_ZONE, TURRETS, HIDEOUTS } from './regions.js';
import { FACILITY } from './facility.js';
import { LAUNCH } from './launchSite.js';
import { LAKE } from './survival.js';
import { SECRET_LABS } from './secretLabs.js';
import { PLACES } from './places.js';

// Görevlerin ve araçların kullandığı sabit konumlar dünya kurulduktan sonra yeni yerlere taşınır.
// Her yeni sahneden önce özgün değerlere döndürülür.
const TARGETS = () => ({ GAS_SPOTS, VEHICLE_SPOTS, CAR_POS, PLAYER_START, BASE, RUNWAY, VILLAGE, SCHOOL, SAFE_ZONE, TURRETS, HIDEOUTS, FACILITY, LAUNCH, LAKE, SECRET_LABS, PLACES });
let snapshot = null;

function deepAssign(target, src) {
  if (Array.isArray(target)) {
    target.length = 0;
    for (const v of src) target.push(v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v);
    return;
  }
  for (const k of Object.keys(src)) {
    const v = src[k];
    if (v && typeof v === 'object' && target[k] && typeof target[k] === 'object') deepAssign(target[k], v);
    else target[k] = v;
  }
}

export function resetLayoutConstants() {
  const t = TARGETS();
  if (!snapshot) snapshot = JSON.parse(JSON.stringify(t));
  else for (const k of Object.keys(t)) deepAssign(t[k], snapshot[k]);
}

// Nesnenin (x, z) alanlarını ait olduğu bölgenin kaymasıyla taşı
function pt(o, kx = 'x', kz = 'z', ref = null) {
  const off = ref || offsetAt(o[kx], o[kz]);
  if (!off) return null;
  o[kx] += off.dx;
  o[kz] += off.dz;
  return off;
}

export function applyLayoutConstants() {
  for (const s of GAS_SPOTS) pt(s);
  for (const v of VEHICLE_SPOTS) {
    const [x, z] = shiftPoint(v[1], v[2]);
    v[1] = x;
    v[2] = z;
  }
  const carOff = pt(CAR_POS);
  pt(PLAYER_START, 'x', 'z', carOff);
  pt(BASE);
  const rw = offsetAt((RUNWAY.x1 + RUNWAY.x2) / 2, RUNWAY.z);
  if (rw) {
    RUNWAY.x1 += rw.dx;
    RUNWAY.x2 += rw.dx;
    RUNWAY.z += rw.dz;
  }
  const vOff = pt(VILLAGE);
  const sOff = pt(SCHOOL, 'x', 'z', vOff);
  if (sOff) SCHOOL.doorZ += sOff.dz;
  const safeOff = offsetAt(SAFE_ZONE.flareX, SAFE_ZONE.flareZ);
  if (safeOff) {
    SAFE_ZONE.minX += safeOff.dx;
    SAFE_ZONE.maxX += safeOff.dx;
    SAFE_ZONE.minZ += safeOff.dz;
    SAFE_ZONE.maxZ += safeOff.dz;
    SAFE_ZONE.flareX += safeOff.dx;
    SAFE_ZONE.flareZ += safeOff.dz;
    for (const t of TURRETS) pt(t, 'x', 'z', safeOff);
  }
  for (const h of HIDEOUTS) {
    const off = pt(h);
    if (off && h.door) {
      h.door[0] += off.dx;
      h.door[1] += off.dz;
    }
  }
  const fOff = offsetAt(FACILITY.reactor.x, FACILITY.reactor.z);
  if (fOff) {
    FACILITY.minX += fOff.dx;
    FACILITY.maxX += fOff.dx;
    FACILITY.minZ += fOff.dz;
    FACILITY.maxZ += fOff.dz;
    FACILITY.gateZ += fOff.dz;
    for (const o of [FACILITY.reactor, FACILITY.core, FACILITY.control, ...FACILITY.labs, ...FACILITY.ponds, ...FACILITY.towers]) pt(o, 'x', 'z', fOff);
  }
  const lOff = offsetAt(LAUNCH.rocket.x, LAUNCH.rocket.z);
  if (lOff) {
    LAUNCH.minX += lOff.dx;
    LAUNCH.maxX += lOff.dx;
    LAUNCH.minZ += lOff.dz;
    LAUNCH.maxZ += lOff.dz;
    for (const o of [LAUNCH.rocket, LAUNCH.tower, LAUNCH.elevator, LAUNCH.console, LAUNCH.start]) pt(o, 'x', 'z', lOff);
  }
  pt(LAKE);
  for (const l of SECRET_LABS) pt(l);
  for (const p of PLACES) pt(p, 'doorX', 'doorZ', pt(p));
}
