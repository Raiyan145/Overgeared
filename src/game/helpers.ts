import { and, eq, gt, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  characters,
  cooldowns,
  equipmentItems,
  inventoryMaterials,
  parties,
  questProgress,
} from '../db/schema.ts';
import { GAME_CLASSES, PORTRAITS } from './data/classes.ts';
import { CATEGORY_TO_SLOT, EquipmentCategory, generateProceduralEquipment } from './data/items.ts';
import { QUESTS } from './data/quests.ts';
import { computeDerivedStats, xpForNextLevel } from './stats.ts';

export type PlayerIdentity = {
  dbUserId?: number;
  discordId?: string;
};

export async function findPlayerCharacter(identity: PlayerIdentity) {
  if (identity.discordId) {
    const rows = await db
      .select()
      .from(characters)
      .where(eq(characters.discordId, identity.discordId))
      .limit(1);
    if (rows[0]) return rows[0];
  }
  if (identity.dbUserId) {
    const rows = await db
      .select()
      .from(characters)
      .where(eq(characters.userId, identity.dbUserId))
      .limit(1);
    if (rows[0]) return rows[0];
  }
  return null;
}

export async function getCharacterBundle(charId: number) {
  const [char] = await db.select().from(characters).where(eq(characters.id, charId)).limit(1);
  if (!char) return null;

  const equip = await db
    .select()
    .from(equipmentItems)
    .where(eq(equipmentItems.characterId, charId));

  const materials = await db
    .select()
    .from(inventoryMaterials)
    .where(eq(inventoryMaterials.characterId, charId));

  let partySize = 1;
  if (char.partyId) {
    const [party] = await db.select().from(parties).where(eq(parties.id, char.partyId)).limit(1);
    if (party) partySize = Math.max(1, party.memberIds.length);
  }

  const equipped = equip.filter((e) => Boolean(e.equippedSlot));
  const derived = computeDerivedStats(char, equipped, partySize);

  return { char, equip, equipped, materials, derived, partySize };
}

export async function addMaterial(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0] | typeof db,
  characterId: number,
  itemKey: string,
  name: string,
  category: string,
  rarity: string,
  quantity: number,
  description: string
) {
  const existing = await tx
    .select()
    .from(inventoryMaterials)
    .where(and(eq(inventoryMaterials.characterId, characterId), eq(inventoryMaterials.itemKey, itemKey)))
    .limit(1);

  if (existing[0]) {
    await tx
      .update(inventoryMaterials)
      .set({ quantity: sql`${inventoryMaterials.quantity} + ${quantity}` })
      .where(eq(inventoryMaterials.id, existing[0].id));
  } else {
    await tx.insert(inventoryMaterials).values({
      characterId,
      itemKey,
      name,
      category,
      rarity,
      quantity,
      description,
    });
  }
}

export async function consumeMaterial(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0] | typeof db,
  characterId: number,
  itemKey: string,
  quantity: number
): Promise<boolean> {
  const existing = await tx
    .select()
    .from(inventoryMaterials)
    .where(and(eq(inventoryMaterials.characterId, characterId), eq(inventoryMaterials.itemKey, itemKey)))
    .limit(1);

  if (!existing[0] || existing[0].quantity < quantity) return false;

  if (existing[0].quantity === quantity) {
    await tx.delete(inventoryMaterials).where(eq(inventoryMaterials.id, existing[0].id));
  } else {
    await tx
      .update(inventoryMaterials)
      .set({ quantity: existing[0].quantity - quantity })
      .where(eq(inventoryMaterials.id, existing[0].id));
  }
  return true;
}

export async function awardXpAndCheckLevel(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0] | typeof db,
  charId: number,
  xpGain: number,
  goldGain: number,
  repGain = 0
) {
  const [char] = await tx.select().from(characters).where(eq(characters.id, charId)).limit(1);
  if (!char) return { leveledUp: false, newLevel: 1, unlockedEvolution: false };

  let level = char.level;
  let xp = char.xp + xpGain;
  let statPoints = char.statPoints;
  let skillPoints = char.skillPoints;
  let maxHp = char.maxHp;
  let maxMp = char.maxMp;
  let str = char.strength;
  let intl = char.intelligence;
  let agi = char.agility;
  let vit = char.vitality;
  let dex = char.dexterity;
  let def = char.defense;
  let leveledUp = false;

  while (xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level);
    level += 1;
    leveledUp = true;
    statPoints += 5;
    if (level % 2 === 0) skillPoints += 1;
    maxHp += 18;
    maxMp += 8;
    str += 1;
    intl += 1;
    agi += 1;
    vit += 1;
    dex += 1;
    def += 2;
  }

  const classDef = GAME_CLASSES[char.className] || GAME_CLASSES.Swordsman;
  let advancedClass = char.advancedClass;
  let unlockedEvolution = false;
  if (!advancedClass && level >= classDef.evolutionReqLevel) {
    advancedClass = classDef.evolutionName;
    unlockedEvolution = true;
  }

  await tx
    .update(characters)
    .set({
      level,
      xp,
      statPoints,
      skillPoints,
      gold: char.gold + goldGain,
      reputation: char.reputation + repGain,
      maxHp,
      maxMp,
      hp: leveledUp ? maxHp : char.hp,
      mp: leveledUp ? maxMp : char.mp,
      strength: str,
      intelligence: intl,
      agility: agi,
      vitality: vit,
      dexterity: dex,
      defense: def,
      advancedClass,
      updatedAt: new Date(),
    })
    .where(eq(characters.id, charId));

  return { leveledUp, newLevel: level, unlockedEvolution, advancedClass };
}

export async function advanceQuests(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0] | typeof db,
  characterId: number,
  objectiveType: 'kills' | 'bosses' | 'explore' | 'craft' | 'pvp' | 'tower' | 'level',
  amount = 1,
  absoluteValue?: number
) {
  const activeRows = await tx
    .select()
    .from(questProgress)
    .where(and(eq(questProgress.characterId, characterId), eq(questProgress.status, 'Active')));

  const newlyCompleted: string[] = [];

  for (const row of activeRows) {
    const def = QUESTS.find((q) => q.key === row.questKey);
    if (!def || def.objectiveType !== objectiveType) continue;

    const nextProgress =
      absoluteValue !== undefined
        ? Math.min(row.target, Math.max(row.progress, absoluteValue))
        : Math.min(row.target, row.progress + amount);

    const status = nextProgress >= row.target ? 'Completed' : 'Active';
    if (status === 'Completed' && row.status === 'Active') {
      newlyCompleted.push(def.title);
    }

    await tx
      .update(questProgress)
      .set({ progress: nextProgress, status, updatedAt: new Date() })
      .where(eq(questProgress.id, row.id));
  }

  return newlyCompleted;
}

export async function grantStarterKit(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0] | typeof db,
  characterId: number,
  className: string
) {
  const classDef = GAME_CLASSES[className] || GAME_CLASSES.Swordsman;
  const preferredWeapon = (classDef.preferredWeapons[0] || 'Sword') as EquipmentCategory;
  const weapon = generateProceduralEquipment(1, 'Uncommon', preferredWeapon);
  const armor = generateProceduralEquipment(1, 'Common', 'Armor');

  await tx.insert(equipmentItems).values([
    {
      characterId,
      ownerCharId: characterId,
      name: weapon.name,
      category: weapon.category,
      rarity: weapon.rarity,
      levelReq: 1,
      enhancementLevel: 0,
      element: weapon.element,
      stats: weapon.stats,
      equippedSlot: CATEGORY_TO_SLOT[weapon.category],
      valueGold: weapon.valueGold,
    },
    {
      characterId,
      ownerCharId: characterId,
      name: armor.name,
      category: armor.category,
      rarity: armor.rarity,
      levelReq: 1,
      enhancementLevel: 0,
      element: armor.element,
      stats: armor.stats,
      equippedSlot: CATEGORY_TO_SLOT[armor.category],
      valueGold: armor.valueGold,
    },
  ]);

  await addMaterial(
    tx,
    characterId,
    'hp_potion',
    'Crimson Health Vial',
    'Consumable',
    'Common',
    3,
    'Restores 120 HP during combat or rest.'
  );
  await addMaterial(
    tx,
    characterId,
    'mp_potion',
    'Azure Mana Elixir',
    'Consumable',
    'Common',
    2,
    'Restores 85 MP during combat or rest.'
  );
  await addMaterial(
    tx,
    characterId,
    'enhance_stone',
    'Enhancement Stone',
    'Material',
    'Uncommon',
    2,
    'Infuses equipment with +1 enhancement power.'
  );

  // Initialize starter quests
  const initialQuests = QUESTS.filter((q) =>
    ['Main', 'Daily', 'Weekly', 'Side', 'Achievement'].includes(q.category)
  ).slice(0, 6);

  for (const q of initialQuests) {
    await tx.insert(questProgress).values({
      characterId,
      questKey: q.key,
      category: q.category,
      status: 'Active',
      progress: q.objectiveType === 'level' ? 1 : 0,
      target: q.target,
    });
  }
}

export async function checkAndSetCooldown(
  characterId: number,
  actionKey: string,
  seconds: number
): Promise<number> {
  const now = new Date();
  const active = await db
    .select()
    .from(cooldowns)
    .where(
      and(
        eq(cooldowns.characterId, characterId),
        eq(cooldowns.actionKey, actionKey),
        gt(cooldowns.expiresAt, now)
      )
    )
    .limit(1);

  if (active[0]) {
    return Math.ceil((active[0].expiresAt.getTime() - now.getTime()) / 1000);
  }

  const expiresAt = new Date(now.getTime() + seconds * 1000);
  await db.insert(cooldowns).values({ characterId, actionKey, expiresAt });
  return 0;
}

export function getPortraitUrl(portraitKey: string): string {
  return (PORTRAITS[portraitKey] || PORTRAITS.swordsman).src;
}
