import * as THREE from 'three';
import { WEAPONS } from '../weapons/weaponData.js';
import { WEAPON_MODELS } from '../world/models.js';
import { SKINS, SKINNABLE, PALETTE, DRAW_SIZE, applySkin, clearDrawing, drawPixel, saveDrawing, setSkin, skinCanvas, skinOf, skins } from '../weapons/skins.js';

const W = 460;
const H = 170;

// Silah süsleme ekranı: silah seç, desen seç ya da 16×16 kareye kendi çizimini yap
export class SkinShop {
  constructor(game) {
    this.game = game;
    this.weapon = 'awm';
    this.color = 2;
    this.models = {};
    this.preview = document.getElementById('skin-preview');
    this.preview.width = W * 2;
    this.preview.height = H * 2;
    this.board = document.getElementById('skin-board');
    this.board.width = DRAW_SIZE * 12;
    this.board.height = DRAW_SIZE * 12;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#1c2718');
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#667766', 2));
    const sun = new THREE.DirectionalLight('#ffffff', 1.8);
    sun.position.set(2, 3, 2);
    this.scene.add(sun);
    this.camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 20);
    this.bindBoard();
  }

  bindBoard() {
    let drawing = false;
    const at = (e) => {
      const r = this.board.getBoundingClientRect();
      drawPixel(Math.floor(((e.clientX - r.left) / r.width) * DRAW_SIZE), Math.floor(((e.clientY - r.top) / r.height) * DRAW_SIZE), this.color);
      this.drawBoard();
      this.drawPreview();
    };
    this.board.addEventListener('pointerdown', (e) => {
      drawing = true;
      this.board.setPointerCapture(e.pointerId);
      at(e);
    });
    this.board.addEventListener('pointermove', (e) => drawing && at(e));
    for (const n of ['pointerup', 'pointercancel']) {
      this.board.addEventListener(n, () => {
        if (!drawing) return;
        drawing = false;
        saveDrawing();
      });
    }
  }

  open(weapon) {
    if (SKINNABLE.includes(weapon)) this.weapon = weapon;
    this.render();
  }

  // skin-w-ID: silah, skin-s-ID: desen, skin-c-N: renk, skin-clear: çizimi sil
  action(a) {
    const v = a.slice(7);
    if (a.startsWith('skin-w-') && SKINNABLE.includes(v)) this.weapon = v;
    else if (a.startsWith('skin-s-') && Object.hasOwn(SKINS, v)) {
      setSkin(this.weapon, v);
      this.game.audio.play('pickup');
    } else if (a.startsWith('skin-c-')) this.color = parseInt(v, 10);
    else if (a === 'skin-clear') clearDrawing();
    this.game.weapons.refreshSkins();
    this.render();
  }

  render() {
    const cur = skinOf(this.weapon);
    document.getElementById('skin-weapons').innerHTML = SKINNABLE.map((id) =>
      `<div class="menu-item btn${id === this.weapon ? ' sel' : ''}" data-action="skin-w-${id}">${WEAPONS[id].name}</div>`).join('');
    const grid = document.getElementById('skin-grid');
    grid.innerHTML = Object.entries(SKINS).map(([id, s]) =>
      `<div class="menu-item btn${id === cur ? ' sel' : ''}" data-action="skin-s-${id}"><i></i>${s.name}</div>`).join('');
    Object.keys(SKINS).forEach((id, k) => {
      if (id !== 'none') grid.children[k].firstChild.style.backgroundImage = `url(${this.swatch(id)})`;
    });
    document.getElementById('skin-draw').style.display = cur === 'own' ? '' : 'none';
    document.getElementById('skin-palette').innerHTML = [...PALETTE, null].map((c, i) =>
      `<div class="menu-item btn${(c ? i : -1) === this.color ? ' sel' : ''}" data-action="skin-c-${c ? i : -1}" style="${c ? `background:${c}` : ''}">${c ? '' : 'Silgi'}</div>`).join('');
    this.drawBoard();
    this.drawPreview();
  }

  swatch(id) {
    if (id === 'own') return skinCanvas(id).toDataURL();
    this.swatches = this.swatches || {};
    if (!this.swatches[id]) this.swatches[id] = skinCanvas(id).toDataURL();
    return this.swatches[id];
  }

  drawBoard() {
    const c = this.board.getContext('2d');
    const u = this.board.width / DRAW_SIZE;
    for (let i = 0; i < DRAW_SIZE * DRAW_SIZE; i++) {
      const x = i % DRAW_SIZE;
      const y = Math.floor(i / DRAW_SIZE);
      const v = skins.drawing[i];
      c.fillStyle = v < 0 ? ((x + y) % 2 ? '#dfe4e6' : '#eceff1') : PALETTE[v];
      c.fillRect(x * u, y * u, u, u);
    }
  }

  // Oyunun kendi çizicisiyle köşeye çizilir ve hemen önizleme tuvaline kopyalanır
  drawPreview() {
    const id = this.weapon;
    if (!this.models[id]) {
      const m = WEAPON_MODELS[id]();
      const b = new THREE.Box3().setFromObject(m);
      const size = b.getSize(new THREE.Vector3());
      const center = b.getCenter(new THREE.Vector3());
      const g = new THREE.Group();
      m.position.copy(center).multiplyScalar(-1);
      g.add(m);
      // Yandan görünüş, namlu sola
      g.rotation.set(0.12, Math.PI / 2 - 0.25, 0, 'XYZ');
      g.scale.setScalar(1.36 / Math.max(size.z, size.y * 2.4));
      this.models[id] = g;
      this.scene.add(g);
    }
    for (const [k, g] of Object.entries(this.models)) g.visible = k === id;
    applySkin(this.models[id], id);
    this.camera.position.set(0, 0, 1.15);
    const r = this.game.renderer;
    const dpr = r.getPixelRatio();
    const size = r.getSize(new THREE.Vector2());
    const w = Math.min(W * 2 / dpr, size.x);
    const h = Math.min(w * (H / W), size.y);
    r.setViewport(0, 0, w, h);
    r.setScissor(0, 0, w, h);
    r.setScissorTest(true);
    r.render(this.scene, this.camera);
    const gl = r.domElement;
    this.preview.getContext('2d').drawImage(gl, 0, gl.height - h * dpr, w * dpr, h * dpr, 0, 0, W * 2, H * 2);
    r.setScissorTest(false);
    r.setViewport(0, 0, size.x, size.y);
  }
}
