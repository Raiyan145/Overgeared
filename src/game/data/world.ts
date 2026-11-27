import { ElementType } from './classes.ts';

export interface MonsterDef {
  id: string;
  name: string;
  title: string;
  level: number;
  element: ElementType;
  isBoss: boolean;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  xpReward: number;
  goldReward: number;
  mechanics: string[];
}

export interface RegionDef {
  name: string;
  minLevel: number;
  element: ElementType;
  description: string;
  npcs: Array<{ name: string; role: string; dialogue: string }>;
  resources: Array<{ itemKey: string; name: string; rarity: string; description: string }>;
  monsters: MonsterDef[];
  boss: MonsterDef;
}

export const REGIONS: Record<string, RegionDef> = {
  'Starting Village': {
    name: 'Starting Village',
    minLevel: 1,
    element: 'Physical',
    description: 'Sunlit cobblestone haven surrounded by emerald meadows and wooden training yards.',
    npcs: [
      { name: 'Guildmaster Aldric', role: 'Quest Commander', dialogue: 'Every legend begins with a single blade raised in courage.' },
      { name: 'Master Forger Doran', role: 'Village Blacksmith', dialogue: 'Bring me iron ore from the meadows and I will temper your steel.' },
    ],
    resources: [
      { itemKey: 'copper_ore', name: 'Copper Ore', rarity: 'Common', description: 'Warm metallic ore used for starter forging.' },
      { itemKey: 'healing_herb', name: 'Sunleaf Herb', rarity: 'Common', description: 'Aromatic herb brewed into restorative draughts.' },
    ],
    monsters: [
      { id: 'meadow_slime', name: 'Azure Slime', title: 'Field Pest', level: 1, element: 'Ice', isBoss: false, hp: 65, atk: 12, def: 4, spd: 85, xpReward: 28, goldReward: 22, mechanics: ['Bounce Splash'] },
      { id: 'horned_wolf', name: 'Timber Wolf', title: 'Pack Stalker', level: 2, element: 'Physical', isBoss: false, hp: 90, atk: 16, def: 6, spd: 105, xpReward: 42, goldReward: 34, mechanics: ['Pack Howl'] },
      { id: 'bandit_scout', name: 'Roadside Brigand', title: 'Outlaw', level: 4, element: 'Physical', isBoss: false, hp: 120, atk: 20, def: 9, spd: 100, xpReward: 60, goldReward: 50, mechanics: ['Dirty Strike'] },
    ],
    boss: { id: 'alpha_direwolf', name: 'Fenrir Alpha', title: 'Meadow Tyrant', level: 6, element: 'Physical', isBoss: true, hp: 310, atk: 30, def: 12, spd: 112, xpReward: 185, goldReward: 175, mechanics: ['Enrage', 'Savage Fang'] },
  },
  'Ancient Forest': {
    name: 'Ancient Forest',
    minLevel: 5,
    element: 'Ice',
    description: 'Cathedral-tall silverwood canopy shrouded in bioluminescent mist and primal spirits.',
    npcs: [
      { name: 'Sylvara the Ranger', role: 'Forest Warden', dialogue: 'Watch the branches above—elven treants sense hostile steel.' },
    ],
    resources: [
      { itemKey: 'iron_ore', name: 'Silverleaf Iron', rarity: 'Uncommon', description: 'Dense forest ore prized for nimble blades.' },
      { itemKey: 'spirit_dew', name: 'Spirit Dew', rarity: 'Uncommon', description: 'Luminous elixir ingredient gathered from moonlit moss.' },
    ],
    monsters: [
      { id: 'moss_treant', name: 'Elder Sapling', title: 'Root Guardian', level: 6, element: 'Physical', isBoss: false, hp: 165, atk: 24, def: 16, spd: 82, xpReward: 88, goldReward: 70, mechanics: ['Bark Armor'] },
      { id: 'venom_arachnid', name: 'Mist Weaver', title: 'Venom Fiend', level: 8, element: 'Shadow', isBoss: false, hp: 185, atk: 30, def: 12, spd: 118, xpReward: 112, goldReward: 92, mechanics: ['Venom Web'] },
      { id: 'forest_sprite', name: 'Wild Dryad', title: 'Mist Caller', level: 9, element: 'Ice', isBoss: false, hp: 205, atk: 33, def: 14, spd: 112, xpReward: 128, goldReward: 105, mechanics: ['Frost Thorns'] },
    ],
    boss: { id: 'sylvan_colossus', name: 'Yggdrasil Sentinel', title: 'Ancient Treant Lord', level: 12, element: 'Ice', isBoss: true, hp: 580, atk: 44, def: 22, spd: 96, xpReward: 380, goldReward: 340, mechanics: ['Bark Regen', 'Rootquake'] },
  },
  'Desert Kingdom': {
    name: 'Desert Kingdom',
    minLevel: 11,
    element: 'Fire',
    description: 'Golden sandstone citadels and sunken sun-temples ruled by mirage sorcerers.',
    npcs: [
      { name: 'Vizier Zahir', role: 'Caravan Broker', dialogue: 'Sunstone shards fetch high prices in the Royal Capital.' },
    ],
    resources: [
      { itemKey: 'sun_gold_ore', name: 'Sun-Gold Ore', rarity: 'Rare', description: 'Radiant desert metal infused with solar heat.' },
      { itemKey: 'ember_crystal', name: 'Ember Crystal', rarity: 'Rare', description: 'Warm crystalline core for fire enchanting.' },
    ],
    monsters: [
      { id: 'dune_scorpion', name: 'Obsidian Scorpion', title: 'Sand Ambush', level: 12, element: 'Fire', isBoss: false, hp: 270, atk: 42, def: 20, spd: 114, xpReward: 175, goldReward: 145, mechanics: ['Scorch Sting'] },
      { id: 'sand_golem', name: 'Sandstone Construct', title: 'Tomb Sentinel', level: 14, element: 'Physical', isBoss: false, hp: 330, atk: 46, def: 28, spd: 88, xpReward: 210, goldReward: 170, mechanics: ['Stone Shell'] },
      { id: 'mirage_djinn', name: 'Solar Djinn', title: 'Flame Spirit', level: 15, element: 'Fire', isBoss: false, hp: 310, atk: 52, def: 18, spd: 125, xpReward: 235, goldReward: 195, mechanics: ['Heatwave'] },
    ],
    boss: { id: 'pharaoh_khepri', name: 'Sun-King Khepri', title: 'Eternal Mirage Sovereign', level: 18, element: 'Fire', isBoss: true, hp: 960, atk: 64, def: 28, spd: 115, xpReward: 650, goldReward: 580, mechanics: ['Solar Flare', 'Sandstorm Shield'] },
  },
  'Frozen Mountains': {
    name: 'Frozen Mountains',
    minLevel: 17,
    element: 'Ice',
    description: 'Jagged glacial peaks where frost giants guard crystal veins beneath perpetual aurora.',
    npcs: [
      { name: 'Valkyrie Freya', role: 'Peak Vanguard', dialogue: 'Only warriors clad in fire-enchanted steel survive the summit.' },
    ],
    resources: [
      { itemKey: 'mythril_ore', name: 'Frost Mythril', rarity: 'Rare', description: 'Lightweight cold-forged alloy.' },
      { itemKey: 'glacial_core', name: 'Glacial Core', rarity: 'Epic', description: 'Condensed frost essence pulsing with ice mana.' },
    ],
    monsters: [
      { id: 'ice_wraith', name: 'Blizzard Wraith', title: 'Frost Specter', level: 18, element: 'Ice', isBoss: false, hp: 410, atk: 60, def: 24, spd: 126, xpReward: 295, goldReward: 245, mechanics: ['Chilling Touch'] },
      { id: 'frost_yeti', name: 'Glacier Yeti', title: 'Peak Crusher', level: 20, element: 'Physical', isBoss: false, hp: 490, atk: 66, def: 32, spd: 96, xpReward: 340, goldReward: 280, mechanics: ['Avalanche Slam'] },
      { id: 'valkyrie_echo', name: 'Fallen Valkyrie', title: 'Aurora Blade', level: 21, element: 'Lightning', isBoss: false, hp: 460, atk: 72, def: 28, spd: 132, xpReward: 375, goldReward: 310, mechanics: ['Storm Lance'] },
    ],
    boss: { id: 'skadi_empress', name: 'Empress Skadi', title: 'Absolute Zero Monarch', level: 24, element: 'Ice', isBoss: true, hp: 1450, atk: 88, def: 36, spd: 122, xpReward: 1050, goldReward: 920, mechanics: ['Permafrost', 'Glacial Shatter'] },
  },
  'Dragon Valley': {
    name: 'Dragon Valley',
    minLevel: 23,
    element: 'Fire',
    description: 'Volcanic obsidian canyons echoing with the roar of ancient crystalline wyrms.',
    npcs: [
      { name: 'Dragoon Kain', role: 'Wyrmslayer Captain', dialogue: 'Aim for the chest crystal when Ignis-Vael charges its breath!' },
    ],
    resources: [
      { itemKey: 'dragon_scale', name: 'Crimson Dragonscale', rarity: 'Epic', description: 'Fireproof scales shed by apex wyverns.' },
      { itemKey: 'orichalcum_ore', name: 'Orichalcum Vein', rarity: 'Epic', description: 'Volcanic mythic metal of immense density.' },
    ],
    monsters: [
      { id: 'ash_wyvern', name: 'Ash Wyvern', title: 'Canyon Flyer', level: 24, element: 'Fire', isBoss: false, hp: 620, atk: 84, def: 34, spd: 128, xpReward: 460, goldReward: 380, mechanics: ['Wing Gale'] },
      { id: 'obsidian_drake', name: 'Obsidian Drake', title: 'Magma Stalker', level: 26, element: 'Fire', isBoss: false, hp: 710, atk: 90, def: 42, spd: 110, xpReward: 520, goldReward: 430, mechanics: ['Molten Scales'] },
      { id: 'wyrm_cultist', name: 'Dragonblood Zealot', title: 'Flame Acolyte', level: 27, element: 'Shadow', isBoss: false, hp: 650, atk: 96, def: 32, spd: 130, xpReward: 560, goldReward: 460, mechanics: ['Blood Rite'] },
    ],
    boss: { id: 'ignis_vael', name: 'Ignis-Vael', title: 'Crimson Crystal Dragon', level: 30, element: 'Fire', isBoss: true, hp: 2350, atk: 118, def: 46, spd: 125, xpReward: 1800, goldReward: 1550, mechanics: ['Dragonheart Breath', 'Crystal Carapace'] },
  },
  'Demon Territory': {
    name: 'Demon Territory',
    minLevel: 29,
    element: 'Shadow',
    description: 'Shattered crimson wastelands lit by rift fissures and legions of abyssal knights.',
    npcs: [
      { name: 'Exorcist Seraphina', role: 'Rift Purifier', dialogue: 'Holy enchantments pierce abyssal armor with devastating efficiency.' },
    ],
    resources: [
      { itemKey: 'abyssal_shard', name: 'Abyssal Shard', rarity: 'Legendary', description: 'Dark condensed rift energy.' },
      { itemKey: 'demon_steel', name: 'Hellforged Ingot', rarity: 'Epic', description: 'Sinister alloy coveted for mythic weapons.' },
    ],
    monsters: [
      { id: 'hellhound', name: 'Rift Cerberus', title: 'Abyssal Hound', level: 30, element: 'Shadow', isBoss: false, hp: 820, atk: 108, def: 38, spd: 138, xpReward: 680, goldReward: 560, mechanics: ['Shadow Bite'] },
      { id: 'dread_knight', name: 'Abyssal Paladin', title: 'Fallen Vanguard', level: 32, element: 'Shadow', isBoss: false, hp: 940, atk: 116, def: 50, spd: 115, xpReward: 760, goldReward: 630, mechanics: ['Dark Aegis'] },
      { id: 'succubus_mage', name: 'Crimson Arcanist', title: 'Hex Weaver', level: 33, element: 'Fire', isBoss: false, hp: 860, atk: 124, def: 36, spd: 136, xpReward: 820, goldReward: 680, mechanics: ['Soul Drain'] },
    ],
    boss: { id: 'malakor_lord', name: 'Overlord Malakor', title: 'Rift Sovereign', level: 36, element: 'Shadow', isBoss: true, hp: 3400, atk: 148, def: 54, spd: 132, xpReward: 2700, goldReward: 2400, mechanics: ['Abyssal Nova', 'Curse of Ruin'] },
  },
  'Ancient Ruins': {
    name: 'Ancient Ruins',
    minLevel: 35,
    element: 'Lightning',
    description: 'Floating clockwork sanctuaries built by a vanished astral civilization.',
    npcs: [
      { name: 'Chronos Automaton', role: 'Vault Keeper', dialogue: 'Hidden spatial blades await those who conquer the Void Sentinel.' },
    ],
    resources: [
      { itemKey: 'aether_core', name: 'Astral Aether Core', rarity: 'Legendary', description: 'Pure celestial power source from fallen spires.' },
    ],
    monsters: [
      { id: 'arcane_sentinel', name: 'Clockwork Golem', title: 'Astral Automaton', level: 36, element: 'Lightning', isBoss: false, hp: 1120, atk: 135, def: 58, spd: 118, xpReward: 980, goldReward: 810, mechanics: ['Overclock'] },
      { id: 'void_stalker', name: 'Void Reaver', title: 'Rift Hunter', level: 38, element: 'Shadow', isBoss: false, hp: 1080, atk: 146, def: 46, spd: 145, xpReward: 1080, goldReward: 890, mechanics: ['Phase Blink'] },
    ],
    boss: { id: 'void_sentinel', name: 'Omega Void Sentinel', title: 'Guardian of Eternity', level: 42, element: 'Lightning', isBoss: true, hp: 4600, atk: 178, def: 64, spd: 140, xpReward: 3800, goldReward: 3300, mechanics: ['Temporal Fracture', 'Arcane Overload'] },
  },
  'Royal Capital': {
    name: 'Royal Capital',
    minLevel: 1,
    element: 'Holy',
    description: 'Grand floating citadel of Aetheria—home to the Auction House, Grand Arena, and Guild Halls.',
    npcs: [
      { name: 'Grand Auctioneer Elara', role: 'Trade Chancellor', dialogue: 'Gold flows through every street of the floating citadel.' },
      { name: 'Arena Marshal Vance', role: 'PvP Overseer', dialogue: 'Step into the ranked colosseum to test your build against champions.' },
    ],
    resources: [
      { itemKey: 'royal_seal', name: 'Royal Wax Seal', rarity: 'Rare', description: 'Earned from capital errands and guild commissions.' },
    ],
    monsters: [
      { id: 'arena_challenger', name: 'Academy Duelist', title: 'Sparring Knight', level: 10, element: 'Physical', isBoss: false, hp: 240, atk: 36, def: 18, spd: 112, xpReward: 140, goldReward: 120, mechanics: ['Parry'] },
    ],
    boss: { id: 'grand_champion', name: 'Champion Leonhart', title: 'Citadel Blade', level: 25, element: 'Holy', isBoss: true, hp: 1750, atk: 96, def: 42, spd: 128, xpReward: 1300, goldReward: 1100, mechanics: ['Royal Counter', 'Holy Nova'] },
  },
  'Legendary Dungeon': {
    name: 'Legendary Dungeon',
    minLevel: 40,
    element: 'Holy',
    description: 'The Abyssal Celestial Sanctum where Divine relics are forged through lethal trials.',
    npcs: [
      { name: 'Oracle Celestia', role: 'Sanctum Keeper', dialogue: 'Only mythic raiders survive the judgment of the Starlight Sovereign.' },
    ],
    resources: [
      { itemKey: 'divine_fragment', name: 'Divine Starlight Shard', rarity: 'Divine', description: 'Fragment of fallen star-metal capable of crafting Divine artifacts.' },
    ],
    monsters: [
      { id: 'seraph_knight', name: 'Fallen Seraph', title: 'Sanctum Warden', level: 44, element: 'Holy', isBoss: false, hp: 1550, atk: 170, def: 68, spd: 142, xpReward: 1450, goldReward: 1250, mechanics: ['Radiant Shield'] },
      { id: 'chaos_chimera', name: 'Astral Chimera', title: 'Apex Abomination', level: 46, element: 'Fire', isBoss: false, hp: 1720, atk: 185, def: 62, spd: 148, xpReward: 1650, goldReward: 1420, mechanics: ['Tri-Element Breath'] },
    ],
    boss: { id: 'starlight_sovereign', name: 'Aurelion, Starlight Sovereign', title: 'Celestial Raid God', level: 50, element: 'Holy', isBoss: true, hp: 6800, atk: 225, def: 78, spd: 150, xpReward: 6200, goldReward: 5500, mechanics: ['Astral Judgment', 'Celestial Rebirth'] },
  },
};

export interface DungeonDef {
  key: string;
  name: string;
  type: 'Solo' | 'Party' | 'Guild' | 'Endless Tower' | 'World Boss' | 'Hidden' | 'Legendary Raid';
  minLevel: number;
  waves: number;
  region: string;
  description: string;
}

export const DUNGEONS: DungeonDef[] = [
  { key: 'goblin_crypt', name: 'Whispering Crypt', type: 'Solo', minLevel: 3, waves: 3, region: 'Starting Village', description: 'Solo trial beneath the old chapel ending in an alpha beast.' },
  { key: 'emerald_grove', name: 'Emerald Canopy Trial', type: 'Party', minLevel: 8, waves: 4, region: 'Ancient Forest', description: 'Cooperative dungeon rich in Silverleaf Iron and epic drops.' },
  { key: 'sun_tomb', name: 'Sunken Pyramid of Khepri', type: 'Guild', minLevel: 15, waves: 4, region: 'Desert Kingdom', description: 'Guild expedition granting guild XP, treasury gold, and sun-forged gear.' },
  { key: 'endless_tower', name: 'Tower of Eternity', type: 'Endless Tower', minLevel: 5, waves: 1, region: 'Royal Capital', description: 'Infinite ascending floors scaling infinitely with milestone hidden unlocks.' },
  { key: 'world_boss_dragon', name: 'World Boss: Ignis-Vael Awakening', type: 'World Boss', minLevel: 20, waves: 1, region: 'Dragon Valley', description: 'Cataclysmic dragon raid dropping Dragonheart scales and Mythic weapons.' },
  { key: 'chronos_vault', name: 'Hidden Rift: Chronos Vault', type: 'Hidden', minLevel: 28, waves: 3, region: 'Ancient Ruins', description: 'Secret spatial dungeon unlocking Voidblade relics and Astral Cores.' },
  { key: 'celestial_sanctum', name: 'Legendary Raid: Starlight Sanctum', type: 'Legendary Raid', minLevel: 38, waves: 5, region: 'Legendary Dungeon', description: 'Endgame 5-wave raid culminating in Aurelion, Starlight Sovereign.' },
];

export const ELEMENT_ADVANTAGE: Record<ElementType, ElementType | null> = {
  Fire: 'Ice',
  Ice: 'Lightning',
  Lightning: 'Fire',
  Holy: 'Shadow',
  Shadow: 'Holy',
  Physical: null,
};
