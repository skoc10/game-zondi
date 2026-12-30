// Tarayıcıda kare kare oynatma (duman) testi. Vitest bunu çalıştırmaz.
// Kullanım: npx vite --port 5173 & ; node tests/e2e/smoke.cjs [http://localhost:5173/]
// Playwright gerekir (global kurulum yolu PLAYWRIGHT_PATH ile verilebilir).
const pwPath = process.env.PLAYWRIGHT_PATH || '/opt/node22/lib/node_modules/playwright';
const { chromium } = require(pwPath);
const URL = process.argv[2] || 'http://localhost:5173/';

const checks = [];
function check(name, ok, info = '') {
  checks.push({ name, ok: !!ok, info });
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const g = window.__game;
    localStorage.clear();
    // Testlerde özgün (sabit) harita
    g.fixedLayout = true;
    // Testte tüm bölümler açık
    localStorage.setItem('zondi-acik', JSON.stringify({ level: 4, space: true }));
    window.S = (o = {}) => Object.assign(g.input.emptyState(), o);
    window.run = (sec, o = {}) => { for (let t = 0; t < sec; t += 1 / 30) g.tick(1 / 30, S(o)); };
    window.faceTo = (x, z, y) => {
      const e = g.player.eye; const dx = x - e.x; const dz = z - e.z;
      g.player.yaw = Math.atan2(-dx, -dz); g.player.pitch = Math.atan2(y - e.y, Math.hypot(dx, dz));
    };
    window.clearZombies = () => { for (const z of g.zombies.list) g.scene.remove(z.mesh); g.zombies.list = []; g.spawner.timer = 1e9; };
    window.shoot = (id, n = 1) => { for (let i = 0; i < n; i++) { g.weapons.cooldown = 0; g.weapons.reloading = 0; g.inventory.mag[id] = Math.max(1, g.inventory.mag[id]); g.weapons.shoot(id); } };
    window.start = (action) => { g.menuAction(action); g.state = 'test'; };
  });

  const r = await page.evaluate(() => {
    const g = window.__game;
    const out = {};
    // ---- 1. bölüm: dövüş ----
    start('level-1'); clearZombies();
    const p = g.player;
    const spot = (dx, dz) => ({ x: p.pos.x + dx, z: p.pos.z + dz });
    p.pos.set(-30, 0, 120);
    let s = spot(0, -6);
    const n = g.zombies.spawn('normal', s.x, s.z, {});
    g.inventory.addWeapon('pistol', 60); g.inventory.select(1);
    faceTo(n.pos.x, n.pos.z, n.headPos.y); shoot('pistol');
    out.pistolHeadshot = !n.alive;
    clearZombies();
    const b = g.zombies.spawn('bucket', s.x, s.z, {});
    run(0.05);
    let hits = 0;
    while (b.alive && hits < 8) { b.pos.set(s.x, 0, s.z); b.yaw = Math.PI; faceTo(b.pos.x, b.pos.z, b.headPos.y); shoot('pistol'); hits++; }
    out.bucketHeadHits = hits;
    clearZombies();
    const c = g.zombies.spawn('crawler', s.x, s.z, {});
    c.yaw = 0; run(0.05); c.pos.set(s.x, 0, s.z);
    const hp = c.headPos;
    faceTo(hp.x, hp.z, hp.y); shoot('pistol');
    out.crawlerHit = !c.alive;
    clearZombies();
    const e = g.zombies.spawn('exploder', s.x, s.z - 4, {});
    faceTo(e.pos.x, e.pos.z, e.headPos.y); const ex0 = g.stats.explosions; shoot('pistol');
    out.exploderHeadshotExplodes = g.stats.explosions > ex0 || !e.alive;
    clearZombies();
    // Silahlı zombi silah düşürür
    const gn = g.zombies.spawn('gunner', s.x, s.z, { weapon: 'shotgun' });
    g.zombies.damage(gn, 999, 'body', 'bullet');
    out.weaponDrop = g.pickups.list.some((k) => k.type === 'weapon' && k.weapon === 'shotgun');
    // Zombi oyuncuya saldırır
    clearZombies(); p.health = 100; p.armor = 0;
    g.zombies.spawn('normal', p.pos.x, p.pos.z - 1.2, { alerted: true });
    run(3);
    out.zombieBites = p.health < 100;
    p.health = 100;
    // Benzin ve kaçış
    clearZombies();
    const car = g.world.car.pos;
    for (let i = 0; i < 3; i++) {
      p.carryingGas = true; p.pos.set(car.x + 2.5, 0, car.z);
      run(2.3, { interact: true }); g.tick(1 / 30, S());
    }
    out.gas = g.gasDelivered;
    g.tick(1 / 30, S({ interactPressed: true }));
    out.escape = g.state;
    g.state = 'test';
    // Eşya taşı ve fırlat
    clearZombies(); g.state = 'test';
    p.pos.set(-40, 0, 140); p.yaw = 0; p.pitch = 0;
    const box = g.props.spawn('box', -40, 138.7, 0);
    g.tick(1 / 30, S()); g.tick(1 / 30, S({ interactPressed: true }));
    out.carry = !!g.props.held;
    const tz = g.zombies.spawn('normal', -40, 133, {});
    const th = tz.health;
    g.tick(1 / 30, S({ firePressed: true, fire: true })); run(1.2);
    out.throwHits = tz.health < th && !!box.box;
    // Tekneyle kaçış (benzin tekneye)
    start('level-1'); clearZombies();
    const bt = g.world.boat.pos;
    for (let i = 0; i < 3; i++) { g.player.carryingGas = true; g.player.pos.set(bt.x + 2.5, 0, bt.z + 1.5); run(2.3, { interact: true }); g.tick(1 / 30, S()); }
    g.tick(1 / 30, S({ interactPressed: true }));
    out.boatEscape = g.state === 'escaping' && g.escapeKind === 'boat';
    g.state = 'test';
    // Kol saati: kameralar ve yatak
    start('level-1'); clearZombies();
    out.cams = g.world.cctv.length;
    g.tick(1 / 30, S({ watch: true }));
    const wOpen = g.watch.open;
    g.tick(1 / 30, S({ camNext: true }));
    out.watch = wOpen && g.watch.index === 1;
    const wc = g.world.cctv[1];
    const wYaw = g.player.yaw;
    g.tick(1 / 30, S({ lookX: 0.5 }));
    const wc0 = wc.yaw;
    g.tick(1 / 30, S({ lookX: 0.5 }));
    out.camTurn = Math.abs(wc0 - wc.yaw - 0.5) < 1e-6 && g.player.yaw === wYaw;
    g.tick(1 / 30, S({ watch: true }));
    out.beds = g.world.beds.length;
    const bed = g.world.beds[0];
    for (const [dx, dz] of [[1.5, 0], [-1.5, 0], [0, 1.6], [0, -1.6]]) if (!g.collision.blockedAt(bed.x + dx, bed.z + dz, 0.35, 1.7)) { g.player.pos.set(bed.x + dx, 0, bed.z + dz); break; }
    g.dayNight.time = 280; g.tick(1 / 30, S({ interactPressed: true }));
    for (let i = 0; i < 90 && g.state === 'sleeping'; i++) g.tickSleep(1 / 30);
    out.slept = g.state === 'playing' && g.dayNight.time % 360 < 20;
    g.state = 'test';
    // ---- Araç ----
    start('level-1'); clearZombies();
    const jeep = g.vehicles.list.find((v) => v.typeKey === 'jeep');
    g.player.pos.set(jeep.state.x + 3, 0, jeep.state.z);
    g.vehicles.enter(jeep);
    const j0 = jeep.pos.clone();
    run(2, { moveY: 1 });
    out.jeepDrives = jeep.pos.distanceTo(j0) > 5;
    // Hasarlı araç yavaş gider; parça takılınca hızlanır
    g.vehicles.exit(true); clearZombies();
    const fixV = g.vehicles.spawn('jeep', -40, 140, 0);
    const topSpeed = () => { fixV.state.x = -40; fixV.state.z = 140; fixV.state.speed = 0; let m = 0; g.vehicles.enter(fixV); for (let i = 0; i < 45; i++) { g.tick(1 / 30, S({ moveY: 1 })); m = Math.max(m, fixV.state.speed); } g.vehicles.exit(true); return m; };
    fixV.hp = fixV.spec.hp * 0.3;
    const slow = topSpeed();
    fixV.hp = fixV.spec.hp * 0.3;
    g.inventory.addPart('engine');
    for (const pk of [...g.pickups.list]) if (Math.hypot(pk.pos.x - g.player.pos.x, pk.pos.z - g.player.pos.z) < 5) g.pickups.remove(pk);
    g.tick(1 / 30, S({ interactPressed: true, interact: true }));
    run(2.4, { interact: true });
    out.repaired = fixV.health > 0.99 && g.inventory.parts.engine === 0 && !g.player.vehicle;
    out.damageSlows = slow < topSpeed() * 0.8;
    // ---- 2. bölüm ----
    start('level-2'); clearZombies();
    const m2 = g.mission;
    for (const k of m2.children) { if (k.barricade) g.breakBarricade(k.barricade); g.player.pos.set(k.pos.x + 1.5, 0, k.pos.z); if (g.player.vehicle) g.vehicles.exit(true); g.player.pos.set(k.pos.x + 1.5, 0, k.pos.z); g.tick(1 / 30, S({ interactPressed: true })); }
    out.kidsFollow = m2.children.filter((k) => k.state === 'following').length;
    // ---- 3. bölüm ----
    start('level-3'); clearZombies();
    const m3 = g.mission;
    for (const py of g.world.pylons) while (py.alive) g.damagePylon(py, 60);
    run(0.1);
    g.zombies.damage(m3.boss, 9999, 'head', 'bullet'); run(0.1);
    out.reactorOpen = !g.world.reactorDoor.locked;
    // ---- 4. bölüm ----
    start('level-4'); clearZombies();
    out.launchStage = g.mission.stage;
    start('level-4s');
    out.station = g.mission.constructor.name + ':' + g.player.gravity;
    // ---- Hayatta kal ----
    start('survival');
    out.survival = g.mission.constructor.name + ':' + g.animals.aliveCount;
    // ---- Rastgele harita: üç tohumda engelde doğma yok ----
    g.fixedLayout = false;
    const bad = [];
    for (const seed of [101, 202, 303]) {
      g.newSeed = () => seed;
      start('level-1');
      const col = g.collision;
      if (col.blockedAt(g.player.pos.x, g.player.pos.z, 0.4, 1.7)) bad.push(seed + ':oyuncu');
      for (const k of g.pickups.list) if (k.type === 'gas' && col.blockedAt(k.pos.x, k.pos.z, 0.4, 1)) bad.push(seed + ':benzin');
      for (const q of g.world.places) if (col.blockedAt(q.doorX, q.doorZ, 0.4, 1.7)) bad.push(seed + ':' + q.id);
      for (const v of g.vehicles.list) {
        const b = v.box;
        col.remove(b);
        if (col.blockedAt(v.state.x, v.state.z, 0.8, 1.5)) bad.push(seed + ':' + v.typeKey);
        col.add(b);
      }
    }
    out.randomMap = bad.join(' ') || 'ok';
    delete g.newSeed;
    g.fixedLayout = true;
    // ---- Kayıt ----
    start('level-1'); clearZombies();
    g.player.pos.set(40, 0, 40); g.state = 'playing';
    out.saved = g.saveGame();
    g.player.health = 0; g.player.alive = false; g.showEnd(false);
    g.menuAction('load'); g.state = 'test';
    out.loaded = Math.round(g.player.pos.x) === 40 && Math.round(g.player.pos.z) === 40;
    return out;
  });

  check('tabanca kafadan tek vuruş', r.pistolHeadshot);
  check('kova 2 vuruş yutar (3. vuruşta ölür)', r.bucketHeadHits === 3, r.bucketHeadHits);
  check('sürünen zombi vurulur', r.crawlerHit);
  check('patlayan zombi kafadan vurulunca patlar', r.exploderHeadshotExplodes);
  check('silahlı zombi silah düşürür', r.weaponDrop);
  check('zombi ısırır', r.zombieBites);
  check('3 benzin dökülür', r.gas === 3, r.gas);
  check('kaçış başlar', r.escape === 'escaping', r.escape);
  check('tekneyle kaçış başlar', r.boatEscape);
  check('kol saati açılır, kamera değişir', r.watch && r.cams >= 10, r.cams);
  check('kol saati kamerası çevrilir, oyuncu dönmez', r.camTurn);
  check('yatakta uyuyunca sabah olur', r.beds >= 10 && r.slept, r.beds);
  check('eşya kaldırılır', r.carry);
  check('fırlatılan eşya zombiye çarpar ve yere yerleşir', r.throwHits);
  check('cip sürülür', r.jeepDrives);
  check('hasarlı araç yavaş gider', r.damageSlows);
  check('E basılı tutunca parça takılır, araca binilmez', r.repaired);
  check('2. bölüm: 3 çocuk takip eder', r.kidsFollow === 3, r.kidsFollow);
  check('3. bölüm: boss ölünce kapı açılır', r.reactorOpen);
  check('6. bölüm başlar', r.launchStage === 'reach', r.launchStage);
  check('uzay istasyonu düşük yerçekimi', r.station === 'StationMission:7', r.station);
  check('hayatta kal: geyikler', /SurvivalMission:\d+/.test(r.survival) && !r.survival.endsWith(':0'), r.survival);
  check('rastgele harita: oyuncu, benzin ve araçlar engelde değil', r.randomMap === 'ok', r.randomMap);
  check('kaydet ve kayıttan dön', r.saved && r.loaded);
  const n = await page.evaluate(() => {
    const g = window.__game;
    const S = (o = {}) => Object.assign(g.input.emptyState(), o);
    const run = (sec, o = {}) => {
      for (let t = 0; t < sec; t += 1 / 30) g.tick(1 / 30, S(o));
    };
    const open = (action) => {
      localStorage.setItem('zondi-acik', JSON.stringify({ step: 8 }));
      g.menuAction(action);
      g.state = 'test';
      run(0.3);
    };
    const out = {};
    for (const l of [6, 7, 8, 9]) {
      open(`level-${l}`);
      out[l] = `${g.mission.constructor.name}:${g.mission.squad.members.length}`;
    }
    // Balta ev duvarında geçit açar, oyuncu içinden geçer
    open('level-3');
    for (const z of g.zombies.list) g.scene.remove(z.mesh);
    g.zombies.list = [];
    g.spawner.disabled = true;
    g.inventory.addWeapon('axe');
    g.inventory.select(12);
    g.player.pos.set(-68.4, 0, -70);
    g.player.yaw = -Math.PI / 2;
    g.player.pitch = 0;
    for (let i = 0; i < 2; i++) run(0.85, { fire: true });
    run(1, { moveY: 1 });
    out.axe = g.player.pos.x > -65.5;
    // Dürbün
    g.inventory.addWeapon('awm', 10);
    g.inventory.select(10);
    run(1, { aim: true });
    out.fov = Math.round(g.camera.fov);
    // L: silah öne düşer, E ile mermisiyle geri alınır
    const ammo = g.inventory.mag.awm + g.inventory.reserve.awm;
    g.player.pos.set(0, 0, 60);
    run(0.1);
    g.tick(1 / 30, S({ drop: true }));
    const dropped = !g.inventory.owned.awm;
    const pk = g.pickups.list.find((q) => q.weapon === 'awm');
    g.player.pos.set(pk.pos.x, 0, pk.pos.z);
    g.tick(1 / 30, S({ interactPressed: true }));
    out.drop = dropped && g.inventory.owned.awm && g.inventory.mag.awm + g.inventory.reserve.awm === ammo;
    // Ses: susturucusuz atış uzaktaki zombileri çeker, susturuculu atışı kimse duymaz
    const clear = () => {
      for (const z of g.zombies.list) g.scene.remove(z.mesh);
      g.zombies.list = [];
    };
    const heard = () => g.zombies.list.filter((z) => z.investigating || z.alerted).length;
    open('level-6');
    g.spawner.disabled = true;
    clear();
    g.inventory.addWeapon('pistol', 40);
    g.inventory.select(1);
    g.player.pitch = 1.2;
    const P = g.player.pos;
    for (let i = 0; i < 3; i++) g.zombies.spawn('normal', P.x - 4 + i * 4, P.z - 38, {});
    g.tick(1 / 30, S({ silencer: true }));
    g.weapons.shoot('pistol');
    out.quiet = heard();
    g.tick(1 / 30, S({ silencer: true }));
    g.weapons.shoot('pistol');
    out.loud = heard();
    clear();
    // Eğilme: göz alçalır, tekrar basınca kalkar
    g.tick(1 / 30, S({ crouch: true }));
    run(1);
    const low = g.player.eye.y;
    g.tick(1 / 30, S({ crouch: true }));
    run(1);
    out.crouch = low < 1 && g.player.eye.y > 1.6;
    // Yeni silahlar ateş eder, kutu yalnız kendi silahına mermi verir
    const guns = ['deagle', 'ak47', 'm4', 'lmg', 'crossbow', 'launcher'];
    out.guns = guns.filter((w) => {
      g.inventory.addWeapon(w, 30);
      while (g.inventory.activeId !== w) g.inventory.cycle(1);
      g.weapons.onSwitch();
      g.player.pitch = 0.9;
      run(0.8);
      const had = g.inventory.mag[w];
      g.tick(1 / 30, S({ fire: true, firePressed: true }));
      const ok = had > 0 && g.inventory.mag[w] === had - 1;
      run(0.6);
      return ok;
    }).length;
    run(4);
    g.player.pitch = 0;
    g.player.health = 100;
    const inv0 = { ...g.inventory.reserve };
    g.inventory.reserve.awm = 0;
    inv0.awm = 0;
    g.collect(g.pickups.spawn('ammo', P.x, P.z, { ammoFor: 'awm' }));
    out.box = g.inventory.reserve.awm > 0 && Object.keys(inv0).every((k) => k === 'awm' || inv0[k] === g.inventory.reserve[k]);
    out.places = g.world.places.filter((q) => g.collision.blockedAt(q.doorX, q.doorZ, 0.4, 1.7)).map((q) => q.id).join(' ');
    // Telsiz: Defne A bölgesine gider, geri çağrılır
    const defne = g.mission.squad.get('defne');
    defne.join();
    defne.pos.set(P.x, 0, P.z - 3);
    g.tick(1 / 30, S({ radio: true }));
    const opened = g.command.open;
    g.tick(1 / 30, S({ key: 0 }));
    out.sent = opened && !g.command.open && defne.zoneId === 'A';
    run(40);
    const A = g.command.zones[0];
    out.zone = defne.cmd && defne.cmd.arrived && Math.hypot(defne.pos.x - A.x, defne.pos.z - A.z) < 4;
    g.tick(1 / 30, S({ radio: true }));
    g.tick(1 / 30, S({ key: 3 }));
    run(12);
    out.back = !defne.cmd && defne.pos.distanceTo(P) < 6;
    return out;
  });
  check('susturuculu atışa zombi gelmez, susturucusuza gelir', n.quiet === 0 && n.loud === 3, `${n.quiet}/${n.loud}`);
  check('C ile eğilir ve kalkar', n.crouch);
  check('altı yeni silah da ateş eder', n.guns === 6, n.guns);
  check('mermi kutusu yalnız kendi silahına yarar', n.box);
  check('altı yeni yapının kapı önü açık', n.places === '', n.places);
  check('telsizle A bölgesine gönderilen Defne oraya varır', n.sent && n.zone);
  check('telsizle geri çağrılan Defne yanına gelir', n.back);
  check('L ile silah bırakılır, E ile geri alınır', n.drop);
  check('4. bölüm: birlik', n[6] === 'SquadMission:3', n[6]);
  check('5. bölüm: yeraltı laboratuvarı', n[7] === 'UndergroundMission:3', n[7]);
  check('8. bölüm: Ay yüzeyi', n[8] === 'MoonMission:2', n[8]);
  check('9. bölüm: Ay mağarası', n[9] === 'CaveMission:2', n[9]);
  check('balta duvarda geçit açar', n.axe);
  check('AWM dürbünü açılır', n.fov === 12, n.fov);
  check('sayfa hatası yok', errors.length === 0, errors.slice(0, 3).join(' | '));

  let fail = 0;
  for (const c of checks) {
    if (!c.ok) fail++;
    console.log(`${c.ok ? 'GEÇTİ' : 'KALDI'}  ${c.name}${c.info !== '' ? `  (${c.info})` : ''}`);
  }
  console.log(`\n${checks.length - fail}/${checks.length} geçti`);
  await browser.close();
  process.exit(fail ? 1 : 0);
})();
