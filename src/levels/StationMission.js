import { STATION } from '../world/spaceStation.js';
import { SPACE_GRAVITY, SPACE_THROW_GRAVITY, QUEEN_THRESHOLDS, PHASE_CRYSTALS, queenPhase, roomCleared } from './spaceLogic.js';
import { rand } from '../core/math.js';
import { ENDINGS } from './endings.js';

// Büyük final: Kraliçe'yi öldür (zafer), istasyonu imha edip kapsülle kaç (kahraman)
// ya da teslim olan Kraliçe ile anlaş (barış)
const DESTRUCT_TIME = 45;
const SURRENDER_AT = 0.15;

// Her bölmede çıkan uzaylılar [uzaylı, drone]
const ROOM_ENEMIES = [[2, 1], [4, 2], [4, 3], [3, 0]];
const QUEEN_POS = { x: 0, z: -156 };
const CRYSTALS = { 1: [[-11, -144], [11, -144]], 2: [[0, -136], [-9, -156], [9, -156]] };

// Uzay istasyonu: uzaylıların ele geçirdiği istasyon. Bölmeleri temizle, Kraliçe'yi durdur.
export class StationMission {
  constructor(game) {
    this.game = game;
    this.level = 4;
    game.children = [];
    this.room = 0;
    this.groups = STATION.rooms.map(() => []);
    this.queen = null;
    this.phase = 1;
    this.queenDead = false;
    this.winTimer = 0;
    this.said = new Set();
    this.pulse = 0;
    this.destruct = -1; // imha sayımı (sn), -1 kapalı
    this.destructHold = 0;
    this.peaceHold = 0;
    this.ending = null; // 'victory' | 'hero' | 'peace'
    this.endTimer = 0;
    this.failed = false;
    this.sirenT = 0;
    this.reinforceT = 5;
  }

  get endingId() {
    return this.ending || (this.queenDead ? 'victory' : null);
  }

  start() {
    const g = this.game;
    const S = STATION.start;
    g.player.pos.set(S.x, 0, S.z);
    g.player.yaw = 0;
    g.player.gravity = SPACE_GRAVITY;
    g.explosives.gravity = SPACE_THROW_GRAVITY;
    this.spawnRoom(0);
    g.hud.banner('7. BÖLÜM: UZAY İSTASYONU', 4);
    g.radio.say('Komutan', 'İstasyona yanaştın! Yerçekimi düşük: zıplayınca süzülürsün, bombalar yavaş düşer.', 6);
    g.radio.say('Komutan', 'Uzaylılar istasyonu ele geçirmiş. Her bölmeyi temizle, enerji kapıları açılacak.', 6);
  }

  spawnRoom(i) {
    const g = this.game;
    const r = STATION.rooms[i];
    const [aliens, drones] = ROOM_ENEMIES[i];
    const list = this.groups[i];
    const put = (type, n) => {
      for (let k = 0, made = 0; k < 60 && made < n; k++) {
        const x = rand(r.x - r.w / 2 + 2.5, r.x + r.w / 2 - 2.5);
        // Oyuncudan uzak yarıda (kuzeyde) doğarlar
        const z = rand(r.z - r.d / 2 + 2.5, r.z - (i === 0 ? 1 : -r.d / 4));
        if (g.collision.blockedAt(x, z, 0.8, 2)) continue;
        if (Math.hypot(x - g.player.pos.x, z - g.player.pos.z) < 8) continue;
        const zb = g.zombies.spawn(type, x, z, { alerted: i > 0 });
        zb.tag = 'room' + i;
        list.push(zb);
        made++;
      }
    };
    put('alien', aliens);
    put('alienDrone', drones);
    if (i === STATION.rooms.length - 1) this.spawnQueen();
  }

  spawnQueen() {
    const g = this.game;
    this.queen = g.zombies.spawn('alienQueen', QUEEN_POS.x, QUEEN_POS.z, {});
    this.queen.tag = 'queen';
    this.queen.shielded = true;
    this.groups[this.groups.length - 1].push(this.queen);
    this.spawnCrystals(1);
    g.hud.banner('KRALİÇE!', 3);
    g.radio.say('Uzaylı Kraliçe', 'Küçük insan... Gezegenin artık bizim!', 4.5);
    g.radio.say('Komutan', 'Kraliçenin kalkanını pembe kristaller besliyor. Önce kristalleri yık!', 5);
    g.audio.play('alien', this.queen.pos, 1.4, 0.6);
  }

  spawnCrystals(phase) {
    const w = this.game.world;
    for (const [x, z] of CRYSTALS[phase] || []) w.addCrystalPylon(x, z);
  }

  get crystalsUp() {
    return (this.game.world.pylons || []).filter((p) => p.alive).length;
  }

  aliveIn(i) {
    return this.groups[i].filter((z) => z.alive).length;
  }

  objective() {
    const r = STATION.rooms[this.room];
    if (this.ending === 'peace') return 'Kraliçe ile anlaştın';
    if (this.ending === 'hero') return 'Kapsül istasyondan ayrılıyor...';
    if (this.destruct >= 0) return `İMHA: ${Math.ceil(this.destruct)} sn — yanaşma bölmesindeki kaçış kapsülüne koş!`;
    if (this.queenDead) return 'İstasyon kurtarıldı!';
    if (this.room < STATION.rooms.length - 1) return `${r.name}: uzaylıları temizle (${this.aliveIn(this.room)} kaldı)`;
    const q = this.queen;
    if (q && q.surrender) return 'Kraliçe teslim oldu: yanına gidip anlaş (E basılı) ya da işini bitir';
    if (q && q.shielded) return `Kraliçe'nin kalkanı açık — pembe kristalleri yık (${this.crystalsUp}) · ya da İMHA konsolundan istasyonu patlat`;
    return "Uzaylı Kraliçe'yi durdur! Zayıf noktası kafası · ya da İMHA konsolu";
  }

  counters() {
    const list = [];
    const last = STATION.rooms.length - 1;
    if (this.room < last) {
      const n = this.groups[this.room].length;
      const a = this.aliveIn(this.room);
      list.push({ label: 'BÖLME', value: `${this.room + 1}/${last}`, frac: a / (n || 1), color: '#e040fb' });
    }
    if (this.destruct >= 0) list.push({ label: 'İMHA', value: `${Math.ceil(this.destruct)} sn`, frac: this.destruct / DESTRUCT_TIME, color: '#ff1744', warn: this.destruct < 10 });
    const q = this.queen;
    if (q && q.alive) list.push({ label: 'KRALİÇE', value: q.shielded ? 'KALKANLI' : `%${Math.ceil((q.health / q.maxHealth) * 100)}`, frac: q.health / q.maxHealth, color: '#ff4081' });
    return list;
  }

  compassTargets() {
    const w = this.game.world;
    if (this.destruct >= 0 && w.escapePod) return [{ key: 'pod', x: w.escapePod.x, z: w.escapePod.z, label: 'KAPSÜL', cls: 'safe' }];
    if (this.queenDead || this.ending) return [];
    if (this.room === STATION.rooms.length - 1 && w.destructConsole) {
      const q = this.queen;
      const list = [{ key: 'destruct', x: w.destructConsole.x, z: w.destructConsole.z, label: 'İMHA', cls: 'car' }];
      if (q && q.alive) list.push({ key: 'queen', x: q.pos.x, z: q.pos.z, label: q.surrender ? 'ANLAŞ' : 'KRALİÇE', cls: q.surrender ? 'safe' : 'gas' });
      return list;
    }
    const q = this.queen;
    if (q && q.alive) return [{ key: 'queen', x: q.pos.x, z: q.pos.z, label: 'KRALİÇE', cls: 'gas' }];
    // En yakın canlı uzaylı ya da bölme merkezi
    const r = STATION.rooms[this.room];
    return [{ key: 'room-' + this.room, x: r.x, z: r.z, label: r.name.toLocaleUpperCase('tr-TR'), cls: 'gas' }];
  }

  saveBlock() {
    if (this.destruct >= 0) return 'İmha sayımında kaydedilemez — kapsüle koş!';
    return this.queenDead || this.ending ? 'Şu an kaydedilemez' : null;
  }

  saveState() {
    return { room: this.room, phase: this.phase, said: [...this.said] };
  }

  restoreState(d) {
    const g = this.game;
    g.player.gravity = SPACE_GRAVITY;
    g.explosives.gravity = SPACE_THROW_GRAVITY;
    this.room = Math.max(0, Math.min(STATION.rooms.length - 1, d.room || 0));
    this.phase = d.phase || 1;
    this.said = new Set(d.said || []);
    const done = { alive: false };
    this.groups = STATION.rooms.map((r, i) => {
      if (i < this.room) {
        g.world.openForceField(i);
        return [done];
      }
      const list = g.zombies.list.filter((z) => z.tag === 'room' + i || (i === STATION.rooms.length - 1 && z.tag === 'queen'));
      return list.length || i > this.room ? list : [done];
    });
    this.queen = g.zombies.list.find((z) => z.tag === 'queen') || null;
    if (this.room === STATION.rooms.length - 1 && !this.queen) this.spawnQueen();
  }

  interaction(s) {
    const g = this.game;
    const p = g.player.pos;
    const dt = g.lastDt || 1 / 30;
    const w = g.world;
    if (this.ending) return false;
    // Teslim olan Kraliçe ile anlaşma
    const q = this.queen;
    if (q && q.alive && q.surrender && q.pos.distanceTo(p) < 7) {
      if (s.interact) {
        this.peaceHold += dt / 2;
        if (this.peaceHold >= 1) this.makePeace();
      } else this.peaceHold = Math.max(0, this.peaceHold - dt);
      g.prompt = { text: 'Kraliçe ile anlaş', hold: true, progress: this.peaceHold };
      return true;
    }
    // İmha konsolu (çekirdek odası)
    const dc = w.destructConsole;
    if (dc && this.room === STATION.rooms.length - 1 && this.destruct < 0 && Math.hypot(p.x - dc.x, p.z - dc.z) < 2.6) {
      if (s.interact) {
        this.destructHold += dt / 3;
        if (this.destructHold >= 1) this.armDestruct();
      } else this.destructHold = Math.max(0, this.destructHold - dt);
      g.prompt = { text: `İstasyonu imha et (${DESTRUCT_TIME} sn içinde kapsüle koş)`, hold: true, progress: this.destructHold };
      return true;
    }
    // Kaçış kapsülü (yanaşma bölmesi)
    const pod = w.escapePod;
    if (pod && this.destruct >= 0 && Math.hypot(p.x - pod.x, p.z - pod.z) < 3) {
      g.prompt = { text: 'Kaçış kapsülüne bin!' };
      if (s.interactPressed) this.launchPod();
      return true;
    }
    return false;
  }

  armDestruct() {
    const g = this.game;
    this.destruct = DESTRUCT_TIME;
    g.hud.banner(`İMHA SAYIMI: ${DESTRUCT_TIME} SN — KAPSÜLE KOŞ!`, 4);
    g.radio.say('Bilgisayar', 'Çekirdek aşırı yükleniyor. İstasyon imha edilecek.', 4);
    g.radio.say('Komutan', 'Çılgınsın! Yanaşma bölmesindeki kaçış kapsülüne koş!', 4.5);
    g.audio.play('siren', null, 0.8);
    g.input.rumble(0.6, 0.6, 400);
  }

  launchPod() {
    const g = this.game;
    this.ending = 'hero';
    this.endTimer = 0;
    g.hud.banner('KAPSÜL AYRILDI!', 3);
    g.audio.play('launch', null, 0.8);
    g.addShake(0.8);
    const fade = document.getElementById('fade');
    fade.classList.add('white');
    setTimeout(() => fade.classList.add('show'), 1500);
  }

  // Kraliçe teslim olur: kendisi ve uzaylılar saldırmayı bırakır
  surrender() {
    const g = this.game;
    const q = this.queen;
    q.surrender = true;
    q.shielded = false;
    for (const z of g.zombies.list) if (z.alive && z.type.alien) z.surrender = true;
    g.hud.banner('KRALİÇE TESLİM OLUYOR!', 4);
    g.radio.say('Uzaylı Kraliçe', 'Dur! Yeter... Anlaşalım. Virüsü geri çekerim, gezegeninizi terk ederiz.', 5.5);
    g.radio.say('Komutan', 'Karar senin: yanına git ve anlaş, ya da işini bitir.', 4.5);
  }

  makePeace() {
    const g = this.game;
    this.ending = 'peace';
    this.endTimer = 0;
    this.queen.shielded = true;
    g.hud.banner('BARIŞ', 4);
    g.radio.say('Uzaylı Kraliçe', 'Sözümü tutacağım, insan. Gemilerimiz yarın ayrılacak.', 5);
    // Diğer uzaylılar ışınlanıp gider
    for (const z of g.zombies.list) {
      if (!z.alive || z === this.queen) continue;
      g.particles.emit({ pos: z.chestPos, count: 12, colors: ['#e040fb', '#00e5ff', '#fff'], speed: 3, up: 2, life: 0.8, size: 0.12, glow: true, gravity: -1 });
      z.alive = false;
      z.removed = true;
      g.scene.remove(z.mesh);
    }
  }

  sayOnce(key, from, text, sec) {
    if (this.said.has(key)) return;
    this.said.add(key);
    this.game.radio.say(from, text, sec);
  }

  update(dt) {
    const g = this.game;
    const w = g.world;
    const last = STATION.rooms.length - 1;
    g.lastDt = dt;
    // Bölme temizlendi: enerji kapısı açılır, sonraki bölmede uzaylılar belirir
    if (this.room < last && roomCleared(this.groups[this.room])) {
      w.openForceField(this.room);
      g.audio.play('door', null, 1);
      this.room++;
      g.hud.banner(this.room === last ? 'ÇEKİRDEK ODASI AÇILDI' : 'BÖLME TEMİZLENDİ — KAPI AÇILDI', 3);
      if (this.room === 1) g.radio.say('Komutan', 'Güzel! Laboratuvarda daha fazlası var. Uçan droneler yaklaşınca patlar, uzaktan vur!', 5.5);
      if (this.room === 2) g.radio.say('Komutan', 'Sera bölmesi. Uzaylı sarmaşıklar her yeri sarmış. Dikkat et!', 5);
      this.spawnRoom(this.room);
    }
    const q = this.queen;
    if (q) {
      q.shielded = q.alive && this.crystalsUp > 0;
      if (q.shieldMesh) q.shieldMesh.visible = q.shielded;
      if (q.alive) {
        const want = queenPhase(q.health / q.maxHealth);
        if (want > this.phase) this.nextPhase(this.phase + 1);
        if (q.pos.distanceTo(g.player.pos) < 35) this.sayOnce('queen-near', 'Uzaylı Kraliçe', 'Zombiler sadece başlangıçtı!', 4);
      } else if (!this.queenDead) {
        this.queenDied();
      }
    }
    // Çekirdek nabız gibi parlar
    this.pulse += dt;
    if (w.alienCore) {
      w.alienCore.rotation.y += dt * (this.queenDead ? 0 : 0.8);
      w.alienCore.material.emissiveIntensity = this.queenDead ? 0.1 : 1.2 + Math.sin(this.pulse * 3) * 0.5;
    }
    if (w.earth) w.earth.rotation.y += dt * 0.01;
    // Kraliçe çok zayıflayınca teslim olur
    if (q && q.alive && !q.surrender && !this.ending && this.phase >= 3 && q.health / q.maxHealth <= SURRENDER_AT) this.surrender();
    if (q && q.surrender && q.alive) q.shielded = this.ending === 'peace';
    // İmha sayımı
    if (this.destruct >= 0 && this.ending !== 'hero') {
      this.destruct -= dt;
      this.sirenT -= dt;
      if (this.sirenT <= 0) {
        this.sirenT = 1.3;
        g.audio.play('siren', null, 0.6);
      }
      if (w.destructConsole) w.destructConsole.button.visible = Math.sin(this.pulse * 10) > 0;
      // Takviye uzaylılar
      this.reinforceT -= dt;
      if (this.reinforceT <= 0) {
        this.reinforceT = 6;
        const room = STATION.rooms[1 + Math.floor(Math.random() * 2)];
        const x = room.x + rand(-6, 6);
        const z = room.z + rand(-5, 5);
        if (!g.collision.blockedAt(x, z, 0.8, 2)) g.zombies.spawn(Math.random() < 0.5 ? 'alienDrone' : 'alien', x, z, { alerted: true });
      }
      if (this.destruct <= 10) this.sayOnce('ten', 'Bilgisayar', 'On saniye!', 2);
      if (this.destruct <= 0) {
        // Kapsüle yetişemedin
        this.failed = true;
        this.destruct = -1;
        const fade = document.getElementById('fade');
        fade.classList.add('white', 'show');
        setTimeout(() => fade.classList.remove('show'), 700);
        g.audio.play('nuke');
        g.player.takeDamage(99999, null);
      }
    }
    // Sonlar: kapsül ya da barış
    if (this.ending === 'hero' || this.ending === 'peace') {
      g.player.health = Math.max(g.player.health, 1);
      this.endTimer += dt;
      if (this.endTimer > 4) return 'win';
      return null;
    }
    if (this.queenDead && this.destruct < 0) {
      this.winTimer += dt;
      if (this.winTimer > 4.5) return 'win';
    }
    return null;
  }

  nextPhase(phase) {
    const g = this.game;
    const q = this.queen;
    this.phase = phase;
    // Tek atışla aşama atlanmasın: can bir sonraki eşiğin üstünde tutulur
    const floor = QUEEN_THRESHOLDS[phase - 1];
    if (floor) q.health = Math.max(q.health, floor * q.maxHealth + 1);
    if (PHASE_CRYSTALS[phase] > 0) {
      this.spawnCrystals(phase);
      g.hud.banner('KRALİÇE YENİ KALKAN AÇTI!', 3);
    } else {
      g.hud.banner('KRALİÇE ÖFKELENDİ!', 3);
    }
    g.radio.say('Uzaylı Kraliçe', phase === 2 ? 'Gelin çocuklarım!' : 'YETER! Hepiniz yok olacaksınız!', 3.5);
    g.audio.play('alien', q.pos, 1.4, 0.6);
    // Çağrılan uzaylılar
    const n = phase === 2 ? 3 : 2;
    const d = phase === 2 ? 2 : 5;
    for (let i = 0; i < n + d; i++) {
      const a = (i / (n + d)) * Math.PI * 2;
      const x = q.pos.x + Math.sin(a) * 9;
      const z = q.pos.z + Math.cos(a) * 9;
      if (Math.abs(x) > 17 || z > -126 || z < -158 || g.collision.blockedAt(x, z, 0.7, 2)) continue;
      g.zombies.spawn(i < n ? 'alien' : 'alienDrone', x, z, { alerted: true }).tag = 'summon';
    }
  }

  queenDied() {
    const g = this.game;
    this.queenDead = true;
    // İmha sayımı sürüyorsa yine de kapsüle koşmak gerekir
    if (this.destruct >= 0) {
      g.hud.banner('KRALİÇE ÖLDÜ — ŞİMDİ KAPSÜLE KOŞ!', 4);
      return;
    }
    g.hud.banner('KRALİÇE ÖLDÜ!', 4);
    g.radio.say('Komutan', 'Kraliçe öldü! Uzaylıların bağlantısı koptu... Dünyadaki zombiler duruyor! Başardın!', 6);
    g.addShake(0.8);
    g.input.rumble(0.8, 0.8, 1200);
    // Kalan uzaylılar çöker
    for (const z of g.zombies.list) {
      if (!z.alive || z === this.queen) continue;
      g.zombies.damage(z, 9999, 'body', 'bullet');
    }
    if (this.queen) g.particles.explosion(this.queen.pos.clone().setY(2), 8);
  }

  endText(win) {
    if (win) {
      const e = ENDINGS[this.endingId || 'victory'];
      return { title: e.title, sub: `${e.sub} Ama Ay'dan garip bir sinyal geliyor...` };
    }
    if (this.failed) return { title: 'İSTASYONLA BİRLİKTE YANDIN', sub: 'İmha sayımı bitti ama kaçış kapsülüne yetişemedin.' };
    return { title: 'ÖLDÜN', sub: 'Uzaylılar istasyonu elinde tuttu...' };
  }

  dispose() {
    document.getElementById('fade').classList.remove('white', 'show');
  }
}

export { QUEEN_POS };
