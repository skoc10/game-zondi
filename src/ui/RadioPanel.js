import * as THREE from 'three';
import { COMMANDS, orderText, labelZones } from '../entities/squadOrders.js';

const esc = (t) => String(t).replace(/[<>&"]/g, '');

// El telsizi: birliğe A, B, C bölgeleri ve komutlar gönderilir. Oyun arkada sürer.
export class RadioPanel {
  constructor(game) {
    this.game = game;
    this.open = false;
    this.who = 0; // 0: bütün birlik, sonrakiler tek tek üyeler
    this.index = 0;
    this.marks = new Map();
    this.html = '';
    this.el = document.getElementById('squad-radio');
    this.el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const t = e.target.closest('[data-cmd],[data-who],[data-close]');
      if (!t || !this.open) return;
      e.preventDefault();
      if (t.dataset.who) this.who = Number(t.dataset.who);
      else if (t.dataset.cmd) this.send(Number(t.dataset.cmd));
      else this.close();
    });
  }

  get squad() {
    return (this.game.mission && this.game.mission.squad) || null;
  }

  get members() {
    return this.squad ? this.squad.members.filter((a) => a.joined) : [];
  }

  get zones() {
    const m = this.game.mission;
    return this.members.length && m.zones ? labelZones(m.zones()) : [];
  }

  toggle() {
    if (this.open) {
      this.close();
      return;
    }
    const g = this.game;
    if (!this.members.length) {
      g.hud.toast(this.squad ? 'Telsizde kimse yok: önce Yüzbaşı Defne ile tanış' : 'Telsizde kimse yok: birliğin 4. bölümde kuruluyor');
      g.audio.play('empty');
      return;
    }
    g.watch.close();
    this.open = true;
    this.who = Math.min(this.who, this.members.length);
    this.el.classList.add('show');
    document.body.classList.add('radioing');
    g.audio.play('radio');
  }

  close() {
    this.open = false;
    this.html = '';
    this.el.classList.remove('show');
    document.body.classList.remove('radioing');
  }

  reset() {
    this.close();
    this.who = 0;
    this.index = 0;
    this.clearMarks();
  }

  // Panel açıkken yön tuşları, sayılar, tekerlek ve ateş tuşu telsizi kullanır; yürüme ve bakış serbest
  input(s) {
    const n = COMMANDS.length;
    if (s.navUp) this.index = (this.index + n - 1) % n;
    if (s.navDown) this.index = (this.index + 1) % n;
    const w = this.members.length + 1;
    if (s.camPrev) this.who = (this.who + w - 1) % w;
    if (s.camNext) this.who = (this.who + 1) % w;
    const pick = s.key >= 0 && s.key < n ? s.key : s.navOk ? this.index : -1;
    const back = s.padActive && s.reload;
    for (const k of ['fire', 'firePressed', 'mouseFire', 'next', 'prev', 'detonate', 'secondary', 'reload', 'eat', 'drink', 'inventory', 'watch', 'silencer', 'drop']) s[k] = false;
    if (s.padActive) s.jump = false;
    s.key = -1;
    if (pick >= 0) this.send(pick);
    else if (back) this.close();
  }

  send(i) {
    const g = this.game;
    const cmd = COMMANDS[i];
    const members = this.members;
    const target = this.who ? members[this.who - 1] : null;
    const zone = cmd.zone ? this.zones.find((z) => z.id === cmd.zone) : null;
    if (cmd.zone && !zone) {
      g.hud.toast('Şu an gönderilecek bölge yok');
      return;
    }
    const list = target ? [target] : members;
    // Ateş kes / ateş serbest aynı komutla değişir
    const off = cmd.id === 'fire' && list.every((a) => a.holdFire);
    g.radio.say('Sen', orderText(target ? target.name : null, cmd.id, off), 1.8);
    this.squad.command(list, cmd.id, { zone, off });
    this.close();
  }

  // Pusula: panel açıkken üç bölge, kapalıyken sadece birinin gittiği bölgeler
  compassTargets() {
    const used = new Set(this.members.map((a) => a.zoneId).filter(Boolean));
    return this.zones.filter((z) => this.open || used.has(z.id)).map((z) => ({ key: 'zone-' + z.id, x: z.x, z: z.z, label: z.id, cls: 'zone-' + z.id }));
  }

  update() {
    this.updateMarks();
    if (this.open && !this.members.length) this.close();
    if (!this.open) return;
    const g = this.game;
    const p = g.player.pos;
    const members = this.members;
    this.who = Math.min(this.who, members.length);
    const zones = new Map(this.zones.map((z) => [z.id, z]));
    const targets = this.who ? [members[this.who - 1]] : members;
    const tabs = ['HERKES', ...members.map((a) => a.name.toLocaleUpperCase('tr-TR'))]
      .map((t, i) => `<b data-who="${i}" class="${i === this.who ? 'on' : ''}">${esc(t)}</b>`).join('');
    const enemies = (z) => {
      const n = this.squad.enemiesNear(z.x, z.z);
      return n ? `${n} zombi` : 'temiz';
    };
    const rows = COMMANDS.map((c, i) => {
      const z = c.zone && zones.get(c.zone);
      const label = c.id === 'fire' && targets.every((a) => a.holdFire) ? c.labelOff : c.label;
      const info = z ? `${esc(z.name)} · ${Math.round(Math.hypot(z.x - p.x, z.z - p.z))} m · ${enemies(z)}` : '';
      return `<div data-cmd="${i}" class="r-row${i === this.index ? ' on' : ''}${c.zone && !z ? ' off' : ''}"><i>${i + 1}</i><span>${label}</span>${z ? `<small><em style="background:${z.color}"></em>${info}</small>` : ''}</div>`;
    }).join('');
    const log = g.radio.log.slice(-4).map((m) => `<p class="${m.from === 'Sen' ? 'me' : ''}"><b>${esc(m.from)}:</b> ${esc(m.text)}</p>`).join('');
    const pad = g.input.lastDevice === 'pad';
    const hint = pad ? 'D-pad: seç · A: gönder · B: kapat' : g.input.lastDevice === 'touch' ? 'Dokun: gönder' : '1–8 ya da ↑ ↓ ve Enter: gönder · ← →: kişi · M: kapat';
    const html = `<div class="r-head"><span>TELSİZ</span><span data-close="1" class="r-close">✕</span></div><div class="r-tabs">${tabs}</div>${rows}<div class="r-log">${log}</div><div class="r-hint">${hint}</div>`;
    if (html !== this.html) {
      this.html = html;
      this.el.innerHTML = html;
    }
  }

  // Bölgelerin yerdeki halkası ve havada duran harfi
  updateMarks() {
    const want = new Map(this.compassTargets().map((t) => [t.label, t]));
    if (this.scene !== this.game.scene) {
      this.marks.clear(); // eski sahneyle birlikte gitti
      this.scene = this.game.scene;
    }
    for (const [id, m] of this.marks) {
      if (want.has(id)) continue;
      this.scene.remove(m);
      this.marks.delete(id);
    }
    const colors = new Map(this.zones.map((z) => [z.id, z.color]));
    const p = this.game.player.pos;
    for (const [id, t] of want) {
      let m = this.marks.get(id);
      if (!m) {
        m = zoneMark(id, colors.get(id));
        this.scene.add(m);
        this.marks.set(id, m);
      }
      m.position.set(t.x, 0, t.z);
      const d = Math.hypot(p.x - t.x, p.z - t.z);
      m.userData.label.scale.setScalar(Math.min(9, Math.max(1.6, d * 0.06)));
      m.userData.label.position.y = 3 + Math.min(9, d * 0.06) + Math.sin(performance.now() / 500) * 0.15;
    }
  }

  clearMarks() {
    for (const m of this.marks.values()) if (this.scene) this.scene.remove(m);
    this.marks.clear();
  }
}

function zoneMark(id, color) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(3.4, 3.8, 40),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false, fog: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  g.add(ring);
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = color;
  x.beginPath();
  x.arc(64, 64, 58, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = '#111';
  x.font = 'bold 84px sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(id, 64, 70);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  // Harf duvarların arkasından da görünür
  const label = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, transparent: true, fog: false, opacity: 0.9 }));
  g.add(label);
  g.userData.label = label;
  return g;
}
