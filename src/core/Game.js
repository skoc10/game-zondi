import * as THREE from 'three';
import { Input } from './Input.js';
import { isTouchDevice } from './Touch.js';
import { CollisionWorld } from './Collision.js';
import { World, GAS_SPOTS, CAR_POS, GAS_REQUIRED } from '../world/World.js';
import { destroyPylon } from '../world/facility.js';
import { SpaceWorld, StaticLighting } from '../world/spaceStation.js';
import { Demolition } from '../world/demolish.js';
import { applySkin } from '../weapons/skins.js';
import { SkinShop } from '../ui/SkinShop.js';
import { starterWeapons } from '../levels/loadouts.js';
import { LabWorld } from '../world/undergroundLab.js';
import { MoonWorld, CaveWorld, MOON } from '../world/moon.js';
import { LAUNCH } from '../world/launchSite.js';
import { generateLayout, setLayout, shiftPoint } from '../world/layout.js';
import { resetLayoutConstants, applyLayoutConstants } from '../world/applyLayout.js';
import { DayNight, NIGHT_START, CYCLE } from '../world/DayNight.js';
import { BOX_GEO } from '../world/materials.js';
import { Particles } from '../fx/Particles.js';
import { Sound } from '../audio/Sound.js';
import { Player } from '../player/Player.js';
import { Inventory } from '../player/Inventory.js';
import { PickupManager, pickupLabel } from '../entities/Pickup.js';
import { ZombieManager } from '../entities/Zombie.js';
import { Spawner } from '../entities/Spawner.js';
import { Explosives } from '../entities/Explosives.js';
import { WeaponSystem } from '../weapons/WeaponSystem.js';
import { VehicleManager } from '../vehicles/VehicleManager.js';
import { WEAPONS, SLOTS, DROP_AMMO, BOX_AMMO, AMMO, KEY_GROUPS, THROWABLES, ITEM_MAX } from '../weapons/weaponData.js';
import { HUD } from '../ui/HUD.js';
import { Menu } from '../ui/Menu.js';
import { Radio } from '../ui/Radio.js';
import { RadioPanel } from '../ui/RadioPanel.js';
import { Watch } from '../ui/Watch.js';
import { RescueMission } from '../levels/RescueMission.js';
import { ReactorMission } from '../levels/ReactorMission.js';
import { LaunchMission } from '../levels/LaunchMission.js';
import { StationMission } from '../levels/StationMission.js';
import { SquadMission } from '../levels/SquadMission.js';
import { UndergroundMission } from '../levels/UndergroundMission.js';
import { MoonMission } from '../levels/MoonMission.js';
import { CaveMission } from '../levels/CaveMission.js';
import { SurvivalMission } from '../levels/SurvivalMission.js';
import { SURVIVAL_LEVEL, loadRecord, formatSurvival } from '../levels/survivalLogic.js';
import { QUEST_ITEMS } from '../entities/questItems.js';
import { AnimalManager } from '../entities/Animals.js';
import { PropManager } from '../entities/Props.js';
import { ENDINGS, ESCAPE_NAMES, ALL_ENDINGS, unlockEnding } from '../levels/endings.js';
import { PARTS, PART_IDS, PARTS_MAX, REPAIR_TIME, DAMAGED_SPOTS, choosePart, partCount } from '../vehicles/parts.js';
import { GEAR, GEAR_SLOTS, SLOT_NAMES, BAG_MAX, FLASH_LEVELS, gearStats, equip, unequip, dropFromBag, pickUpGear } from '../player/gear.js';
import { loadProgress, saveProgress, unlockLevel, isUnlocked } from './Progress.js';
import { chapterOf, chapterByAction, nextChapter } from '../levels/story.js';
import { applyLoadout } from '../levels/loadouts.js';
import { loadSave, writeSave, clearSave, saveMatches, saveBlockReason, captureSave, applySave } from './SaveGame.js';
import { canSilence } from '../weapons/noise.js';
import { randInt, chance, pickWeighted, rand, formatTime } from './math.js';

// Açık dünya dışındaki sahneler: kendi dünyası, ışığı ve görevi. Rastgele harita ve zombi doğurucu yoktur.
const SPECIAL_SCENES = {
  '4-space': { World: SpaceWorld, Mission: StationMission, light: {} },
  7: { World: LabWorld, Mission: UndergroundMission, light: { sky: '#d9ffe0', ground: '#1c2a22', power: 0.75, back: '#050a07', near: 40, far: 200, label: 'Yerin altında', icon: '▼', night: 0.45 } },
  8: { World: MoonWorld, Mission: MoonMission, light: { sky: '#dfe6ff', ground: '#565a66', power: 0.75, near: 140, far: 420, label: "Ay'da", icon: '☾', sun: '#fff8e7' }, vehicles: [['rover', MOON.rover.x, MOON.rover.z, 0]] },
  9: { World: CaveWorld, Mission: CaveMission, light: { sky: '#cfd8ff', ground: '#2c2840', power: 0.9, back: '#07060d', near: 50, far: 220, label: 'Mağarada', icon: '☾', night: 0.4 } },
};

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    // Tablet/telefonda daha hafif çizim: kenar yumuşatma ve gölgeler kapalı, düşük çözünürlük
    this.mobile = isTouchDevice();
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !this.mobile, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.mobile ? 1 : 1.5));
    this.renderer.shadowMap.enabled = !this.mobile;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.input = new Input(canvas);
    this.audio = new Sound();
    this.inventory = new Inventory();
    this.hud = new HUD();
    this.menu = new Menu(this);
    this.radio = new Radio(this);
    this.watch = new Watch(this);
    this.command = new RadioPanel(this);
    this.level = 1;
    this.state = 'menu';
    this.menuReturn = 'menu-main';
    this.last = 0;

    this.buildScene();
    this.enterMenuBackground();

    window.addEventListener('resize', () => this.resize());
    this.resize();
    this.input.onLockChange = (locked) => {
      if (!locked && this.state === 'playing') this.pause();
    };
    canvas.addEventListener('click', () => {
      if (this.state === 'playing' && this.input.lastDevice === 'kbm') this.input.requestLock();
    });
    // Dokunmatikte eşya çubuğuna dokunarak silah seçimi
    this.hud.slotEls.forEach((el, i) => el.addEventListener('pointerdown', () => {
      if (!this.input.touch) return;
      // Eldeki silaha dokununca aynı tuştaki bir sonrakine geçer
      const have = this.inventory.ownedOfKey(KEY_GROUPS.findIndex((group) => group.includes(SLOTS[i])));
      const next = i === this.inventory.active ? have[(have.indexOf(SLOTS[i]) + 1) % have.length] : SLOTS[i];
      this.input.touch.slot = SLOTS.indexOf(next);
    }));
    const wake = () => this.audio.resume();
    window.addEventListener('keydown', wake);
    window.addEventListener('mousedown', wake);
    requestAnimationFrame((t) => this.loop(t));
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.weapons.vmCamera.aspect = w / h;
    this.weapons.vmCamera.updateProjectionMatrix();
  }

  disposeScene() {
    if (!this.scene) return;
    this.scene.traverse((o) => {
      if (o.geometry && o.geometry !== BOX_GEO) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) if (m && m.map) m.map.dispose();
    });
    this.renderer.renderLists.dispose();
  }

  // sub 'space': 4. bölümün uzay istasyonu sahnesi
  // seed: rastgele haritanın tohumu (0 = özgün harita)
  buildScene(level = 1, sub = null, seed = this.newSeed()) {
    if (this.watch) this.watch.close();
    if (this.command) this.command.reset();
    if (this.mission) this.mission.dispose();
    this.mission = null;
    this.children = [];
    this.deadChild = null;
    this.level = level;
    this.sub = sub;
    const special = SPECIAL_SCENES[sub ? `${level}-${sub}` : level] || null;
    this.radio.clear();
    this.disposeScene();
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 400);
    this.scene.add(this.camera);
    this.collision = new CollisionWorld();
    // Harita yerleşimi: özgün sabitlere dön, yeni yerleşimi kur, dünyayı kur ve sabitleri taşı
    this.seed = special ? 0 : seed;
    resetLayoutConstants();
    setLayout(special ? null : generateLayout(this.seed, level));
    this.world = special ? new special.World(this.scene, this.collision, level) : new World(this.scene, this.collision, level, this.seed);
    if (!special) applyLayoutConstants();
    this.dayNight = special ? new StaticLighting(this.scene, special.light) : new DayNight(this.scene);
    this.particles = new Particles(this.scene);
    this.player = new Player(this.camera, this.collision, this.audio);
    this.pickups = new PickupManager(this.scene);
    this.pickups.pickAmmo = () => this.inventory.ammoPickupKind();
    this.zombies = new ZombieManager(this.scene, this.collision, this);
    // Hayatta kalma modunda geyikler
    this.animals = level === SURVIVAL_LEVEL ? new AnimalManager(this) : null;
    this.props = new PropManager(this);
    this.demolition = new Demolition(this);
    this.spawner = new Spawner(this.zombies, this.collision);
    this.explosives = new Explosives(this.scene, this);
    this.weapons = new WeaponSystem(this);
    // 2. bölümde mavi araba sürülebilir araç olarak gelir
    const extra = {
      2: [['sedan', CAR_POS.x, CAR_POS.z, 0]],
      3: [['sedan', ...shiftPoint(7, 174), Math.PI / 2], ['jeep', ...shiftPoint(-6, 176), Math.PI / 2]],
      6: [['jeep', ...shiftPoint(7, 174), Math.PI / 2], ['sedan', ...shiftPoint(-6, 176), Math.PI / 2]],
      4: [['jeep', LAUNCH.start.x + 4, LAUNCH.start.z + 4, Math.PI / 2]],
    }[level] || [];
    this.vehicles = new VehicleManager(this, special ? special.vehicles || [] : extra, !special);
    // 1. bölümde helikopter ve uçağın deposu boş: ancak benzin bidonlarıyla dolar
    if (level === 1) {
      for (const v of this.vehicles.list) {
        if (v.typeKey === 'heli' || v.typeKey === 'plane') {
          v.state.fuel = 0;
          v.dryTank = true;
        }
      }
    }
    // Haritadaki bazı araçlar hasarlı bulunur; parçayla tamir edilir
    if (!special) for (const [i, hp] of Object.entries(DAMAGED_SPOTS)) this.vehicles.list[i].hp *= hp;
    this.repair = null;
    this.inventory.reset();
    if (level === 1) GAS_SPOTS.forEach((s, i) => this.pickups.spawn('gas', s.x, s.z, { spot: i }));
    // Özel sahnelerde zombi doğurucu yok
    if (special) this.spawner.disabled = true;
    else {
      this.spawner.populate();
      this.scatterGear();
      this.scatterParts();
      this.props.scatter();
    }
    this.gasDelivered = 0;
    // 1. bölüm: benzin hangi kaçış aracına dökülürse o araçla kaçılır
    this.escapeFuel = { car: 0, heli: 0, plane: 0, boat: 0 };
    this.escapeKind = 'car';
    this.pour = 0;
    this.shake = 0;
    this.prompt = null;
    this.wasNight = false;
    this.deathTimer = 0;
    this.escapeTime = 0;
    this.nights = 0;
    this.stats = { kills: 0, headshots: 0, explosionKills: 0, roadkills: 0, explosions: 0, time: 0 };
    if (level === 2) this.mission = new RescueMission(this);
    else if (level === 3) this.mission = new ReactorMission(this);
    else if (special) this.mission = new special.Mission(this);
    else if (level === 4) this.mission = new LaunchMission(this);
    else if (level === 6) this.mission = new SquadMission(this);
    else if (level === SURVIVAL_LEVEL) this.mission = new SurvivalMission(this);
    if (this.weapons) this.resize();
  }

  // Her doğuşta farklı harita; testlerde fixedLayout ile özgün harita
  newSeed() {
    return this.fixedLayout ? 0 : 1 + Math.floor(Math.random() * 2147483000);
  }

  enterMenuBackground() {
    // Ana menü arkasında alacakaranlıkta dolaşan zombiler
    this.state = 'menu';
    this.player.alive = false;
    this.dayNight.time = 222;
    this.hud.show(false);
    // Kayıtlı ilerleme varsa "Devam et" görünür
    // Bölüm içi kayıt varsa ondan, yoksa bölüm ilerlemesinden devam
    const save = loadSave();
    const prog = save || loadProgress();
    const cont = document.getElementById('btn-continue');
    cont.style.display = prog ? '' : 'none';
    if (prog) {
      const name = prog.level === SURVIVAL_LEVEL ? 'HAYATTA KAL' : `${chapterOf(prog.level, prog.sub).no}. BÖLÜM`;
      cont.textContent = `DEVAM ET: ${name}${save ? ' · KAYIT' : ''}`;
    }
    const rec = loadRecord();
    document.getElementById('survival-record').textContent = rec
      ? `Rekor: ${formatSurvival(rec.seconds)} hayatta kalma`
      : 'Aç, susuz ve zombilerin arasında ne kadar dayanabilirsin?';
    this.menu.open('menu-main');
  }

  // carry: önceki bölümden taşınan eşya/can; yoksa bölümün hazır eşyaları verilir
  newGame(level = 1, carry = null, sub = null) {
    this.enterFullscreen();
    this.audio.stopEngine();
    this.buildScene(level, sub);
    this.state = 'playing';
    this.menu.close();
    this.hud.show(true);
    document.getElementById('fade').classList.remove('show');
    if (carry) {
      this.inventory.restore(carry.inventory);
      this.player.health = Math.max(60, Math.min(100, carry.health || 100));
      this.player.armor = Math.max(0, Math.min(100, carry.armor || 0));
    } else {
      applyLoadout(level, this.inventory, this.player, sub);
    }
    this.applyGear();
    if (this.mission) {
      this.mission.start();
    } else {
      this.hud.banner('BENZİNİ BUL!', 3);
      this.hud.toast('Elinde sadece levye ve fener var. Silahlı zombilerden silah al!');
    }
    this.dropStarters(level);
    // Bölüm başında otomatik kayıt: ölünce en azından buradan devam edilir
    writeSave(captureSave(this));
    if (this.input.lastDevice === 'kbm') this.input.requestLock();
    this.audio.resume();
  }

  // Bölümün yeni silahları oyuncunun yanında yerde bekler (elinde yoksa)
  dropStarters(level) {
    const p = this.player.pos;
    let a = this.player.yaw + 0.7;
    for (const [weapon, ammo] of starterWeapons(level)) {
      if (this.inventory.owned[weapon]) continue;
      for (let k = 0; k < 24; k++) {
        a += 0.8;
        const d = 2.4 + k * 0.12;
        const x = p.x - Math.sin(a) * d;
        const z = p.z - Math.cos(a) * d;
        if (this.collision.blockedAt(x, z, 0.5, 1.5)) continue;
        this.pickups.spawn('weapon', x, z, { weapon, ammo, persist: true });
        break;
      }
    }
  }

  // Telefonda tam ekran ve yatay yön (dokunuşla başlatılan oyunda)
  enterFullscreen() {
    if (this.input.lastDevice !== 'touch') return;
    const el = document.documentElement;
    try {
      if (!document.fullscreenElement && el.requestFullscreen) {
        el.requestFullscreen({ navigationUI: 'hide' }).then(() => {
          if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
        }).catch(() => {});
      }
    } catch {
      // iPhone Safari tam ekranı desteklemez; oyun yine çalışır
    }
  }

  // Dokunmatik butonların görünürlüğü oyunun durumuna göre
  updateTouchUI(menuOpen) {
    const t = this.input.touch;
    if (!t) return;
    const touching = this.input.lastDevice === 'touch';
    document.body.classList.toggle('touch', touching);
    const v = this.player.vehicle;
    t.setContext({
      visible: touching && this.state === 'playing' && !menuOpen && this.player.alive,
      vehicle: v ? v.spec.kind : null,
      survival: this.level === SURVIVAL_LEVEL,
      squad: this.command.members.length > 0,
      c4: this.explosives.placed.some((p) => p.kind === 'c4') || this.inventory.activeId === 'c4',
    });
  }

  // Kayıttan devam: sahne baştan kurulur, kayıttaki durum yüklenir
  loadGame(save) {
    this.enterFullscreen();
    this.audio.stopEngine();
    this.buildScene(save.level, save.sub || null, Number.isInteger(save.seed) ? save.seed : 0);
    this.state = 'playing';
    this.menu.close();
    this.hud.show(true);
    document.getElementById('fade').classList.remove('show');
    applySave(this, save);
    this.applyGear();
    this.hud.banner('KAYITTAN DEVAM', 2.5);
    if (this.input.lastDevice === 'kbm') this.input.requestLock();
    this.audio.resume();
  }

  // İstenen yerde kayıt (K / kolda Back-Select)
  saveGame() {
    const reason = saveBlockReason(this);
    if (reason) {
      this.hud.toast(reason);
      this.audio.play('empty');
      return false;
    }
    if (!writeSave(captureSave(this))) {
      this.hud.toast('Kaydedilemedi (tarayıcı depolaması kapalı)');
      return false;
    }
    this.hud.toast('Oyun kaydedildi ✓');
    this.hud.flashSave();
    this.audio.play('pickup');
    return true;
  }

  hitChild(amount, fromPos, child) {
    if (child) child.takeDamage(amount, fromPos);
  }

  onChildDied(child) {
    if (this.deadChild) return;
    this.deadChild = child;
    if (this.mission) this.mission.deadChild = child;
    this.hud.banner(`${child.name.toUpperCase()} ÖLDÜ`, 3);
    this.childDeadTimer = 0;
  }

  damagePylon(pylon, dmg) {
    if (!pylon.alive) return;
    pylon.hp -= dmg;
    this.particles.emit({ pos: pylon.pos.clone().setY(3.2), count: 5, colors: ['#ea80fc', '#d500f9'], speed: 3, life: 0.4, size: 0.1, glow: true });
    this.audio.play('shield', pylon.pos, 0.6);
    if (pylon.hp <= 0) {
      destroyPylon(this.world, pylon);
      this.explosives.explode(pylon.pos.clone().setY(2), 3.5, 40);
      this.hud.toast(pylon.toast || 'Kalkan direği yıkıldı!');
    }
  }

  breakBarricade(bar) {
    if (!bar.alive) return;
    this.world.removeBarricade(bar);
    this.audio.play('wood', bar.pos, 1.3);
    this.particles.emit({ pos: bar.pos.clone(), count: 22, colors: ['#8d6e3f', '#5d4325', '#a1887f'], speed: 5, up: 3, life: 1.2, size: 0.16, gravity: 14 });
    this.hud.toast('Kapı açıldı!');
  }

  pause() {
    if (this.state !== 'playing') return;
    this.watch.close();
    this.state = 'paused';
    this.audio.stopEngine();
    this.audio.setPouring(false);
    this.input.exitLock();
    this.menuReturn = 'menu-pause';
    document.getElementById('pause-status').textContent = '';
    document.getElementById('btn-pause-load').style.display = saveMatches(loadSave(), this.level, this.sub) ? '' : 'none';
    this.menu.open('menu-pause');
  }

  resume() {
    this.state = 'playing';
    if (this.player.vehicle) this.audio.startEngine(this.player.vehicle.typeKey);
    this.menu.close();
    if (this.input.lastDevice === 'kbm') this.input.requestLock();
  }

  menuAction(action) {
    switch (action) {
      case 'play':
        this.newGame(1);
        break;
      case 'survival':
        this.newGame(SURVIVAL_LEVEL);
        break;
      case 'restart': {
        // Kayıt bu bölüme aitse eşyalarla, değilse hazır eşyalarla baştan
        const prog = loadProgress();
        const same = prog && prog.level === this.level && (prog.sub || null) === (this.sub || null);
        this.newGame(this.level, same ? prog : null, this.sub);
        break;
      }
      case 'continue': {
        const save = loadSave();
        if (save) {
          this.loadGame(save);
          break;
        }
        const prog = loadProgress();
        if (prog) this.newGame(prog.level, prog, prog.sub || null);
        break;
      }
      case 'next': {
        const prog = loadProgress();
        if (prog) this.newGame(prog.level, prog, prog.sub || null);
        break;
      }
      case 'load': {
        const save = loadSave();
        if (save) this.loadGame(save);
        break;
      }
      case 'inventory':
        // Duraklat menüsünden envantere
        this.state = 'playing';
        this.openInventory();
        break;
      case 'save':
        if (this.state === 'paused') {
          this.state = 'playing';
          const ok = this.saveGame();
          this.state = 'paused';
          if (ok) this.resume();
          else document.getElementById('pause-status').textContent = saveBlockReason({ ...this, state: 'playing' }) || 'Kaydedilemedi';
        }
        break;
      case 'skins':
      case 'skins-inv':
        this.menuReturn = action === 'skins' ? 'menu-main' : 'menu-inventory';
        if (!this.skinShop) this.skinShop = new SkinShop(this);
        this.menu.open('menu-skins', 'skins-close');
        this.skinShop.open(action === 'skins' ? null : this.inventory.activeId);
        break;
      case 'skins-close':
        this.menu.open(this.menuReturn, this.menuReturn === 'menu-inventory' ? 'resume' : null);
        break;
      case 'levels':
        this.renderLevelLocks();
        this.menuReturn = 'menu-main';
        this.menu.open('menu-levels', 'back');
        break;
      case 'resume':
      case 'inv-close':
        this.resume();
        break;
      case 'settings':
        this.menuReturn = 'menu-main';
        this.menu.open('menu-settings', 'back');
        break;
      case 'controls':
        this.menuReturn = 'menu-main';
        this.menu.open('menu-controls', 'back');
        break;
      case 'settings-pause':
        this.menuReturn = 'menu-pause';
        this.menu.open('menu-settings', 'back');
        break;
      case 'controls-pause':
        this.menuReturn = 'menu-pause';
        this.menu.open('menu-controls', 'back');
        break;
      case 'back':
        this.menu.open(this.menuReturn, this.menuReturn === 'menu-pause' ? 'resume' : null);
        break;
      case 'quit':
        this.input.exitLock();
        this.audio.stopEngine();
        this.audio.setPouring(false);
        this.buildScene();
        this.enterMenuBackground();
        document.getElementById('fade').classList.remove('show');
        break;
      default:
        // Bölüm seçimi: hikâye tablosundaki eylemler
        if (action.startsWith('skin-')) {
          this.skinShop.action(action);
          this.menu.setFocus(this.menu.focus);
          break;
        }
        if (action.startsWith('gear-')) {
          this.gearAction(action);
          break;
        }
        if (action.startsWith('level-')) {
          const c = chapterByAction(action);
          // Kilitli bölüm başlamaz
          if (c && isUnlocked(c.level, c.sub)) this.newGame(c.level, null, c.sub);
        }
        break;
    }
  }

  addShake(v) {
    this.shake = Math.min(1.5, this.shake + v);
  }

  // Zombi saldırısı/mermisi: oyuncu araçtaysa hasar araca gider
  hitPlayer(amount, fromPos) {
    const v = this.player.vehicle;
    if (v) {
      this.vehicles.damage(v, amount * v.spec.armor);
      if (v.spec.exposed) {
        this.player.takeDamage(amount * 0.5, fromPos);
        this.onPlayerHit(amount * 0.5);
      }
      return;
    }
    this.player.takeDamage(amount, fromPos);
    this.onPlayerHit(amount);
  }

  onPlayerHit(dmg) {
    this.input.rumble(Math.min(1, 0.3 + dmg / 40), 0.4, 160);
    this.addShake(Math.min(0.5, dmg / 60));
  }

  onZombieKilled(z, cause, headshot) {
    if (cause !== 'self') {
      this.stats.kills++;
      if (headshot) this.stats.headshots++;
      if (cause === 'explosion') this.stats.explosionKills++;
    }
    const x = z.pos.x;
    const zz = z.pos.z;
    const off = () => rand(-0.6, 0.6);
    if (z.type.human) this.stats.scientists = (this.stats.scientists || 0) + 1;
    // Kaos klonu lazer, Ay canlıları mermi ya da can bırakabilir
    if (z.typeKey === 'kaosKlon' && chance(0.35)) this.pickups.spawn('weapon', x + off(), zz + off(), { weapon: 'laser', ammo: randInt(14, 24) });
    if (z.type.creature && chance(0.4)) this.pickups.spawn(chance(0.7) ? 'ammo' : 'medkit', x + off(), zz + off());
    if (z.typeKey === 'chemist' && chance(0.5)) this.pickups.spawn(chance(0.5) ? 'medkit' : 'grenade', x + off(), zz + off());
    if (z.weapon && DROP_AMMO[z.weapon]) {
      const [a, b] = DROP_AMMO[z.weapon];
      this.pickups.spawn('weapon', x + off(), zz + off(), { weapon: z.weapon, ammo: randInt(a, b) });
      z.armR.children.forEach((c) => { if (c.type === 'Group') c.visible = false; });
    }
    // Uzaylılar bazen lazer düşürür
    if (z.type.alien && !z.type.boss && !z.type.flying && !z.type.creature && chance(0.45)) this.pickups.spawn('weapon', x + off(), zz + off(), { weapon: 'laser', ammo: randInt(14, 24) });
    if (z.type.exploder && !z.removed && !z.type.alien) {
      // Gövdeden öldürülen patlayan zombinin kafası düşer
      z.head.visible = false;
      z.headless = true;
      this.pickups.spawn('head', x + off(), zz + off());
      this.hud.toast('Patlayan kafa düştü — al ve fırlat!');
    }
    if (z.typeKey === 'armored' && chance(0.45)) this.pickups.spawn('armor', x + off(), zz + off());
    // Zombilerin üstündeki eşyalar
    if (z.typeKey === 'bucket' && chance(0.4)) this.spawnGear(x + off(), zz + off(), 'bucket');
    if (z.typeKey === 'cone' && chance(0.45)) this.spawnGear(x + off(), zz + off(), 'cone');
    if ((z.typeKey === 'soldier' || z.typeKey === 'armored') && chance(0.18)) this.spawnGear(x + off(), zz + off(), pickWeighted([['helmet', 3], ['military', 1], ['armyPants', 1], ['armyBoots', 1]]));
    if (!z.type.human && !z.type.alien && !z.weapon && chance(0.04)) this.spawnGear(x + off(), zz + off());
    if (z.typeKey === 'soldier' && chance(0.3)) this.pickups.spawn('armor', x + off(), zz + off());
    if (z.typeKey === 'big') {
      this.pickups.spawn('ammo', x + off(), zz + off());
      this.pickups.spawn(pickWeighted([['grenade', 3], ['tnt', 2], ['medkit', 2], ['c4', 1]]), x + off(), zz + off());
    } else if (!z.weapon && !z.type.exploder) {
      const r = Math.random();
      if (r < 0.1) this.pickups.spawn('ammo', x + off(), zz + off());
      else if (r < 0.13) this.pickups.spawn('grenade', x + off(), zz + off());
      else if (r < 0.15) this.pickups.spawn('medkit', x + off(), zz + off());
    }
  }

  // Vurulan geyikten çiğ et düşer
  onDeerKilled(d) {
    if (this.mission && this.mission.counts) this.mission.counts.deer++;
    for (let i = 0; i < 2; i++) this.pickups.spawn('meat', d.pos.x + rand(-0.8, 0.8), d.pos.z + rand(-0.8, 0.8));
    this.hud.toast('Geyik vuruldu! Eti al.');
  }

  // Rastgele ya da belirli bir giyilebilir eşya bırak
  spawnGear(x, z, id = null, persist = false) {
    const ids = Object.keys(GEAR);
    const gear = id || ids[Math.floor(Math.random() * ids.length)];
    return this.pickups.spawn('gear', x, z, { gear, persist });
  }

  // Bölüm başında haritaya serpiştirilen kıyafet ve fenerler
  scatterGear(count = 8) {
    for (let k = 0, made = 0; k < 200 && made < count; k++) {
      const x = rand(-200, 200);
      const z = rand(-200, 200);
      if (this.collision.blockedAt(x, z, 1, 2)) continue;
      if (made === 0) this.pickups.spawn('flashlight', x, z, { level: 2, persist: true });
      else this.spawnGear(x, z, made === 1 ? 'headlamp' : null, true);
      made++;
    }
  }

  spawnPart(x, z, id = null, persist = false) {
    const part = id || pickWeighted([['plate', 4], ['tire', 3], ['battery', 2], ['engine', 1]]);
    return this.pickups.spawn('part', x, z, { part, persist });
  }

  // Araba parçaları: benzin pompalarının ve hasarlı araçların yakınında, kalanı haritada rastgele
  scatterParts(count = 10) {
    const place = (x, z, r, id = null) => {
      for (let k = 0; k < 40; k++) {
        const px = x + rand(-r, r);
        const pz = z + rand(-r, r);
        if (this.collision.blockedAt(px, pz, 0.8, 2)) continue;
        this.spawnPart(px, pz, id, true);
        return;
      }
    };
    for (const i of Object.keys(DAMAGED_SPOTS)) {
      const st = this.vehicles.list[i].state;
      place(st.x, st.z, 9, 'tire');
    }
    const pump = this.world.fuelPoints[0];
    if (pump) {
      place(pump.x, pump.z, 10, 'battery');
      place(pump.x, pump.z, 10, 'engine');
    }
    for (let i = 0; i < count; i++) place(0, 0, 200);
  }

  // Giyilen eşyaların etkisi: hasar azaltma, hız, dayanıklılık, kafa feneri, kol rengi
  applyGear() {
    const inv = this.inventory;
    const st = gearStats(inv.gear.equipped);
    const p = this.player;
    p.gearDR = st.dr;
    p.gearSpeed = st.speed;
    p.gearStamina = st.stamina;
    p.hasHeadlamp = st.headlamp;
    p.flashLevel = inv.flashLevel;
    const top = GEAR[inv.gear.equipped.top];
    this.weapons.sleeveMat.color.set(top ? top.color : '#4e5b31');
    const vis = document.getElementById('bucket-view');
    if (vis) vis.style.opacity = String(st.vision);
  }

  openInventory() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.audio.stopEngine();
    this.input.exitLock();
    this.menuReturn = 'menu-inventory';
    this.renderInventory();
    this.menu.open('menu-inventory', 'resume');
  }

  renderInventory() {
    const inv = this.inventory;
    const gear = inv.gear;
    const st = gearStats(gear.equipped);
    const esc = (t) => String(t).replace(/[<>&]/g, '');
    const doll = document.getElementById('inv-doll');
    for (const slot of GEAR_SLOTS) {
      const g = GEAR[gear.equipped[slot]];
      const el = doll.querySelector(`[data-slot="${slot}"]`);
      el.style.background = g ? g.color : 'rgba(255,255,255,0.08)';
      if (slot === 'shoes') el.style.color = g ? g.color : '';
      el.classList.toggle('on', !!g);
    }
    doll.querySelector('.lamp').style.display = st.headlamp ? '' : 'none';
    document.getElementById('inv-slots').innerHTML = GEAR_SLOTS.map((slot) => {
      const id = gear.equipped[slot];
      const g = GEAR[id];
      return g
        ? `<div class="menu-item btn inv-row" data-action="gear-un-${slot}"><span>${SLOT_NAMES[slot]}</span><b>${esc(g.name)}</b><small>${esc(g.desc)}</small><em>Çıkar</em></div>`
        : `<div class="inv-row empty"><span>${SLOT_NAMES[slot]}</span><b>boş</b></div>`;
    }).join('');
    document.getElementById('inv-bag-title').textContent = `Çanta (${gear.bag.length}/${BAG_MAX})`;
    document.getElementById('inv-bag').innerHTML = gear.bag.length
      ? gear.bag.map((id, i) => {
        const g = GEAR[id];
        return `<div class="inv-bag-item"><div class="menu-item btn inv-row" data-action="gear-eq-${i}"><i style="background:${g.color}"></i><b>${esc(g.name)}</b><small>${SLOT_NAMES[g.slot]} · ${esc(g.desc)}</small><em>Giy</em></div><div class="menu-item btn inv-drop" data-action="gear-drop-${i}">Bırak</div></div>`;
      }).join('')
      : '<p class="sub small">Çanta boş. Yerde, sandıklarda ve zombilerin üstünde kıyafet bulabilirsin.</p>';
    document.getElementById('inv-weapons').innerHTML = [...SLOTS.filter((id) => id in inv.owned && inv.owned[id]), ...Object.keys(inv.counts).filter((id) => inv.counts[id] > 0)].map((id) => {
      const count = id in inv.counts ? ` × ${inv.counts[id]}` : '';
      const ammo = id in inv.mag ? `${inv.mag[id] + inv.reserve[id]} · ${AMMO[id].name}` : '';
      const sil = canSilence(id) ? `<div class="menu-item btn inv-drop${inv.silenced[id] ? ' on' : ''}" data-action="gear-sil-${id}">${inv.silenced[id] ? 'Susturucu ✓' : 'Susturucu'}</div>` : '';
      const drop = inv.canDrop(id) ? `<div class="menu-item btn inv-drop" data-action="gear-wdrop-${id}">Bırak</div>` : '';
      return `<div class="inv-bag-item"><div class="inv-row"><b>${(THROWABLES[id] || WEAPONS[id]).name}${count}</b><small>${ammo}</small></div>${sil}${drop}</div>`;
    }).join('') + Object.keys(AMMO).filter((id) => !inv.owned[id] && inv.reserve[id] > 0).map((id) => (
      `<div class="inv-bag-item"><div class="inv-row empty"><b>${AMMO[id].name}</b><small>${inv.reserve[id]} · ${WEAPONS[id].name} bulunca kullanılır</small></div></div>`)).join('');
    document.getElementById('inv-parts-title').textContent = `Araba parçaları (${partCount(inv.parts)}/${PARTS_MAX})`;
    document.getElementById('inv-parts').innerHTML = PART_IDS.filter((id) => inv.parts[id] > 0).map((id) => {
      const q = PARTS[id];
      return `<div class="inv-bag-item"><div class="inv-row"><i style="background:${q.color}"></i><b>${q.name} × ${inv.parts[id]}</b><small>${q.desc} · +%${Math.round(q.repair * 100)} sağlamlık</small></div><div class="menu-item btn inv-drop" data-action="gear-partdrop-${id}">Bırak</div></div>`;
    }).join('') || '<p class="sub small">Parça yok. Benzinlikte, hasarlı araçların yanında ve sandıklarda bulabilirsin.</p>';
    const fl = FLASH_LEVELS[inv.flashLevel];
    const pct = (v) => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}%`;
    document.getElementById('inv-stats').innerHTML = [
      ['Hasar azaltma', `%${Math.round(st.dr * 100)}`],
      ['Hız', pct(st.speed)],
      ['Dayanıklılık', pct(st.stamina)],
      ['Fener', `${fl.name} (${fl.range} m)${st.headlamp ? ' + kafa feneri' : ''}`],
      ['Silahlar', WEAPONS ? Object.keys(inv.owned).filter((k) => inv.owned[k]).map((k) => WEAPONS[k].name).join(', ') : ''],
    ].map(([k, v]) => `<span>${k}</span><b>${esc(v)}</b>`).join('');
  }

  // Envanter eylemleri: kuşan, çıkar, bırak
  gearAction(action) {
    const inv = this.inventory;
    if (action.startsWith('gear-eq-')) {
      inv.gear = equip(inv.gear, parseInt(action.slice(8), 10));
      this.audio.play('pickup');
    } else if (action.startsWith('gear-un-')) {
      const before = inv.gear;
      inv.gear = unequip(inv.gear, action.slice(8));
      if (inv.gear === before) this.hud.toast('Çanta dolu');
    } else if (action.startsWith('gear-partdrop-')) {
      const id = action.slice(14);
      if (PARTS[id] && inv.usePart(id)) {
        const p = this.player.pos;
        const f = this.player.forward();
        this.spawnPart(p.x + f.x * 1.2, p.z + f.z * 1.2, id, true);
      }
    } else if (action.startsWith('gear-sil-')) {
      this.weapons.toggleSilencer(action.slice(9));
    } else if (action.startsWith('gear-wdrop-')) {
      const id = action.slice(11);
      if (inv.canDrop(id)) this.dropItem(id);
    } else if (action.startsWith('gear-drop-')) {
      const r = dropFromBag(inv.gear, parseInt(action.slice(10), 10));
      inv.gear = r.gear;
      if (r.dropped) {
        const p = this.player.pos;
        const f = this.player.forward();
        this.spawnGear(p.x + f.x * 1.2, p.z + f.z * 1.2, r.dropped);
      }
    }
    this.applyGear();
    this.renderInventory();
    this.menu.setFocus(this.menu.focus);
  }

  // L tuşu ya da envanterdeki "Bırak": eşya öne düşer, E ile geri alınır
  dropItem(id) {
    const name = (THROWABLES[id] || WEAPONS[id]).name;
    const active = this.inventory.activeId;
    const item = this.inventory.drop(id);
    if (!item) {
      this.hud.toast(`${name} hep yanında kalır, bırakılamaz`);
      return;
    }
    if (this.inventory.activeId !== active) this.weapons.onSwitch();
    const p = this.player.pos;
    const yaw = this.player.yaw;
    // Önü kapalıysa daha yakına
    const d = [2.5, 1.8, 1.1, 0].find((r) => !r || !this.collision.blockedAt(p.x - Math.sin(yaw) * r, p.z - Math.cos(yaw) * r, 0.3, 1));
    const { type, ...data } = item;
    const pk = this.pickups.spawn(type, p.x - Math.sin(yaw) * d, p.z - Math.cos(yaw) * d, { ...data, persist: true });
    pk.pos.y = this.collision.groundHeight(pk.pos.x, pk.pos.z, 0.2, p.y + 0.3, 0.5);
    pk.mesh.position.y = pk.pos.y;
    if (type === 'weapon') applySkin(pk.model, id);
    this.audio.play('throw');
    this.hud.toast(`${name} yere bırakıldı`);
  }

  breakCrate(c) {
    if (!c.alive) return;
    this.world.removeCrate(c);
    this.audio.play('wood', c.pos);
    this.particles.emit({ pos: c.pos.clone().setY(0.6), count: 18, colors: ['#8d6e3f', '#5d4325', '#a1887f'], speed: 5, up: 3, life: 1.1, size: 0.16, gravity: 14 });
    const table = c.military
      ? [['weapon:sniper', 9], ['weapon:ak47', 9], ['weapon:m4', 9], ['weapon:lmg', 6], ['weapon:launcher', 6], ['weapon:awm', 5], ['weapon:rocket', 10], ['weapon:smg', 12], ['weapon:shotgun', 8], ['c4', 18], ['tnt', 14], ['armor', 18], ['ammo', 20], ['grenade', 14], ['gear:military', 14], ['flashlight', 6]]
      : [['ammo', 30], ['grenade', 20], ['tnt', 12], ['c4', 10], ['armor', 12], ['medkit', 14], ['gear:any', 18], ['flashlight', 7], ['part', 16], ['weapon:deagle', 5], ['weapon:crossbow', 5], ['weapon:axe', this.inventory.owned.axe ? 0 : 8]];
    const loot = c.loot || pickWeighted(table);
    if (loot.startsWith('gear:')) {
      this.spawnGear(c.pos.x, c.pos.z, loot === 'gear:military' ? pickWeighted([['helmet', 3], ['military', 2], ['armyPants', 2], ['armyBoots', 2], ['headlamp', 1]]) : null);
    } else if (loot === 'part') {
      this.spawnPart(c.pos.x, c.pos.z);
    } else if (loot === 'flashlight') {
      this.pickups.spawn('flashlight', c.pos.x, c.pos.z, { level: Math.min(3, Math.max(2, this.inventory.flashLevel + 1)) });
    } else if (loot.startsWith('weapon:')) {
      const weapon = loot.slice(7);
      const [a, b] = DROP_AMMO[weapon] || [0, 0];
      this.pickups.spawn('weapon', c.pos.x, c.pos.z, { weapon, ammo: randInt(a, b) * 2 });
    } else {
      this.pickups.spawn(loot, c.pos.x, c.pos.z);
    }
    if (chance(0.3)) this.pickups.spawn('ammo', c.pos.x + 0.7, c.pos.z + 0.3);
  }

  collect(pk) {
    const p = this.player;
    const inv = this.inventory;
    switch (pk.type) {
      case 'weapon': {
        const isNew = inv.addWeapon(pk.weapon, pk.ammo);
        if (isNew) {
          inv.select(SLOTS.indexOf(pk.weapon));
          this.weapons.onSwitch();
          this.hud.banner(`${WEAPONS[pk.weapon].name.toLocaleUpperCase('tr-TR')}!`, 1.5);
        }
        this.hud.toast(`${WEAPONS[pk.weapon].name} alındı${pk.ammo ? ` (+${pk.ammo} mermi)` : ''}`);
        break;
      }
      case 'ammo': {
        const id = pk.ammoFor;
        const n = inv.addAmmo(id, BOX_AMMO[id]);
        if (n <= 0) return this.hud.toast(`${WEAPONS[id].name} mermin dolu`);
        this.hud.toast(`+${n} ${WEAPONS[id].name} mermisi${inv.owned[id] ? '' : ' (silahı bulunca kullanırsın)'}`);
        break;
      }
      case 'grenade':
      case 'tnt':
      case 'c4':
      case 'head': {
        const had = inv.hasSlot(inv.active);
        const n = inv.addItem(pk.type, 1);
        if (n <= 0) return this.hud.toast('Daha fazla taşıyamazsın');
        const name = pk.type === 'grenade' || pk.type === 'head' ? THROWABLES[pk.type].name : WEAPONS[pk.type].name;
        this.hud.toast(`${name} alındı`);
        if (!had) inv.ensureValid();
        break;
      }
      case 'armor':
        if (p.armor >= 100) return this.hud.toast('Zırhın zaten dolu');
        p.armor = Math.min(100, p.armor + 50);
        this.hud.toast('+50 zırh');
        break;
      case 'medkit':
        if (p.health >= 100) return this.hud.toast('Canın zaten dolu');
        p.health = Math.min(100, p.health + 45);
        this.hud.toast('+45 can');
        break;
      case 'gear': {
        const r = pickUpGear(inv.gear, pk.gear);
        if (r.result === 'full') return this.hud.toast('Çanta dolu (envanter: I)');
        inv.gear = r.gear;
        const g = GEAR[pk.gear];
        this.hud.toast(r.result === 'equipped' ? `${g.name} giyildi` : `${g.name} çantaya kondu (envanter: ${this.input.lastDevice === 'pad' ? 'D-pad ▼' : this.input.lastDevice === 'touch' ? 'ÇANTA' : 'I'})`);
        this.applyGear();
        break;
      }
      case 'part':
        if (!inv.addPart(pk.part)) return this.hud.toast('Daha fazla parça taşıyamazsın');
        this.hud.toast(`${PARTS[pk.part].name} alındı — hasarlı bir aracı tamir et`);
        break;
      case 'flashlight': {
        if (pk.level <= inv.flashLevel) return this.hud.toast('Senin fenerin daha iyi');
        inv.flashLevel = pk.level;
        this.applyGear();
        this.hud.banner(`${FLASH_LEVELS[pk.level].name.toUpperCase()}!`, 1.8);
        this.hud.toast(`Fener menzili ${FLASH_LEVELS[pk.level].range} m`);
        break;
      }
      case 'meat': {
        const n = this.mission && this.mission.addMeat ? this.mission.addMeat(1) : 0;
        if (n <= 0) return this.hud.toast('Daha fazla et taşıyamazsın');
        this.hud.toast('Çiğ et alındı — kamp ateşinde pişir');
        break;
      }
      case 'quest':
        this.hud.banner(QUEST_ITEMS[pk.quest].got, 2.5);
        if (this.mission && this.mission.onQuestItem) this.mission.onQuestItem(pk.quest);
        break;
      case 'gas':
        p.carryingGas = true;
        this.hud.toast('Benzin bidonu alındı! Bir kaçış aracına götür: araba, helikopter, uçak ya da tekne.');
        break;
      default:
        break;
    }
    this.pickups.remove(pk);
    this.audio.play('pickup');
    this.input.rumble(0.1, 0.3, 60);
  }

  updateInteraction(dt, s) {
    const p = this.player;
    this.prompt = null;
    // Tamir ancak bu karede de sürdürülürse devam eder
    const repair = this.repair;
    this.repair = null;
    // Elde eşya varken: E bırakır, ateş fırlatır
    if (this.props.held) {
      const fire = this.input.lastDevice === 'pad' ? 'RT' : this.input.lastDevice === 'touch' ? 'ATEŞ' : 'Sol tık';
      this.prompt = { text: `${this.props.nameOf(this.props.held.obj)}: bırak · ${fire}: fırlat` };
      if (s.interactPressed) this.props.drop();
      return;
    }
    if (this.mission && this.mission.interaction(s)) return;
    // Kaçış araçları: araba, helikopter, uçak, tekne
    const target = this.nearEscape();
    if (target && p.carryingGas && this.escapeFuel[target.kind] < GAS_REQUIRED) {
      const name = ESCAPE_NAMES[target.kind];
      if (s.interact) {
        this.pour += dt / 2;
        this.audio.setPouring(true);
        if (this.pour >= 1) {
          this.pour = 0;
          p.carryingGas = false;
          const n = ++this.escapeFuel[target.kind];
          this.gasDelivered = Math.max(...Object.values(this.escapeFuel));
          this.audio.setPouring(false);
          this.audio.play('gas');
          this.input.rumble(0.4, 0.6, 200);
          if (n >= GAS_REQUIRED) this.onEscapeReady(target);
          else this.hud.toast(`${name} deposu: ${n} / ${GAS_REQUIRED}`);
        }
      } else {
        this.pour = Math.max(0, this.pour - dt);
        this.audio.setPouring(false);
      }
      this.prompt = { text: `Benzini ${name.toLocaleLowerCase('tr-TR')} deposuna dök (${this.escapeFuel[target.kind]}/${GAS_REQUIRED})`, hold: true, progress: this.pour };
      return;
    }
    this.audio.setPouring(false);
    this.pour = 0;
    if (target && (target.kind === 'car' || target.kind === 'boat') && this.escapeFuel[target.kind] >= GAS_REQUIRED) {
      this.prompt = { text: target.kind === 'car' ? 'Arabaya bin ve KAÇ!' : 'Tekneye bin ve KAÇ!' };
      if (s.interactPressed) this.startEscape(target.kind);
      return;
    }
    // Üst üste düşen eşyalarda önce alınabilir olanı seç
    const pk = this.pickups.nearest(p.pos, 2.2, (x) => !this.blockReason(x));
    if (pk) {
      this.prompt = { text: pickupLabel(pk) };
      if (s.interactPressed) this.collect(pk);
      return;
    }
    const veh = this.vehicles.nearest(p.pos);
    const part = veh ? choosePart(this.inventory.parts, veh.health) : null;
    if (part) {
      this.updateRepair(dt, s, veh, part, repair);
      return;
    }
    if (veh) {
      this.prompt = { text: this.vehicles.enterLabel(veh) };
      if (s.interactPressed) this.vehicles.enter(veh);
      return;
    }
    // Yatak: akşam ya da gece uyuyup sabaha geç
    const bed = this.nearBed();
    if (bed) {
      const t = ((this.dayNight.time % CYCLE) + CYCLE) % CYCLE;
      const evening = t >= 195 || this.dayNight.night > 0.3;
      this.prompt = evening ? { text: 'Yatakta uyu (sabaha kadar)' } : { text: 'Yatak — uyumak için akşamı bekle', noKey: true };
      if (evening && s.interactPressed) this.trySleep();
      return;
    }
    // Taşınabilir eşya: kutu, lastik, sandalye, palet, bariyer, varil
    const prop = this.props.nearest(p.pos, p.forward());
    if (prop) {
      this.prompt = { text: `${this.props.nameOf(prop.obj)} kaldır` };
      if (s.interactPressed) this.props.pickUp(prop);
      return;
    }
    const blocked = this.pickups.nearest(p.pos, 2.2);
    if (blocked) this.prompt = { text: this.blockReason(blocked) };
  }

  // Hasarlı araç ve çantada parça varken: E'ye dokun = bin, basılı tut = parçayı tak
  updateRepair(dt, s, veh, part, prev) {
    const TAP = 0.25;
    let r = prev && prev.veh === veh ? prev : null;
    if (s.interactPressed) r = { veh, t: 0 };
    if (r && !s.interact) {
      if (r.t < TAP) {
        this.vehicles.enter(veh);
        return;
      }
      r = null;
    }
    this.prompt = {
      text: `${this.vehicles.enterLabel(veh)} · Basılı tut: ${PARTS[part].name} tak (+%${Math.round(PARTS[part].repair * 100)})`,
      progress: r ? Math.max(0, r.t - TAP) / REPAIR_TIME : 0,
    };
    if (!r) return;
    r.t += dt;
    if (r.t >= TAP + REPAIR_TIME) {
      this.inventory.usePart(part);
      this.vehicles.repair(veh, part);
      this.hud.toast(`${PARTS[part].name} takıldı: ${veh.spec.name} %${Math.round(veh.health * 100)} sağlam`);
      // Tuş basılı kalırsa sıradaki parça takılır
      r.t = TAP;
    }
    this.repair = r;
  }

  // Eşya alınamıyorsa nedeni, alınabiliyorsa null
  blockReason(pk) {
    const p = this.player;
    const inv = this.inventory;
    switch (pk.type) {
      case 'gas': return p.carryingGas ? 'Önce elindeki bidonu bir kaçış aracına dök' : null;
      case 'meat': return this.mission && this.mission.meatFull ? 'Daha fazla et taşıyamazsın' : null;
      case 'flashlight': return pk.level <= inv.flashLevel ? 'Senin fenerin daha iyi' : null;
      case 'gear': return inv.gear.equipped[GEAR[pk.gear].slot] && inv.gear.bag.length >= BAG_MAX ? 'Çanta dolu' : null;
      case 'part': return inv.partsFull ? 'Daha fazla parça taşıyamazsın' : null;
      case 'armor': return p.armor >= 100 ? 'Zırhın zaten dolu' : null;
      case 'ammo': return inv.reserve[pk.ammoFor] >= WEAPONS[pk.ammoFor].maxReserve ? `${WEAPONS[pk.ammoFor].name} mermin dolu` : null;
      case 'medkit': return p.health >= 100 ? 'Canın zaten dolu' : null;
      case 'grenade':
      case 'tnt':
      case 'c4':
      case 'head': return inv.counts[pk.type] >= ITEM_MAX[pk.type] ? 'Daha fazla taşıyamazsın' : null;
      default: return null;
    }
  }

  // Bölüm seç menüsü: bitirilmemiş bölümler kilitli
  renderLevelLocks() {
    for (const el of document.querySelectorAll('#menu-levels [data-action^="level-"]')) {
      const action = el.dataset.action;
      const c = chapterByAction(action);
      const open = !!c && isUnlocked(c.level, c.sub);
      el.classList.toggle('locked', !open);
      if (!el.dataset.label) el.dataset.label = el.textContent;
      el.textContent = open ? el.dataset.label : `🔒 ${el.dataset.label}`;
    }
  }

  // Fırlatma sahnesinden sonra uzay istasyonu (eşyalar taşınır, kayıt alınır)
  enterSpace() {
    const carry = { level: 4, sub: 'space', inventory: this.inventory.serialize(), health: this.player.health, armor: this.player.armor };
    saveProgress(carry);
    unlockLevel(4, 'space');
    this.newGame(4, carry, 'space');
  }

  nearBed() {
    const p = this.player.pos;
    return (this.world.beds || []).find((b) => Math.hypot(b.x - p.x, b.z - p.z) < 1.9) || null;
  }

  // Uyku: yakında zombi yoksa sabaha atla, can dolar, oyun kaydedilir
  trySleep() {
    const p = this.player;
    const block = this.mission && this.mission.saveBlock ? this.mission.saveBlock() : null;
    if (block) {
      this.hud.toast('Şimdi uyuyamazsın!');
      return;
    }
    const danger = this.zombies.list.some((z) => z.alive && !z.type.human && (z.alerted || Math.hypot(z.pos.x - p.pos.x, z.pos.z - p.pos.z) < 18));
    if (danger) {
      this.hud.toast('Yakında zombiler var, uyuyamazsın!');
      this.audio.play('empty');
      return;
    }
    this.state = 'sleeping';
    this.sleepTime = 0;
    this.audio.stopEngine();
    document.getElementById('fade').classList.add('show');
  }

  tickSleep(dt) {
    this.sleepTime += dt;
    if (this.sleepTime < 2.2) return;
    // Sabah oldu
    const p = this.player;
    const t = ((this.dayNight.time % CYCLE) + CYCLE) % CYCLE;
    this.dayNight.time += CYCLE - t + 8;
    this.nights++;
    this.wasNight = false;
    p.health = Math.min(100, p.health + 40);
    p.stamina = 1;
    if (this.mission && this.mission.onSleep) this.mission.onSleep();
    this.state = 'playing';
    document.getElementById('fade').classList.remove('show');
    this.hud.banner('GÜNAYDIN!', 3);
    this.hud.toast('Dinlendin: +40 can');
    if (writeSave(captureSave(this))) this.hud.flashSave();
  }

  // 1. bölümün kaçış araçları ve oyuncuya en yakını
  escapeTargets() {
    if (this.level !== 1) return [];
    const out = [];
    if (this.world.car) out.push({ kind: 'car', pos: this.world.car.pos, range: 3.9 });
    if (this.world.boat) out.push({ kind: 'boat', pos: this.world.boat.pos, range: 4 });
    for (const v of this.vehicles.list) {
      if (v.alive && (v.typeKey === 'heli' || v.typeKey === 'plane')) out.push({ kind: v.typeKey, pos: v.pos, vehicle: v, range: 0 });
    }
    return out;
  }

  nearEscape() {
    const p = this.player;
    if (p.vehicle) return null;
    for (const t of this.escapeTargets()) {
      const d = t.vehicle ? t.vehicle.surfaceDist(p.pos.x, p.pos.z) - 2.2 : Math.hypot(p.pos.x - t.pos.x, p.pos.z - t.pos.z) - t.range;
      if (d < 0) return t;
    }
    return null;
  }

  onEscapeReady(target) {
    const name = ESCAPE_NAMES[target.kind].toLocaleUpperCase('tr-TR');
    if (target.vehicle) {
      // Helikopter/uçak: depo dolar; yüksel ve haritayı terk et
      target.vehicle.state.fuel = target.vehicle.spec.fuel;
      target.vehicle.dryTank = false;
      this.hud.banner(`${name} HAZIR!`, 4);
      this.hud.toast(target.kind === 'heli' ? 'Bin ve 35 metrenin üstüne yüksel: KAÇ!' : 'Bin, pistte hızlan ve havalan: KAÇ!');
    } else {
      this.hud.banner(`DEPO DOLU! ${target.kind === 'car' ? 'ARABAYA' : 'TEKNEYE'} BİN!`, 4);
    }
    this.zombies.alert(target.pos, 70);
  }

  startEscape(kind = 'car') {
    this.audio.stopEngine();
    this.escapeKind = kind;
    this.state = 'escaping';
    this.escapeTime = 0;
    this.prompt = null;
    this.audio.play('engine');
    this.hud.banner('KAÇIYORSUN!', 3);
    this.input.rumble(0.6, 0.6, 1200);
  }

  showEnd(win, reason = null) {
    this.state = 'end';
    this.watch.close();
    this.audio.stopEngine();
    this.input.exitLock();
    this.audio.setPouring(false);
    this.radio.clear();
    this.hud.show(false);
    let title;
    let sub;
    if (this.mission) {
      ({ title, sub } = this.mission.endText(win, reason));
    } else {
      const e = ENDINGS[this.escapeKind] || ENDINGS.car;
      title = win ? e.title : 'ÖLDÜN';
      sub = win ? e.sub : `Benzin: ${this.gasDelivered} / ${GAS_REQUIRED} — zombiler seni yakaladı.`;
    }
    // Sonlar koleksiyonu: kaçış yolu ya da büyük final
    const endingId = win ? (this.mission ? this.mission.endingId : this.escapeKind) : null;
    if (endingId) {
      const r = unlockEnding(endingId);
      sub += `  ·  Bulunan sonlar: ${r.list.length}/${ALL_ENDINGS.length}${r.isNew ? ' (yeni!)' : ''}`;
    }
    const following = win ? nextChapter(this.level, this.sub) : null;
    // Kazanınca bölüm içi kayıt silinir; kaybedince kayıttan dönülebilir
    if (win) clearSave();
    const save = win ? null : loadSave();
    const load = document.getElementById('btn-load');
    load.style.display = saveMatches(save, this.level, this.sub) ? '' : 'none';
    // Sonraki bölüme eşyalarla devam
    if (following) {
      unlockLevel(following.level, following.sub);
      saveProgress({ level: following.level, sub: following.sub, inventory: this.inventory.serialize(), health: this.player.health, armor: this.player.armor });
    }
    document.getElementById('end-title').textContent = title;
    document.getElementById('end-sub').textContent = sub;
    const next = document.getElementById('btn-next');
    next.style.display = following ? '' : 'none';
    if (following) next.textContent = `${following.no}. BÖLÜME DEVAM`;
    const rows = this.mission && this.mission.endStats ? this.mission.endStats() : [
      ['Süre', formatTime(this.stats.time)],
      ['Öldürülen zombi', this.stats.kills],
      ['Kafadan vuruş', this.stats.headshots],
      ['Patlamayla öldürülen', this.stats.explosionKills],
      ['Araçla ezilen', this.stats.roadkills],
      ['Patlama sayısı', this.stats.explosions],
      ['Atlatılan gece', this.nights],
    ];
    document.getElementById('end-stats').innerHTML = rows.map(([k, v]) => `<span>${k}</span><b>${v}</b>`).join('');
    this.menuReturn = 'menu-end';
    this.menu.open('menu-end');
  }

  tick(dt, s) {
    this.stats.time += dt;
    const dn = this.dayNight;
    dn.update(dt, this.player.pos);
    const night = dn.night;
    if (night > 0.5 && !this.wasNight) {
      this.wasNight = true;
      this.hud.banner('GECE ÇÖKÜYOR...', 3.5);
      if (!this.player.flashOn) this.hud.toast('Feneri aç!');
    } else if (night < 0.5 && this.wasNight) {
      this.wasNight = false;
      this.nights++;
      this.hud.banner('ŞAFAK SÖKTÜ', 3);
    }
    // Yeni yapıya ilk varış
    const seen = this.world && this.world.seenPlaces;
    if (seen && !this.player.vehicle) {
      for (const p of this.world.places) {
        if (seen.has(p.id) || Math.hypot(this.player.pos.x - p.doorX, this.player.pos.z - p.doorZ) > 11) continue;
        seen.add(p.id);
        this.hud.toast(`${p.name}: içeride ${p.tip} olabilir`);
      }
    }
    // Telsiz: kolda D-pad ▲ (kurulu C4 varsa o tuş C4 patlatır)
    const c4Set = this.explosives.placed.some((q) => q.kind === 'c4');
    if (this.player.alive && (s.radio || (s.padUp && !this.command.open && !c4Set && this.command.members.length))) {
      this.command.toggle();
      s.navUp = false;
      s.detonate = false;
    }
    if (!this.player.alive) this.command.close();
    if (this.command.open) this.command.input(s);
    if (s.save) this.saveGame();
    if (s.drop && this.player.alive && !this.player.vehicle && !this.props.held && !this.watch.open) this.dropItem(this.weapons.currentModelId());
    if (s.inventory) {
      this.command.close();
      this.watch.close();
      this.openInventory();
      return;
    }
    // Kol saati: güvenlik kameraları
    if (s.watch && this.player.alive) {
      this.command.close();
      this.watch.toggle();
    }
    if (this.watch.open) {
      if (s.camPrev || s.prev) this.watch.step(-1);
      if (s.camNext || s.next) this.watch.step(1);
      s.next = false;
      s.prev = false;
      // Bakış girdisi oyuncuyu ya da aracı değil, izlenen kamerayı çevirir
      this.watch.turn(s.lookX, s.lookY);
      s.lookX = 0;
      s.lookY = 0;
    } else if (this.mission && this.mission.onInput) this.mission.onInput(s);
    if (s.flashlight && this.player.alive) {
      this.player.flashOn = !this.player.flashOn;
      this.audio.play('click', null, 1, this.player.flashOn ? 1 : 0.8);
    }
    const wasDriving = !!this.player.vehicle;
    if (this.weapons.scoped) s.lookScale = (this.camera.fov / 75) * 1.4;
    if (!wasDriving) this.player.update(dt, s, night, this.shake);
    this.demolition.update(dt);
    this.prompt = null;
    this.vehicles.update(dt, s);
    const driving = !!this.player.vehicle;
    if (driving) this.vehicles.updateCamera(dt, s);
    else if (wasDriving) this.player.update(0, this.input.emptyState(), night, 0);
    this.audio.setListener(this.player.pos.x, this.player.pos.z, this.player.yaw);
    // Saate bakarken silah kullanılmaz
    if (this.player.alive && !driving && !wasDriving && !this.watch.open) this.weapons.update(dt, s);
    else this.weapons.scoped = false;
    this.zombies.update(dt, this.player, night);
    if (this.animals) this.animals.update(dt, this.player, night);
    this.spawner.update(dt, this.player, night);
    this.explosives.update(dt);
    this.props.update(dt);
    this.pickups.update(dt);
    this.particles.update(dt);
    // Araçtan inildiği karede aynı tuş tekrar binmesin
    if (this.player.alive && !driving && !wasDriving) this.updateInteraction(dt, s);
    else if (!driving) this.prompt = null;
    // 1. bölüm: benzini dökülmüş helikopter/uçakla haritadan uçarak kaç
    const ev = this.player.vehicle;
    if (this.level === 1 && ev && (ev.typeKey === 'heli' || ev.typeKey === 'plane') && this.escapeFuel[ev.typeKey] >= GAS_REQUIRED) {
      const ground = this.collision.groundHeight(ev.state.x, ev.state.z, 1.2, ev.state.y + 0.01, 0.5);
      const alt = ev.state.y - ground;
      if ((ev.typeKey === 'heli' && alt > 35) || (ev.typeKey === 'plane' && !ev.state.onGround && alt > 25)) {
        this.startEscape(ev.typeKey);
        return;
      }
    }
    if (this.mission) {
      const r = this.mission.update(dt);
      if (r === 'win') this.showEnd(true);
      else if (r === 'lose') this.showEnd(false, 'mission');
    }
    this.command.update();
    this.radio.update(dt);
    this.shake = Math.max(0, this.shake - dt * 2.5);
    this.audio.updateMusic(night, true);
    this.hud.update(dt, this);
  }

  tickEscape(dt) {
    this.escapeTime += dt;
    if (this.escapeKind !== 'car') {
      this.tickFlyEscape(dt);
      return;
    }
    const car = this.world.car;
    const speed = Math.min(30, this.escapeTime * 9);
    car.mesh.position.z -= speed * dt;
    car.pos.z = car.mesh.position.z;
    // Kamera: arkadan takip
    this.camera.position.set(car.mesh.position.x + 1.5, 3.2, car.mesh.position.z + 9);
    this.camera.lookAt(car.mesh.position.x, 1, car.mesh.position.z - 4);
    if (Math.random() < 0.6) this.particles.emit({ pos: car.mesh.position.clone().setY(0.5).add(new THREE.Vector3(0.6, 0, 2.3)), count: 1, colors: ['#9e9e9e'], speed: 0.5, life: 1, size: 0.25, gravity: -1, grow: 2 });
    this.dayNight.update(dt, car.mesh.position);
    this.zombies.update(dt, this.player, this.dayNight.night);
    this.explosives.update(dt);
    this.particles.update(dt);
    if (this.escapeTime > 2.6) document.getElementById('fade').classList.add('show');
    if (this.escapeTime > 4) {
      this.showEnd(true);
      document.getElementById('fade').classList.remove('show');
    }
  }

  // Tekne, helikopter ve uçakla kaçış sahnesi
  tickFlyEscape(dt) {
    const t = this.escapeTime;
    const kind = this.escapeKind;
    let obj;
    let fwd;
    if (kind === 'boat') {
      const b = this.world.boat;
      obj = b.mesh;
      fwd = new THREE.Vector3(-1, 0, 0);
      const speed = Math.min(14, t * 5);
      obj.position.addScaledVector(fwd, speed * dt);
      obj.position.y = Math.sin(t * 6) * 0.05;
      obj.rotation.z = Math.sin(t * 3) * 0.04;
      if (Math.random() < 0.7) this.particles.emit({ pos: obj.position.clone().add(new THREE.Vector3(2.3, 0.2, 0)), count: 2, colors: ['#e3f2fd', '#bbdefb'], speed: 1, up: 0.5, life: 0.8, size: 0.2, gravity: 2 });
    } else {
      const v = this.player.vehicle || this.vehicles.list.find((x) => x.typeKey === kind);
      const st = v.state;
      fwd = v.forward(new THREE.Vector3());
      const speed = kind === 'plane' ? Math.max(st.speed, 35) + t * 6 : Math.min(30, 6 + t * 8);
      st.x += fwd.x * speed * dt;
      st.z += fwd.z * speed * dt;
      st.y += (kind === 'heli' ? 6 : 10) * dt;
      st.pitch = kind === 'plane' ? -0.15 : 0.12;
      v.syncMesh();
      if (v.parts.rotor) v.parts.rotor.rotation.y += dt * 40;
      obj = v.mesh;
    }
    // Kamera: arkadan takip
    const back = fwd.clone().multiplyScalar(-11);
    this.camera.position.set(obj.position.x + back.x + 2, obj.position.y + 4.5, obj.position.z + back.z);
    this.camera.lookAt(obj.position.x + fwd.x * 6, obj.position.y + 1, obj.position.z + fwd.z * 6);
    this.dayNight.update(dt, obj.position);
    this.particles.update(dt);
    if (t > 3.2) document.getElementById('fade').classList.add('show');
    if (t > 4.6) {
      this.showEnd(true);
      document.getElementById('fade').classList.remove('show');
    }
  }

  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    const s = this.input.update(dt);
    // Menüdeki onay tuşu (ör. A) aynı karede oyunda zıplama sayılmasın
    const menuOpen = !!this.menu.current;
    if (menuOpen) this.menu.update(s);
    this.updateTouchUI(menuOpen);

    switch (this.state) {
      case 'menu': {
        const t = now / 1000;
        this.camera.position.set(Math.sin(t * 0.08) * 14, 4.5, Math.cos(t * 0.08) * 14);
        this.camera.lookAt(0, 1, 0);
        this.dayNight.update(0, { x: 0, z: 0 });
        this.zombies.update(dt, this.player, this.dayNight.night);
        this.particles.update(dt);
        const ps = document.getElementById('pad-status');
        const has = !!this.input.pad;
        if (ps.classList.contains('on') !== has) {
          ps.classList.toggle('on', has);
          ps.textContent = has ? `Oyun kolu bağlı ✓ (${this.input.ps ? 'PlayStation' : 'Xbox / genel'})` : 'Oyun kolu: bağlı değil (bağlamak için koldaki bir tuşa bas)';
        }
        this.audio.updateMusic(0, false);
        break;
      }
      case 'playing':
        if (menuOpen) break;
        if (s.pause) this.pause();
        else this.tick(dt, s);
        if (this.state === 'playing' && !this.player.alive) {
          this.deathTimer += dt;
          if (this.deathTimer > 2.2) this.showEnd(false);
        }
        if (this.state === 'playing' && this.deadChild) {
          this.childDeadTimer += dt;
          if (this.childDeadTimer > 2.5) this.showEnd(false, 'child');
        }
        break;
      case 'escaping':
        this.tickEscape(dt);
        break;
      case 'sleeping':
        this.tickSleep(dt);
        break;
      case 'cinematic':
        if (this.mission && this.mission.cinematic(dt)) this.enterSpace();
        break;
      case 'paused':
        if (s.inventory && this.menu.current === 'menu-inventory') this.resume();
        // Kolda Start ile devam (klavyede fare kilidi için tıklama gerekir)
        if (s.pause && this.input.lastDevice === 'pad') this.resume();
        break;
      default:
        break;
    }

    this.renderer.render(this.scene, this.camera);
    if (this.watch.open && this.state === 'playing') this.watch.render(this.renderer, dt);
    else if (this.state === 'playing' || this.state === 'paused') this.weapons.render(this.renderer);
    this.input.endFrame();
  }
}

export { NIGHT_START };
