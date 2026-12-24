// Bölüm başında oyuncunun yanına bırakılan yeni silahlar [silah, mermi]
export function starterWeapons(level) {
  const list = [['axe', 0]];
  if (level === 1) list.push(['deagle', 14]);
  if (level >= 2 && level !== 5) list.push(['sniper', 24], ['crossbow', 12]);
  if (level >= 3 && level !== 5) list.push(['ak47', 90], ['m4', 90]);
  if ([4, 6, 7, 8, 9].includes(level)) list.push(['awm', 15], ['lmg', 200], ['launcher', 12]);
  return list;
}

// Bölüm doğrudan (kayıtsız) başlatılınca verilen hazır eşyalar
// sub 'space': fırlatmadan sonra istasyonda başlanırsa lazer de verilir
export function applyLoadout(level, inventory, player, sub = null) {
  if (level === 2) {
    inventory.addWeapon('pistol', 36);
    inventory.select(1);
  } else if (level === 3) {
    inventory.addWeapon('pistol', 36);
    inventory.addWeapon('shotgun', 24);
    inventory.addWeapon('smg', 120);
    inventory.addItem('grenade', 3);
    inventory.addItem('c4', 2);
    inventory.select(3);
    player.armor = 50;
  } else if (level === 6 || level === 7) {
    inventory.addWeapon('pistol', 48);
    inventory.addWeapon('shotgun', 30);
    inventory.addWeapon('smg', 180);
    inventory.addItem('grenade', 4);
    inventory.addItem('c4', 2);
    inventory.select(3);
    player.armor = 100;
  } else if (level === 8 || level === 9) {
    inventory.addWeapon('pistol', 48);
    inventory.addWeapon('shotgun', 36);
    inventory.addWeapon('smg', 180);
    inventory.addWeapon('rocket', 5);
    inventory.addWeapon('laser', 96);
    inventory.addItem('grenade', 4);
    inventory.select(8);
    player.armor = 100;
  } else if (level === 5) {
    // Hayatta kalma: az mermi, avlanmak için
    inventory.addWeapon('pistol', 18);
    inventory.select(1);
  } else if (level === 4) {
    inventory.addWeapon('pistol', 36);
    inventory.addWeapon('shotgun', 24);
    inventory.addWeapon('smg', 150);
    inventory.addWeapon('rocket', 6);
    inventory.addItem('grenade', 4);
    inventory.addItem('tnt', 2);
    inventory.select(3);
    player.armor = 100;
    if (sub === 'space') {
      inventory.addWeapon('laser', 72);
      inventory.select(8);
    }
  }
}
