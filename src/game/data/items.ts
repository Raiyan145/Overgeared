import { ElementType } from './classes.ts';
import { EquipmentStats } from '../../db/schema.ts';

export const RARITIES = [
  'Common',
  'Uncommon',
  'Rare',
  'Epic',
  'Legendary',
  'Mythic',
  'Ancient',
  'Divine',
] as const;

export type RarityTier = (typeof RARITIES)[number];

export const RARITY_MULTIPLIER: Record<RarityTier, number> = {
  Common: 1.0,
  Uncommon: 1.25,
  Rare: 1.6,
  Epic: 2.1,
  Legendary: 2.8,
  Mythic: 3.6,
  Ancient: 4.5,
  Divine: 5.8,
};

export const EQUIPMENT_CATEGORIES = [
  'Sword',
  'Greatsword',
  'Dagger',
  'Bow',
  'Staff',
  'Shield',
  'Helmet',
  'Armor',
  'Gloves',
  'Boots',
  'Accessory',
] as const;

export type EquipmentCategory = (typeof EQUIPMENT_CATEGORIES)[number];

export const CATEGORY_TO_SLOT: Record<EquipmentCategory, string> = {
  Sword: 'Weapon',
  Greatsword: 'Weapon',
  Dagger: 'Weapon',
  Bow: 'Weapon',
  Staff: 'Weapon',
  Shield: 'Offhand',
  Helmet: 'Helmet',
  Armor: 'Armor',
  Gloves: 'Gloves',
  Boots: 'Boots',
  Accessory: 'Accessory',
};

const PREFIXES_BY_RARITY: Record<RarityTier, string[]> = {
  Common: ['Iron', 'Worn', 'Apprentice', 'Leather'],
  Uncommon: ['Tempered', 'Silverleaf', 'Scout', 'Sturdy'],
  Rare: ['Runic', 'Vanguard', 'Moonlit', 'Sunforged'],
  Epic: ['Stormcaller', 'Crimson', 'Voidsteel', 'Valkyrie'],
  Legendary: ['Astral', 'Dragonbone', 'Exalted', 'Sovereign'],
  Mythic: ['Seraphic', 'Cataclysm', 'Chronos', 'Abyssal'],
  Ancient: ['Primordial', 'Genesis', 'Titanforged', 'Eternity'],
  Divine: ['Celestial', 'Starlight', 'Olympian', 'Infinite'],
};

const BASE_NAMES: Record<EquipmentCategory, string[]> = {
  Sword: ['Longsword', 'Saber', 'Rapier', 'Katana'],
  Greatsword: ['Claymore', 'Zweihander', 'Odachi', 'Titanblade'],
  Dagger: ['Stiletto', 'Kris', 'Shadowfang', 'Dirk'],
  Bow: ['Longbow', 'Recurve Bow', 'Galebow', 'Composite Bow'],
  Staff: ['Arcane Staff', 'Grimoire Rod', 'Scepter', 'Astral Cane'],
  Shield: ['Kite Shield', 'Tower Aegis', 'Buckler', 'Bastion Shield'],
  Helmet: ['Visor Helm', 'Crown', 'Circlet', 'Greathelm'],
  Armor: ['Breastplate', 'Scale Mail', 'Archon Robes', 'Shadowcoat'],
  Gloves: ['Gauntlets', 'Bracers', 'Silk Grips', 'Warfists'],
  Boots: ['Greaves', 'Striders', 'Sabatons', 'Windboots'],
  Accessory: ['Signet Ring', 'Aether Pendant', 'Crest Talisman', 'Dragon Signet'],
};

const ELEMENTS: ElementType[] = ['Physical', 'Fire', 'Ice', 'Lightning', 'Shadow', 'Holy'];

export function rollRarity(luckBonus = 0): RarityTier {
  const roll = Math.random() * 100 + luckBonus;
  if (roll > 107) return 'Divine';
  if (roll > 103) return 'Ancient';
  if (roll > 99) return 'Mythic';
  if (roll > 94) return 'Legendary';
  if (roll > 84) return 'Epic';
  if (roll > 65) return 'Rare';
  if (roll > 38) return 'Uncommon';
  return 'Common';
}

export function generateProceduralEquipment(
  level: number,
  forcedRarity?: RarityTier,
  forcedCategory?: EquipmentCategory
): {
  name: string;
  category: EquipmentCategory;
  rarity: RarityTier;
  levelReq: number;
  element: ElementType;
  stats: EquipmentStats;
  valueGold: number;
} {
  const category =
    forcedCategory || EQUIPMENT_CATEGORIES[Math.floor(Math.random() * EQUIPMENT_CATEGORIES.length)];
  const rarity = forcedRarity || rollRarity(Math.min(10, Math.floor(level / 5)));
  const mult = RARITY_MULTIPLIER[rarity] * (1 + (level - 1) * 0.14);
  const element =
    rarity === 'Common' ? 'Physical' : ELEMENTS[Math.floor(Math.random() * ELEMENTS.length)];

  const prefixes = PREFIXES_BY_RARITY[rarity];
  const bases = BASE_NAMES[category];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const base = bases[Math.floor(Math.random() * bases.length)];
  const elementTag = element !== 'Physical' && rarity !== 'Common' ? ` of ${element}` : '';
  const name = `${prefix} ${base}${elementTag}`;

  const stats: EquipmentStats = {
    attack: 0,
    magicAttack: 0,
    defense: 0,
    hpBonus: 0,
    mpBonus: 0,
    str: 0,
    int: 0,
    agi: 0,
    vit: 0,
    dex: 0,
    critRate: 0,
    critDamage: 0,
    attackSpeed: 0,
  };

  if (category === 'Sword') {
    stats.attack = Math.round(12 * mult);
    stats.str = Math.round(2 * mult);
    stats.critRate = Math.round(2 * RARITY_MULTIPLIER[rarity]);
  } else if (category === 'Greatsword') {
    stats.attack = Math.round(16 * mult);
    stats.str = Math.round(3 * mult);
    stats.critDamage = Math.round(8 * RARITY_MULTIPLIER[rarity]);
  } else if (category === 'Dagger') {
    stats.attack = Math.round(10 * mult);
    stats.agi = Math.round(3 * mult);
    stats.critRate = Math.round(4 * RARITY_MULTIPLIER[rarity]);
    stats.attackSpeed = Math.round(4 * RARITY_MULTIPLIER[rarity]);
  } else if (category === 'Bow') {
    stats.attack = Math.round(13 * mult);
    stats.dex = Math.round(3 * mult);
    stats.critRate = Math.round(3 * RARITY_MULTIPLIER[rarity]);
  } else if (category === 'Staff') {
    stats.magicAttack = Math.round(15 * mult);
    stats.int = Math.round(3 * mult);
    stats.mpBonus = Math.round(18 * mult);
  } else if (category === 'Shield') {
    stats.defense = Math.round(12 * mult);
    stats.hpBonus = Math.round(30 * mult);
    stats.vit = Math.round(2 * mult);
  } else if (category === 'Helmet') {
    stats.defense = Math.round(7 * mult);
    stats.hpBonus = Math.round(22 * mult);
    stats.mpBonus = Math.round(10 * mult);
  } else if (category === 'Armor') {
    stats.defense = Math.round(14 * mult);
    stats.hpBonus = Math.round(45 * mult);
    stats.vit = Math.round(2 * mult);
  } else if (category === 'Gloves') {
    stats.attack = Math.round(5 * mult);
    stats.defense = Math.round(5 * mult);
    stats.critRate = Math.round(2 * RARITY_MULTIPLIER[rarity]);
    stats.dex = Math.round(2 * mult);
  } else if (category === 'Boots') {
    stats.defense = Math.round(6 * mult);
    stats.agi = Math.round(2 * mult);
    stats.attackSpeed = Math.round(3 * RARITY_MULTIPLIER[rarity]);
  } else if (category === 'Accessory') {
    stats.str = Math.round(2 * mult);
    stats.int = Math.round(2 * mult);
    stats.critRate = Math.round(3 * RARITY_MULTIPLIER[rarity]);
    stats.critDamage = Math.round(6 * RARITY_MULTIPLIER[rarity]);
  }

  const valueGold = Math.round(35 * mult + level * 15);
  return {
    name,
    category,
    rarity,
    levelReq: Math.max(1, level - 1),
    element,
    stats,
    valueGold,
  };
}

export interface ShopItemDef {
  key: string;
  name: string;
  category: 'Consumable' | 'Material';
  rarity: RarityTier;
  priceGold: number;
  description: string;
}

export const SHOP_CATALOG: ShopItemDef[] = [
  { key: 'hp_potion', name: 'Crimson Health Vial', category: 'Consumable', rarity: 'Common', priceGold: 45, description: 'Restores 120 HP during combat or rest.' },
  { key: 'mp_potion', name: 'Azure Mana Elixir', category: 'Consumable', rarity: 'Common', priceGold: 50, description: 'Restores 85 MP during combat or rest.' },
  { key: 'grand_elixir', name: 'Sovereign Panacea', category: 'Consumable', rarity: 'Rare', priceGold: 190, description: 'Restores 350 HP and 200 MP instantly.' },
  { key: 'enhance_stone', name: 'Enhancement Stone', category: 'Material', rarity: 'Uncommon', priceGold: 120, description: 'Tempers equipped or bag gear (+1 enhancement).' },
  { key: 'arcane_scroll', name: 'Arcane Enchant Scroll', category: 'Material', rarity: 'Rare', priceGold: 280, description: 'Inscribes a permanent enchantment onto gear.' },
  { key: 'guild_horn', name: 'Guild Rally Banner', category: 'Material', rarity: 'Epic', priceGold: 500, description: 'Contributes +120 Guild XP and +40 Guild Reputation.' },
];

export interface CraftRecipeDef {
  key: string;
  name: string;
  category: EquipmentCategory;
  rarity: RarityTier;
  minLevel: number;
  goldCost: number;
  materials: Array<{ itemKey: string; name: string; quantity: number }>;
  description: string;
}

export const CRAFT_RECIPES: CraftRecipeDef[] = [
  {
    key: 'craft_silver_blade',
    name: 'Silverleaf Vanguard Blade',
    category: 'Sword',
    rarity: 'Rare',
    minLevel: 5,
    goldCost: 220,
    materials: [
      { itemKey: 'copper_ore', name: 'Copper Ore', quantity: 2 },
      { itemKey: 'iron_ore', name: 'Silverleaf Iron', quantity: 2 },
    ],
    description: 'Forges a Rare-tier Sword scaled to your level.',
  },
  {
    key: 'craft_astral_staff',
    name: 'Sunforged Astral Staff',
    category: 'Staff',
    rarity: 'Epic',
    minLevel: 10,
    goldCost: 480,
    materials: [
      { itemKey: 'sun_gold_ore', name: 'Sun-Gold Ore', quantity: 2 },
      { itemKey: 'ember_crystal', name: 'Ember Crystal', quantity: 1 },
    ],
    description: 'Channels solar magic into an Epic-tier Staff.',
  },
  {
    key: 'craft_dragon_plate',
    name: 'Crimson Dragonscale Armor',
    category: 'Armor',
    rarity: 'Legendary',
    minLevel: 20,
    goldCost: 1100,
    materials: [
      { itemKey: 'dragon_scale', name: 'Crimson Dragonscale', quantity: 2 },
      { itemKey: 'orichalcum_ore', name: 'Orichalcum Vein', quantity: 2 },
    ],
    description: 'Masterwork Legendary armor tempered in dragonfire.',
  },
  {
    key: 'craft_starlight_relic',
    name: 'Starlight Sovereign Greatsword',
    category: 'Greatsword',
    rarity: 'Divine',
    minLevel: 35,
    goldCost: 3500,
    materials: [
      { itemKey: 'aether_core', name: 'Astral Aether Core', quantity: 2 },
      { itemKey: 'divine_fragment', name: 'Divine Starlight Shard', quantity: 2 },
    ],
    description: 'Forges a Divine-tier Greatsword of celestial radiance.',
  },
];
