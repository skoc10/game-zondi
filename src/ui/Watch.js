import * as THREE from 'three';
import { CYCLE } from '../world/DayNight.js';

// Kol saati: güvenlik kameralarının canlı görüntüsü. Zombiler kırmızı çerçeveyle işaretlenir,
// gece görüntü gece görüşüne (yeşil) döner.
const tmp = new THREE.Vector3();
const TILT_UP = 0.5;
const TILT_DOWN = -1.0;
const LENS_FORWARD = 0.5; // mercek direğin önünde: aşağı bakınca direk görüntüye girmez

// Kameranın o anki yönü. Oyuncu çevirmediyse kamera kendi kendine sağa sola tarar.
export function cameraAngles(c, sweep) {
  if (c.yaw !== undefined) return { yaw: c.yaw, pitch: c.pitch };
  const dx = c.look.x - c.pos.x;
  const dz = c.look.z - c.pos.z;
  return {
    yaw: Math.atan2(dx, dz) + Math.sin(sweep * 0.4) * 0.3,
    pitch: Math.atan2(c.look.y - c.pos.y, Math.hypot(dx, dz)),
  };
}

// Oyuncu kamerayı çevirir: sağa sola tam tur, yukarı aşağı sınırlı.
// Kamera bırakıldığı yönde kalır; tarama görüntü sıçramadan durur.
export function turnCamera(c, sweep, lookX, lookY) {
  const a = cameraAngles(c, sweep);
  c.yaw = a.yaw - lookX;
  c.pitch = Math.max(TILT_DOWN, Math.min(TILT_UP, a.pitch - lookY));
}

export class Watch {
  constructor(game) {
    this.game = game;
    this.open = false;
    this.index = 0;
    this.cam = new THREE.PerspectiveCamera(62, 4 / 3, 0.1, 220);
    this.sweep = 0;
    this.el = document.getElementById('watch');
    this.screen = this.el.querySelector('.w-screen');
    this.marks = this.el.querySelector('.w-marks');
    this.nameEl = this.el.querySelector('.w-name');
    this.clockEl = this.el.querySelector('.w-clock');
    this.countEl = this.el.querySelector('.w-count');
    this.noSignal = this.el.querySelector('.w-nosignal');
    this.el.querySelector('.w-prev').addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.step(-1);
    });
    this.el.querySelector('.w-next').addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.step(1);
    });
  }

  get cameras() {
    return this.game.world.cctv || [];
  }

  toggle() {
    if (this.open) this.close();
    else this.show();
  }

  show() {
    const g = this.game;
    this.open = true;
    this.el.classList.add('show');
    document.body.classList.add('watching');
    g.audio.play('beep', null, 1.2);
    // En yakın değil, en son bakılan kamerayla açılır
    if (this.index >= this.cameras.length) this.index = 0;
  }

  close() {
    if (!this.open) return;
    this.open = false;
    this.el.classList.remove('show');
    document.body.classList.remove('watching');
    this.marks.innerHTML = '';
  }

  step(dir) {
    const n = this.cameras.length;
    if (!n) return;
    this.index = (this.index + dir + n) % n;
    this.sweep = 0;
    this.game.audio.play('beep', null, 0.8);
  }

  turn(lookX, lookY) {
    const c = this.cameras[this.index];
    if (!c || (!lookX && !lookY)) return;
    turnCamera(c, this.sweep, lookX, lookY);
    this.el.classList.add('turned'); // ipucu artık gerekmez
  }

  // Ana sahne çizildikten sonra saat ekranına kamera görüntüsü çizilir
  render(renderer, dt) {
    if (!this.open) return;
    const g = this.game;
    const cams = this.cameras;
    const t = ((g.dayNight.time % CYCLE) + CYCLE) % CYCLE;
    // Oyun saati: döngü 06:00'da başlar
    const mins = Math.floor(((t / CYCLE) * 24 * 60 + 6 * 60) % (24 * 60));
    this.clockEl.textContent = `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
    this.noSignal.style.display = cams.length ? 'none' : '';
    if (!cams.length) {
      this.nameEl.textContent = 'KAMERA YOK';
      this.countEl.textContent = '';
      return;
    }
    const c = cams[this.index];
    this.nameEl.textContent = `KAM ${this.index + 1}/${cams.length} · ${c.name.toLocaleUpperCase('tr-TR')}`;
    const r = this.screen.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return;
    this.sweep += dt;
    const cam = this.cam;
    cam.aspect = r.width / r.height;
    cam.updateProjectionMatrix();
    const { yaw, pitch } = cameraAngles(c, this.sweep);
    cam.position.set(c.pos.x + Math.sin(yaw) * LENS_FORWARD, c.pos.y, c.pos.z + Math.cos(yaw) * LENS_FORWARD);
    cam.rotation.set(pitch, yaw + Math.PI, 0, 'YXZ');
    // Direkteki kamera da izlenen yöne döner
    if (c.head) c.head.rotation.set(pitch, yaw + Math.PI, 0, 'YXZ');
    // Gece görüşü: ışığı geçici olarak artır
    const night = g.dayNight.night;
    this.el.classList.toggle('night', night > 0.4);
    const hemi = g.dayNight.hemi;
    const hemiI = hemi ? hemi.intensity : 0;
    if (hemi && night > 0.4) hemi.intensity = Math.max(hemiI, 2.4);
    const fog = g.scene.fog;
    g.scene.fog = null;
    // Kameranın kendi gövdesi görüntüyü kapatmasın
    if (c.head) c.head.visible = false;
    const H = window.innerHeight;
    renderer.setScissorTest(true);
    renderer.setScissor(r.left, H - r.bottom, r.width, r.height);
    renderer.setViewport(r.left, H - r.bottom, r.width, r.height);
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(g.scene, cam);
    renderer.autoClear = true;
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, window.innerWidth, H);
    g.scene.fog = fog;
    if (hemi) hemi.intensity = hemiI;
    if (c.head) c.head.visible = true;
    // Görüntüdeki zombiler
    let n = 0;
    const html = [];
    for (const z of g.zombies.list) {
      if (!z.alive || z.type.human || z.type.passive) continue;
      const d = z.pos.distanceTo(c.pos);
      if (d > 90) continue;
      tmp.copy(z.chestPos).project(cam);
      if (tmp.z > 1 || Math.abs(tmp.x) > 1 || Math.abs(tmp.y) > 1) continue;
      n++;
      const s = Math.max(10, Math.min(40, 900 / d)) * z.scale;
      const x = ((tmp.x + 1) / 2) * r.width;
      const y = ((1 - tmp.y) / 2) * r.height;
      html.push(`<i style="left:${x - s / 2}px;top:${y - s * 0.8}px;width:${s}px;height:${s * 1.6}px"></i>`);
    }
    this.marks.innerHTML = html.join('');
    this.countEl.textContent = n ? `${n} zombi görüldü` : 'Temiz';
    this.countEl.classList.toggle('alert', n > 0);
  }
}
