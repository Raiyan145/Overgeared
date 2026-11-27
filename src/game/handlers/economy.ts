import { and, desc, eq, ne } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import { characters, equipmentItems, guilds, marketListings, tradeOffers } from '../../db/schema.ts';
import {
  CATEGORY_TO_SLOT,
  CRAFT_RECIPES,
  EquipmentCategory,
  generateProceduralEquipment,
  SHOP_CATALOG,
} from '../data/items.ts';
import {
  addMaterial,
  advanceQuests,
  consumeMaterial,
  findPlayerCharacter,
  getCharacterBundle,
  PlayerIdentity,
} from '../helpers.ts';
import { CommandResponse } from '../types.ts';

function noChar(cmd: string): CommandResponse {
  return {
    ok: false,
    command: cmd,
    embed: { title: 'No Character', description: 'Use `/start` to create your adventurer first.', color: 0xd97706 },
  };
}

export async function handleInventory(identity: PlayerIdentity): Promise<CommandResponse> {
  const existing = await findPlayerCharacter(identity);
  if (!existing) return noChar('inventory');

  const bundle = await getCharacterBundle(existing.id);
  if (!bundle) return noChar('inventory');

  const equippedList = bundle.equipped
    .map((e) => `• **[${e.equippedSlot}]** #${e.id} ${e.name}${e.enhancementLevel > 0 ? ` +${e.enhancementLevel}` : ''} (${e.rarity})`)
    .join('\n');

  const bagEquip = bundle.equip.filter((e) => !e.equippedSlot);
  const bagList = bagEquip
    .slice(0, 12)
    .map((e) => `• #${e.id} **${e.name}** (${e.rarity} ${e.category} · Lv.${e.levelReq} · ${e.valueGold}G)`)
    .join('\n');

  const matList = bundle.materials
    .map((m) => `• **${m.quantity}x ${m.name}** (${m.rarity} ${m.category})`)
    .join('\n');

  return {
    ok: true,
    command: 'inventory',
    embed: {
      title: `${existing.name} — Inventory & Treasury`,
      description: `Gold: **${existing.gold.toLocaleString()} G** · Equipment Count: **${bundle.equip.length}**`,
      color: 0xf59e0b,
      fields: [
        { name: 'Equipped Gear', value: equippedList || 'Nothing equipped.', inline: false },
        { name: 'Equipment Bag', value: bagList || 'Bag is empty.', inline: false },
        { name: 'Materials & Consumables', value: matList || 'No materials.', inline: false },
      ],
    },
    selectMenu:
      bagEquip.length > 0
        ? {
            id: 'sel_equip_item',
            placeholder: 'Select equipment from bag to equip...',
            command: 'equip',
            argKey: 'itemId',
            options: bagEquip.slice(0, 20).map((e) => ({
              label: `#${e.id} ${e.name} (${e.rarity})`,
              value: String(e.id),
              description: `${e.category} · Lv.${e.levelReq}`,
            })),
          }
        : undefined,
    buttons: [
      { id: 'inv_craft', label: 'Open Forge', style: 'primary', command: 'craft' },
      { id: 'inv_shop', label: 'Visit Merchant', style: 'secondary', command: 'shop' },
      { id: 'inv_mkt', label: 'Marketplace', style: 'secondary', command: 'market' },
    ],
    data: { equip: bundle.equip, materials: bundle.materials },
  };
}

export async function handleEquip(
  identity: PlayerIdentity,
  args: Record<string, unknown>
): Promise<CommandResponse> {
  const existing = await findPlayerCharacter(identity);
  if (!existing) return noChar('equip');

  const itemId = Number(args.itemId || 0);
  if (!itemId) return handleInventory(identity);

  const outcome = await db.transaction(async (tx) => {
    const [item] = await tx
      .select()
      .from(equipmentItems)
      .where(and(eq(equipmentItems.id, itemId), eq(equipmentItems.characterId, existing.id)))
      .limit(1);

    if (!item) return { ok: false, msg: 'Item not found in your inventory.' };
    if (existing.level < item.levelReq) {
      return { ok: false, msg: `Requires Level **${item.levelReq}** to equip.` };
    }

    const slot = CATEGORY_TO_SLOT[item.category as EquipmentCategory] || 'Accessory';
    await tx
      .update(equipmentItems)
      .set({ equippedSlot: null })
      .where(and(eq(equipmentItems.characterId, existing.id), eq(equipmentItems.equippedSlot, slot)));

    await tx.update(equipmentItems).set({ equippedSlot: slot }).where(eq(equipmentItems.id, item.id));
    return { ok: true, msg: `Equipped **${item.name}** in your **${slot}** slot.`, item };
  });

  return {
    ok: outcome.ok,
    command: 'equip',
    embed: {
      title: outcome.ok ? 'Equipment Updated' : 'Cannot Equip',
      description: outcome.msg,
      color: outcome.ok ? 0x16a34a : 0xdc2626,
    },
    buttons: [{ id: 'eq_inv', label: 'Back to Inventory', style: 'primary', command: 'inventory' }],
  };
}

export async function handleUnequip(
  identity: PlayerIdentity,
  args: Record<string, unknown>
): Promise<CommandResponse> {
  const existing = await findPlayerCharacter(identity);
  if (!existing) return noChar('unequip');

  const itemId = Number(args.itemId || 0);
  const slot = typeof args.slot === 'string' ? args.slot : '';

  if (itemId) {
    await db
      .update(equipmentItems)
      .set({ equippedSlot: null })
      .where(and(eq(equipmentItems.id, itemId), eq(equipmentItems.characterId, existing.id)));
  } else if (slot) {
    await db
      .update(equipmentItems)
      .set({ equippedSlot: null })
      .where(and(eq(equipmentItems.characterId, existing.id), eq(equipmentItems.equippedSlot, slot)));
  } else {
    return {
      ok: false,
      command: 'unequip',
      embed: { title: 'Specify Item or Slot', description: 'Provide an itemId or slot name to unequip.', color: 0xd97706 },
    };
  }

  return {
    ok: true,
    command: 'unequip',
    embed: { title: 'Gear Unequipped', description: 'Moved item safely into your bag.', color: 0x3b82f6 },
    buttons: [{ id: 'uneq_inv', label: 'View Inventory', style: 'primary', command: 'inventory' }],
  };
}

export async function handleShop(
  identity: PlayerIdentity,
  args: Record<string, unknown>
): Promise<CommandResponse> {
  const existing = await findPlayerCharacter(identity);
  if (!existing) return noChar('shop');

  const buyKey = typeof args.buyKey === 'string' ? args.buyKey : '';
  const sellItemId = Number(args.sellItemId || 0);
  const quantity = Math.max(1, Math.min(20, Number(args.quantity || 1)));

  if (buyKey) {
    const item = SHOP_CATALOG.find((s) => s.key === buyKey);
    if (!item) {
      return { ok: false, command: 'shop', embed: { title: 'Not Found', description: 'Unknown merchant item.', color: 0xdc2626 } };
    }
    const totalCost = item.priceGold * quantity;

    const res = await db.transaction(async (tx) => {
      const [c] = await tx.select().from(characters).where(eq(characters.id, existing.id)).limit(1);
      if (!c || c.gold < totalCost) return { ok: false, msg: `Need **${totalCost} Gold** (you have ${c?.gold ?? 0} G).` };

      await tx.update(characters).set({ gold: c.gold - totalCost }).where(eq(characters.id, c.id));

      if (item.key === 'guild_horn' && c.guildId) {
        const [g] = await tx.select().from(guilds).where(eq(guilds.id, c.guildId)).limit(1);
        if (g) {
          await tx
            .update(guilds)
            .set({ xp: g.xp + 120 * quantity, reputation: g.reputation + 40 * quantity })
            .where(eq(guilds.id, g.id));
        }
      } else {
        await addMaterial(tx, c.id, item.key, item.name, item.category, item.rarity, quantity, item.description);
      }

      return { ok: true, msg: `Purchased **${quantity}x ${item.name}** for **${totalCost} Gold**.` };
    });

    return {
      ok: res.ok,
      command: 'shop',
      embed: { title: res.ok ? 'Purchase Complete' : 'Insufficient Gold', description: res.msg, color: res.ok ? 0x16a34a : 0xdc2626 },
      buttons: [{ id: 'shp_back', label: 'Back to Merchant', style: 'primary', command: 'shop' }],
    };
  }

  if (sellItemId) {
    const res = await db.transaction(async (tx) => {
      const [eqItem] = await tx
        .select()
        .from(equipmentItems)
        .where(and(eq(equipmentItems.id, sellItemId), eq(equipmentItems.characterId, existing.id)))
        .limit(1);

      if (!eqItem) return { ok: false, msg: 'Item not found in your inventory.' };
      if (eqItem.equippedSlot) return { ok: false, msg: 'Unequip the item before selling it.' };

      const [c] = await tx.select().from(characters).where(eq(characters.id, existing.id)).limit(1);
      if (!c) return { ok: false, msg: 'Character not found.' };

      await tx.delete(equipmentItems).where(eq(equipmentItems.id, eqItem.id));
      await tx.update(characters).set({ gold: c.gold + eqItem.valueGold }).where(eq(characters.id, c.id));

      return { ok: true, msg: `Sold **${eqItem.name}** to the Merchant for **+${eqItem.valueGold} Gold**.` };
    });

    return {
      ok: res.ok,
      command: 'shop',
      embed: { title: res.ok ? 'Item Sold' : 'Sale Failed', description: res.msg, color: res.ok ? 0x16a34a : 0xdc2626 },
      buttons: [{ id: 'shp_back2', label: 'Back to Merchant', style: 'primary', command: 'shop' }],
    };
  }

  return {
    ok: true,
    command: 'shop',
    embed: {
      title: 'Royal Citadel Merchant',
      description: `Your Purse: **${existing.gold.toLocaleString()} Gold**\nSelect supplies to purchase or sell unused bag gear.`,
      color: 0xf59e0b,
      fields: SHOP_CATALOG.map((s) => ({
        name: `${s.name} — ${s.priceGold} G`,
        value: `${s.rarity} ${s.category} · ${s.description}`,
        inline: true,
      })),
    },
    buttons: [
      { id: 'buy_hp', label: 'Buy HP Vial (45G)', style: 'primary', command: 'shop', args: { buyKey: 'hp_potion', quantity: 1 } },
      { id: 'buy_mp', label: 'Buy MP Elixir (50G)', style: 'primary', command: 'shop', args: { buyKey: 'mp_potion', quantity: 1 } },
      { id: 'buy_stone', label: 'Buy Enhance Stone (120G)', style: 'success', command: 'shop', args: { buyKey: 'enhance_stone', quantity: 1 } },
      { id: 'buy_scroll', label: 'Buy Enchant Scroll (280G)', style: 'secondary', command: 'shop', args: { buyKey: 'arcane_scroll', quantity: 1 } },
    ],
    selectMenu: {
      id: 'sel_shop_buy',
      placeholder: 'Select an item to purchase...',
      command: 'shop',
      argKey: 'buyKey',
      options: SHOP_CATALOG.map((s) => ({
        label: `${s.name} (${s.priceGold} G)`,
        value: s.key,
        description: s.description,
      })),
    },
  };
}

export async function handleCraft(
  identity: PlayerIdentity,
  args: Record<string, unknown>
): Promise<CommandResponse> {
  const existing = await findPlayerCharacter(identity);
  if (!existing) return noChar('craft');

  const action = typeof args.action === 'string' ? args.action : '';
  const itemId = Number(args.itemId || 0);
  const recipeKey = typeof args.recipeKey === 'string' ? args.recipeKey : '';

  if (action === 'enhance' && itemId) {
    const res = await db.transaction(async (tx) => {
      const [item] = await tx
        .select()
        .from(equipmentItems)
        .where(and(eq(equipmentItems.id, itemId), eq(equipmentItems.characterId, existing.id)))
        .limit(1);
      if (!item) return { ok: false, msg: 'Item not found.' };
      if (item.enhancementLevel >= 15) return { ok: false, msg: 'Item is already at max enhancement (+15).' };

      const goldCost = 75 * (item.enhancementLevel + 1);
      const [c] = await tx.select().from(characters).where(eq(characters.id, existing.id)).limit(1);
      if (!c || c.gold < goldCost) return { ok: false, msg: `Need **${goldCost} Gold** to enhance.` };

      const hasStone = await consumeMaterial(tx, existing.id, 'enhance_stone', 1);
      if (!hasStone) return { ok: false, msg: 'Requires **1x Enhancement Stone**.' };

      await tx.update(characters).set({ gold: c.gold - goldCost }).where(eq(characters.id, c.id));
      const successChance = Math.max(45, 100 - item.enhancementLevel * 4);
      const succeeded = Math.random() * 100 < successChance;

      if (succeeded) {
        await tx
          .update(equipmentItems)
          .set({ enhancementLevel: item.enhancementLevel + 1 })
          .where(eq(equipmentItems.id, item.id));
        await advanceQuests(tx, existing.id, 'craft', 1);
        return { ok: true, msg: `Success! **${item.name}** reinforced to **+${item.enhancementLevel + 1}**!` };
      }
      return { ok: true, msg: `Enhancement failed (${successChance}% rate). Stone was consumed, item remained intact.` };
    });

    return {
      ok: res.ok,
      command: 'craft',
      embed: { title: 'Forge Enhancement', description: res.msg, color: res.ok ? 0xf59e0b : 0xdc2626 },
      buttons: [{ id: 'crf_back', label: 'Back to Forge', style: 'primary', command: 'craft' }],
    };
  }

  if (action === 'enchant' && itemId) {
    const enchants = ['Sharpness', 'Arcane', 'Bastion', 'Precision'];
    const chosen = enchants[Math.floor(Math.random() * enchants.length)];

    const res = await db.transaction(async (tx) => {
      const [item] = await tx
        .select()
        .from(equipmentItems)
        .where(and(eq(equipmentItems.id, itemId), eq(equipmentItems.characterId, existing.id)))
        .limit(1);
      if (!item) return { ok: false, msg: 'Item not found.' };

      const hasScroll = await consumeMaterial(tx, existing.id, 'arcane_scroll', 1);
      if (!hasScroll) return { ok: false, msg: 'Requires **1x Arcane Enchant Scroll**.' };

      await tx.update(equipmentItems).set({ enchantment: chosen }).where(eq(equipmentItems.id, item.id));
      await advanceQuests(tx, existing.id, 'craft', 1);
      return { ok: true, msg: `Inscribed **[${chosen}]** enchantment onto **${item.name}**!` };
    });

    return {
      ok: res.ok,
      command: 'craft',
      embed: { title: 'Arcane Enchanting', description: res.msg, color: res.ok ? 0x8b5cf6 : 0xdc2626 },
      buttons: [{ id: 'crf_back2', label: 'Back to Forge', style: 'primary', command: 'craft' }],
    };
  }

  if (action === 'dismantle' && itemId) {
    const res = await db.transaction(async (tx) => {
      const [item] = await tx
        .select()
        .from(equipmentItems)
        .where(and(eq(equipmentItems.id, itemId), eq(equipmentItems.characterId, existing.id)))
        .limit(1);
      if (!item) return { ok: false, msg: 'Item not found.' };
      if (item.equippedSlot) return { ok: false, msg: 'Unequip item before dismantling.' };

      const stones = item.rarity === 'Common' ? 1 : item.rarity === 'Uncommon' ? 2 : 3;
      await tx.delete(equipmentItems).where(eq(equipmentItems.id, item.id));
      await addMaterial(tx, existing.id, 'enhance_stone', 'Enhancement Stone', 'Material', 'Uncommon', stones, 'Infuses equipment with +1 enhancement power.');
      return { ok: true, msg: `Dismantled **${item.name}** into **${stones}x Enhancement Stone**.` };
    });

    return {
      ok: res.ok,
      command: 'craft',
      embed: { title: 'Dismantle Complete', description: res.msg, color: res.ok ? 0x16a34a : 0xdc2626 },
      buttons: [{ id: 'crf_back3', label: 'Back to Forge', style: 'primary', command: 'craft' }],
    };
  }

  if (recipeKey) {
    const recipe = CRAFT_RECIPES.find((r) => r.key === recipeKey);
    if (!recipe) {
      return { ok: false, command: 'craft', embed: { title: 'Unknown Recipe', description: 'Recipe not found.', color: 0xdc2626 } };
    }

    const res = await db.transaction(async (tx) => {
      const [c] = await tx.select().from(characters).where(eq(characters.id, existing.id)).limit(1);
      if (!c || c.level < recipe.minLevel) return { ok: false, msg: `Requires Level **${recipe.minLevel}**.` };
      if (c.gold < recipe.goldCost) return { ok: false, msg: `Need **${recipe.goldCost} Gold**.` };

      for (const reqMat of recipe.materials) {
        const okMat = await consumeMaterial(tx, existing.id, reqMat.itemKey, reqMat.quantity);
        if (!okMat) return { ok: false, msg: `Missing **${reqMat.quantity}x ${reqMat.name}**.` };
      }

      await tx.update(characters).set({ gold: c.gold - recipe.goldCost }).where(eq(characters.id, c.id));
      const forged = generateProceduralEquipment(Math.max(c.level, recipe.minLevel), recipe.rarity, recipe.category);
      await tx.insert(equipmentItems).values({
        characterId: c.id,
        ownerCharId: c.id,
        name: recipe.name,
        category: forged.category,
        rarity: forged.rarity,
        levelReq: recipe.minLevel,
        element: forged.element,
        stats: forged.stats,
        equippedSlot: null,
        valueGold: forged.valueGold,
      });
      await advanceQuests(tx, c.id, 'craft', 1);
      return { ok: true, msg: `Forged **[${forged.rarity}] ${recipe.name}**! Find it in your /inventory.` };
    });

    return {
      ok: res.ok,
      command: 'craft',
      embed: { title: 'Blacksmith Crafting', description: res.msg, color: res.ok ? 0x16a34a : 0xdc2626 },
      buttons: [{ id: 'crf_back4', label: 'Back to Forge', style: 'primary', command: 'craft' }],
    };
  }

  const bundle = await getCharacterBundle(existing.id);
  const firstEquip = bundle?.equip[0];

  return {
    ok: true,
    command: 'craft',
    embed: {
      title: 'Royal Blacksmith Forge',
      description: `Gold: **${existing.gold.toLocaleString()} G**\nForge mythic equipment, reinforce gear (+1 to +15), inscribe enchantments, or dismantle unused loot.`,
      color: 0xea580c,
      fields: CRAFT_RECIPES.map((r) => ({
        name: `${r.name} [${r.rarity}] (Lv.${r.minLevel}+ · ${r.goldCost} G)`,
        value: `Materials: ${r.materials.map((m) => `${m.quantity}x ${m.name}`).join(', ')}\n${r.description}`,
        inline: false,
      })),
    },
    selectMenu: {
      id: 'sel_craft_recipe',
      placeholder: 'Choose a Blacksmith recipe to forge...',
      command: 'craft',
      argKey: 'recipeKey',
      options: CRAFT_RECIPES.map((r) => ({
        label: `${r.name} (${r.goldCost} G)`,
        value: r.key,
        description: `${r.rarity} ${r.category}`,
      })),
    },
    buttons: firstEquip
      ? [
          { id: 'crf_enh', label: `Enhance #${firstEquip.id} (+${firstEquip.enhancementLevel})`, style: 'primary', command: 'craft', args: { action: 'enhance', itemId: firstEquip.id } },
          { id: 'crf_enc', label: `Enchant #${firstEquip.id}`, style: 'success', command: 'craft', args: { action: 'enchant', itemId: firstEquip.id } },
        ]
      : undefined,
  };
}

export async function handleMarket(
  identity: PlayerIdentity,
  args: Record<string, unknown>
): Promise<CommandResponse> {
  const existing = await findPlayerCharacter(identity);
  if (!existing) return noChar('market');

  const action = typeof args.action === 'string' ? args.action : '';
  const listingId = Number(args.listingId || 0);
  const itemId = Number(args.itemId || 0);
  const priceGold = Math.max(10, Number(args.priceGold || 0));
  const listingType = args.listingType === 'Auction' ? 'Auction' : 'Fixed';

  if (action === 'list' && itemId && priceGold) {
    const res = await db.transaction(async (tx) => {
      const [item] = await tx
        .select()
        .from(equipmentItems)
        .where(and(eq(equipmentItems.id, itemId), eq(equipmentItems.characterId, existing.id)))
        .limit(1);
      if (!item) return { ok: false, msg: 'Item not found in your bag.' };
      if (item.equippedSlot) return { ok: false, msg: 'Unequip item before listing on the Marketplace.' };
      if (item.isSoulbound) return { ok: false, msg: 'Soulbound items cannot be listed.' };

      // Move item into market escrow (characterId = null) to prevent duplication
      await tx.update(equipmentItems).set({ characterId: null }).where(eq(equipmentItems.id, item.id));
      await tx.insert(marketListings).values({
        sellerCharId: existing.id,
        equipmentItemId: item.id,
        quantity: 1,
        itemSnapshot: { name: item.name, category: item.category, rarity: item.rarity, levelReq: item.levelReq, enhancementLevel: item.enhancementLevel },
        listingType,
        priceGold,
        highestBidGold: listingType === 'Auction' ? priceGold : 0,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        status: 'Active',
      });
      return { ok: true, msg: `Listed **${item.name}** (${listingType}) for **${priceGold} Gold**!` };
    });

    return {
      ok: res.ok,
      command: 'market',
      embed: { title: res.ok ? 'Listed on Marketplace' : 'Listing Failed', description: res.msg, color: res.ok ? 0x16a34a : 0xdc2626 },
      buttons: [{ id: 'mkt_view', label: 'View Marketplace', style: 'primary', command: 'market' }],
    };
  }

  if (action === 'buy' && listingId) {
    const res = await db.transaction(async (tx) => {
      const [listing] = await tx
        .select()
        .from(marketListings)
        .where(and(eq(marketListings.id, listingId), eq(marketListings.status, 'Active')))
        .limit(1);
      if (!listing) return { ok: false, msg: 'Listing is no longer available.' };
      if (listing.sellerCharId === existing.id) return { ok: false, msg: 'You cannot buy your own listing.' };

      const [buyer] = await tx.select().from(characters).where(eq(characters.id, existing.id)).limit(1);
      if (!buyer || buyer.gold < listing.priceGold) return { ok: false, msg: `Need **${listing.priceGold} Gold**.` };

      const [seller] = await tx.select().from(characters).where(eq(characters.id, listing.sellerCharId)).limit(1);
      const fee = Math.round(listing.priceGold * 0.05);
      const payout = listing.priceGold - fee;

      await tx.update(characters).set({ gold: buyer.gold - listing.priceGold }).where(eq(characters.id, buyer.id));
      if (seller) {
        await tx.update(characters).set({ gold: seller.gold + payout }).where(eq(characters.id, seller.id));
      }
      if (listing.equipmentItemId) {
        await tx
          .update(equipmentItems)
          .set({ characterId: buyer.id, ownerCharId: buyer.id })
          .where(eq(equipmentItems.id, listing.equipmentItemId));
      }
      await tx.update(marketListings).set({ status: 'Sold' }).where(eq(marketListings.id, listing.id));
      return { ok: true, msg: `Purchased **${String(listing.itemSnapshot.name)}** for **${listing.priceGold} Gold**!` };
    });

    return {
      ok: res.ok,
      command: 'market',
      embed: { title: res.ok ? 'Trade Settled' : 'Purchase Failed', description: res.msg, color: res.ok ? 0x16a34a : 0xdc2626 },
      buttons: [{ id: 'mkt_view2', label: 'Back to Marketplace', style: 'primary', command: 'market' }],
    };
  }

  if (action === 'cancel' && listingId) {
    const res = await db.transaction(async (tx) => {
      const [listing] = await tx
        .select()
        .from(marketListings)
        .where(and(eq(marketListings.id, listingId), eq(marketListings.sellerCharId, existing.id), eq(marketListings.status, 'Active')))
        .limit(1);
      if (!listing) return { ok: false, msg: 'Active listing not found.' };

      if (listing.equipmentItemId) {
        await tx.update(equipmentItems).set({ characterId: existing.id }).where(eq(equipmentItems.id, listing.equipmentItemId));
      }
      await tx.update(marketListings).set({ status: 'Cancelled' }).where(eq(marketListings.id, listing.id));
      return { ok: true, msg: 'Listing cancelled and item returned to your inventory.' };
    });

    return {
      ok: res.ok,
      command: 'market',
      embed: { title: 'Marketplace', description: res.msg, color: res.ok ? 0x3b82f6 : 0xdc2626 },
    };
  }

  const activeListings = await db
    .select()
    .from(marketListings)
    .where(eq(marketListings.status, 'Active'))
    .orderBy(desc(marketListings.createdAt))
    .limit(12);

  return {
    ok: true,
    command: 'market',
    embed: {
      title: 'Aetheria Auction House & Marketplace',
      description: `Your Gold: **${existing.gold.toLocaleString()} G** · Escrow-secured player trading (5% market tax).`,
      color: 0xf59e0b,
      fields:
        activeListings.length > 0
          ? activeListings.map((l) => ({
              name: `#${l.id} ${String(l.itemSnapshot.name)} [${String(l.itemSnapshot.rarity)}]`,
              value: `${l.listingType} · **${l.priceGold} Gold** · Seller #${l.sellerCharId}`,
              inline: true,
            }))
          : [{ name: 'No Active Listings', value: 'List unused gear from your bag via `/market`!', inline: false }],
    },
    selectMenu:
      activeListings.some((l) => l.sellerCharId !== existing.id)
        ? {
            id: 'sel_market_buy',
            placeholder: 'Select a listing to buy...',
            command: 'market',
            argKey: 'listingId',
            options: activeListings
              .filter((l) => l.sellerCharId !== existing.id)
              .map((l) => ({
                label: `#${l.id} ${String(l.itemSnapshot.name)} (${l.priceGold} G)`,
                value: String(l.id),
                description: `${String(l.itemSnapshot.rarity)} ${String(l.itemSnapshot.category)}`,
              })),
          }
        : undefined,
    data: { listings: activeListings },
  };
}

export async function handleTrade(
  identity: PlayerIdentity,
  args: Record<string, unknown>
): Promise<CommandResponse> {
  const existing = await findPlayerCharacter(identity);
  if (!existing) return noChar('trade');

  const action = typeof args.action === 'string' ? args.action : '';
  const targetName = typeof args.targetName === 'string' ? args.targetName.trim() : '';
  const tradeId = Number(args.tradeId || 0);
  const goldOffer = Math.max(0, Number(args.gold || 0));

  if (action === 'create' && targetName) {
    const [target] = await db
      .select()
      .from(characters)
      .where(and(eq(characters.name, targetName), ne(characters.id, existing.id)))
      .limit(1);
    if (!target) {
      return { ok: false, command: 'trade', embed: { title: 'Player Not Found', description: `No adventurer named **${targetName}** found.`, color: 0xdc2626 } };
    }
    if (existing.gold < goldOffer) {
      return { ok: false, command: 'trade', embed: { title: 'Insufficient Gold', description: `You only have ${existing.gold} Gold.`, color: 0xdc2626 } };
    }

    const [created] = await db
      .insert(tradeOffers)
      .values({
        senderCharId: existing.id,
        receiverCharId: target.id,
        senderGold: goldOffer,
        receiverGold: 0,
        senderConfirmed: true,
        receiverConfirmed: false,
        status: 'Pending',
      })
      .returning();

    return {
      ok: true,
      command: 'trade',
      embed: {
        title: `Trade Offer #${created.id} Sent`,
        description: `Offered **${goldOffer} Gold** to **${target.name}**. Waiting for their confirmation.`,
        color: 0x3b82f6,
      },
    };
  }

  if (action === 'accept' && tradeId) {
    const res = await db.transaction(async (tx) => {
      const [offer] = await tx
        .select()
        .from(tradeOffers)
        .where(and(eq(tradeOffers.id, tradeId), eq(tradeOffers.status, 'Pending')))
        .limit(1);
      if (!offer) return { ok: false, msg: 'Pending trade offer not found.' };
      if (offer.receiverCharId !== existing.id) return { ok: false, msg: 'Only the recipient can accept this trade.' };

      const [sender] = await tx.select().from(characters).where(eq(characters.id, offer.senderCharId)).limit(1);
      const [receiver] = await tx.select().from(characters).where(eq(characters.id, offer.receiverCharId)).limit(1);
      if (!sender || !receiver) return { ok: false, msg: 'Trader missing.' };
      if (sender.gold < offer.senderGold) return { ok: false, msg: 'Sender no longer has sufficient gold.' };

      await tx.update(characters).set({ gold: sender.gold - offer.senderGold }).where(eq(characters.id, sender.id));
      await tx.update(characters).set({ gold: receiver.gold + offer.senderGold }).where(eq(characters.id, receiver.id));
      await tx
        .update(tradeOffers)
        .set({ receiverConfirmed: true, status: 'Completed' })
        .where(eq(tradeOffers.id, offer.id));

      return { ok: true, msg: `Trade #${offer.id} completed! Received **+${offer.senderGold} Gold** from **${sender.name}**.` };
    });

    return {
      ok: res.ok,
      command: 'trade',
      embed: { title: res.ok ? 'Trade Completed' : 'Trade Failed', description: res.msg, color: res.ok ? 0x16a34a : 0xdc2626 },
    };
  }

  const incoming = await db
    .select()
    .from(tradeOffers)
    .where(and(eq(tradeOffers.receiverCharId, existing.id), eq(tradeOffers.status, 'Pending')));

  return {
    ok: true,
    command: 'trade',
    embed: {
      title: 'Player-to-Player Trade Desk',
      description: 'Send direct Gold trade offers or accept incoming offers safely with atomic verification.',
      color: 0x3b82f6,
      fields:
        incoming.length > 0
          ? incoming.map((t) => ({
              name: `Incoming Trade #${t.id}`,
              value: `From Character #${t.senderCharId} · Offering **${t.senderGold} Gold**`,
              inline: false,
            }))
          : [{ name: 'No Pending Incoming Offers', value: 'Create an offer by entering a target player name and gold amount.', inline: false }],
    },
    buttons: incoming.slice(0, 3).map((t) => ({
      id: `trd_acc_${t.id}`,
      label: `Accept Trade #${t.id}`,
      style: 'success',
      command: 'trade',
      args: { action: 'accept', tradeId: t.id },
    })),
    data: { incoming },
  };
}
