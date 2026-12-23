import { GIFTS, applyGift } from './moonLogic.js';
import { BOX_AMMO, WEAPONS } from '../weapons/weaponData.js';

// Zararsız Ay canlısını sevmek (E): her canlı bir kez hediye verir.
// İpucu gösterdiyse true döner. 'petted' etiketi kayıtta da saklanır.
export function petFriend(g, s) {
  const p = g.player.pos;
  const z = g.zombies.list.find((o) => o.alive && o.type.passive && o.tag !== 'petted' && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) < 2.8);
  if (!z) return false;
  g.prompt = { text: `${z.type.name}: sev` };
  if (!s.interactPressed) return true;
  z.tag = 'petted';
  const gift = GIFTS[z.typeKey];
  const r = applyGift(gift, g.player);
  g.player.health = r.health;
  g.player.armor = r.armor;
  if (gift.ammo) {
    const id = g.inventory.ammoBoxTarget();
    const n = g.inventory.addAmmo(id, BOX_AMMO[id]);
    g.hud.toast(`${gift.text} (+${n} ${WEAPONS[id].name})`);
  } else g.hud.toast(gift.text);
  g.audio.play('alien', z.pos, 0.6, 1.8);
  g.particles.emit({ pos: z.chestPos, count: 16, colors: ['#ff80ab', '#ff4081', '#fff59d'], speed: 2, up: 2.5, life: 1.1, size: 0.13, glow: true, gravity: -0.6 });
  return true;
}
