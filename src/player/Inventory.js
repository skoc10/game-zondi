import { WEAPONS, SLOTS, GUNS, MELEE, KEY_GROUPS, ITEM_MAX } from '../weapons/weaponData.js';
import { canSilence, sanitizeSilenced } from '../weapons/noise.js';
import { emptyParts, sanitizeParts, partCount, PARTS_MAX } from '../vehicles/parts.js';
import { emptyGear, sanitizeGear, FLASH_LEVELS } from './gear.js';

export class Inventory {
  constructor() {
    this.reset();
  }

  reset() {
    // Levye ve bıçak hep yanında
    this.owned = Object.fromEntries([...MELEE, ...GUNS].map((id) => [id, id === 'crowbar' || id === 'knife']));
    this.mag = Object.fromEntries(GUNS.map((id) => [id, 0]));
    this.reserve = Object.fromEntries(GUNS.map((id) => [id, 0]));
    this.lastOfKey = {};
    this.counts = { grenade: 0, head: 0, tnt: 0, c4: 0 };
    this.throwKind = 'grenade';
    this.active = 0;
    // Giyilen ekipman ve çanta; fener seviyesi
    this.gear = emptyGear();
    this.flashLevel = 1;
    // Araç tamir parçaları
    this.parts = emptyParts();
    // Susturucu takılı silahlar
    this.silenced = {};
  }

  // Bölümler arası taşıma
  serialize() {
    return JSON.parse(JSON.stringify({
      owned: this.owned, mag: this.mag, reserve: this.reserve, counts: this.counts,
      throwKind: this.throwKind, active: this.active, gear: this.gear, flashLevel: this.flashLevel,
      parts: this.parts, silenced: this.silenced,
    }));
  }

  restore(data) {
    this.reset();
    if (!data || typeof data !== 'object') return;
    for (const key of ['owned', 'mag', 'reserve', 'counts']) {
      const src = data[key];
      if (!src || typeof src !== 'object') continue;
      for (const k of Object.keys(this[key])) {
        const v = src[k];
        if (key === 'owned') this.owned[k] = k === 'crowbar' || k === 'knife' ? true : !!v;
        else if (Number.isFinite(v) && v >= 0) this[key][k] = Math.floor(v);
      }
    }
    for (const k of Object.keys(this.counts)) this.counts[k] = Math.min(ITEM_MAX[k], this.counts[k]);
    for (const k of Object.keys(this.mag)) {
      this.mag[k] = Math.min(WEAPONS[k].mag, this.mag[k]);
      this.reserve[k] = Math.min(WEAPONS[k].maxReserve, this.reserve[k]);
    }
    if (data.throwKind === 'head' || data.throwKind === 'grenade') this.throwKind = data.throwKind;
    if (Number.isInteger(data.active)) this.active = data.active;
    this.gear = sanitizeGear(data.gear);
    this.parts = sanitizeParts(data.parts);
    this.silenced = sanitizeSilenced(data.silenced);
    if (FLASH_LEVELS[data.flashLevel]) this.flashLevel = data.flashLevel;
    this.ensureValid();
  }

  get activeId() {
    return SLOTS[this.active];
  }

  hasSlot(i) {
    const id = SLOTS[i];
    if (id in this.owned) return this.owned[id];
    if (id === 'throwable') return this.counts.grenade + this.counts.head > 0;
    return this.counts[id] > 0;
  }

  fixThrowKind() {
    if (this.counts[this.throwKind] <= 0) {
      this.throwKind = this.counts.grenade > 0 ? 'grenade' : 'head';
    }
  }

  // Aynı fırlatılabilir slotuna tekrar basınca bomba ↔ kafa değişir.
  select(i) {
    if (i < 0 || i >= SLOTS.length || !this.hasSlot(i)) return false;
    if (i === this.active && SLOTS[i] === 'throwable') {
      const other = this.throwKind === 'grenade' ? 'head' : 'grenade';
      if (this.counts[other] > 0) this.throwKind = other;
    }
    this.active = i;
    this.fixThrowKind();
    return true;
  }

  // Sayı tuşu: gruptaki son kullanılan silah; zaten eldeyse sıradaki
  // Bir tuşta toplanan silahlardan eldekiler
  ownedOfKey(k) {
    return KEY_GROUPS[k].filter((id) => this.hasSlot(SLOTS.indexOf(id)));
  }

  // Eşya çubuğunda o tuş için görünen silah: eldeki, yoksa son kullanılan
  shownOfKey(k) {
    const have = this.ownedOfKey(k);
    if (have.includes(this.activeId)) this.lastOfKey[k] = this.activeId;
    return have.includes(this.lastOfKey[k]) ? this.lastOfKey[k] : have[0];
  }

  selectKey(k) {
    const group = KEY_GROUPS[k];
    if (!group) return false;
    const have = this.ownedOfKey(k);
    if (!have.length) return false;
    const cur = have.indexOf(this.activeId);
    const id = cur >= 0 ? have[(cur + 1) % have.length] : this.shownOfKey(k);
    this.lastOfKey[k] = id;
    return this.select(SLOTS.indexOf(id));
  }

  cycle(dir) {
    const n = SLOTS.length;
    for (let k = 1; k <= n; k++) {
      const i = (this.active + dir * k + n * 2) % n;
      if (this.hasSlot(i)) {
        this.active = i;
        this.fixThrowKind();
        return true;
      }
    }
    return false;
  }

  // Elde biten eşya slotu boşaldıysa en iyi silaha geç
  ensureValid() {
    if (this.hasSlot(this.active)) {
      this.fixThrowKind();
      return;
    }
    for (const id of ['m4', 'ak47', 'laser', 'smg', 'lmg', 'shotgun', 'deagle', 'pistol', 'crossbow', 'awm', 'sniper', 'launcher', 'rocket']) {
      if (this.owned[id]) {
        this.active = SLOTS.indexOf(id);
        return;
      }
    }
    this.active = 0;
  }

  // Yeni silahsa true döner (otomatik seçim için)
  addWeapon(id, ammo = 0) {
    const w = WEAPONS[id];
    const isNew = !this.owned[id];
    this.owned[id] = true;
    if (w.kind === 'melee') return isNew;
    if (isNew) {
      const inMag = Math.min(ammo, w.mag);
      this.mag[id] = inMag;
      ammo -= inMag;
    }
    this.reserve[id] = Math.min(w.maxReserve, this.reserve[id] + ammo);
    return isNew;
  }

  // Yere bırakılabilir mi: levye ve bıçak hep yanında kalır
  canDrop(id) {
    if (id === 'crowbar' || id === 'knife') return false;
    return id in this.owned ? this.owned[id] : this.counts[id] > 0;
  }

  // Silahı bütün mermisiyle, bomba ve patlayıcıyı birer birer çıkarır. Yere düşecek eşyayı döner.
  drop(id) {
    if (!this.canDrop(id)) return null;
    if (!(id in this.owned)) {
      this.counts[id]--;
      this.ensureValid();
      return { type: id };
    }
    const ammo = (this.mag[id] || 0) + (this.reserve[id] || 0);
    this.owned[id] = false;
    if (id in this.mag) {
      this.mag[id] = 0;
      this.reserve[id] = 0;
    }
    this.ensureValid();
    return { type: 'weapon', weapon: id, ammo };
  }

  // Susturucuyu takar ya da çıkarır: yeni durum, takılamıyorsa null
  toggleSilencer(id) {
    if (!canSilence(id) || !this.owned[id]) return null;
    if (this.silenced[id]) delete this.silenced[id];
    else this.silenced[id] = true;
    return !!this.silenced[id];
  }

  addAmmo(id, n) {
    const before = this.reserve[id];
    this.reserve[id] = Math.min(WEAPONS[id].maxReserve, before + n);
    return this.reserve[id] - before;
  }

  // Yerde çıkacak mermi kutusunun türü: çoğunlukla eldeki silahlardan, bazen başka bir silahtan.
  // Silahı olmayan mermi de alınır, silah bulununca hazır olur.
  ammoPickupKind(rng = Math.random) {
    if (rng() < 0.8) return this.ammoBoxTarget(rng);
    return GUNS[Math.floor(rng() * GUNS.length)];
  }

  // Mermi kutusu: sahip olunan silahlardan rastgele birine; hiç yoksa tabancaya
  ammoBoxTarget(rng = Math.random) {
    const owned = GUNS.filter((g) => this.owned[g] && this.reserve[g] < WEAPONS[g].maxReserve);
    if (owned.length === 0) return 'pistol';
    return owned[Math.floor(rng() * owned.length)];
  }

  addItem(kind, n = 1) {
    const before = this.counts[kind];
    this.counts[kind] = Math.min(ITEM_MAX[kind], before + n);
    return this.counts[kind] - before;
  }

  get partsFull() {
    return partCount(this.parts) >= PARTS_MAX;
  }

  addPart(id) {
    if (this.partsFull) return false;
    this.parts[id]++;
    return true;
  }

  usePart(id) {
    if (!this.parts[id]) return false;
    this.parts[id]--;
    return true;
  }

  useItem(kind) {
    if (this.counts[kind] <= 0) return false;
    this.counts[kind]--;
    this.ensureValid();
    return true;
  }

  canReload(id) {
    const w = WEAPONS[id];
    return !!w && w.mag !== undefined && this.mag[id] < w.mag && this.reserve[id] > 0;
  }

  reload(id) {
    const need = WEAPONS[id].mag - this.mag[id];
    const take = Math.min(need, this.reserve[id]);
    this.mag[id] += take;
    this.reserve[id] -= take;
    return take;
  }

  useAmmo(id) {
    if (this.mag[id] <= 0) return false;
    this.mag[id]--;
    return true;
  }
}
