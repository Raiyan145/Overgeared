export type ElementType = 'Physical' | 'Fire' | 'Ice' | 'Lightning' | 'Shadow' | 'Holy';

export interface ClassSkill {
  id: string;
  name: string;
  element: ElementType;
  mpCost: number;
  cooldown: number;
  multiplier: number;
  scalingStat: 'strength' | 'intelligence' | 'agility' | 'dexterity' | 'vitality';
  effectType?: 'Burn' | 'Poison' | 'Bleed' | 'Stun' | 'Freeze' | 'Shield' | 'Heal' | 'AtkBuff' | 'DefBuff' | 'DefBreak' | 'Lifesteal';
  effectPower?: number;
  effectTurns?: number;
  unlockLevel: number;
  description: string;
}

export interface ClassPassive {
  name: string;
  description: string;
  bonus: Partial<{
    critRate: number;
    critDamage: number;
    defensePct: number;
    attackPct: number;
    magicPct: number;
    dodgePct: number;
    hpPct: number;
    mpRegen: number;
  }>;
}

export interface GameClassDef {
  name: string;
  archetype: 'Vanguard' | 'Skirmisher' | 'Arcane' | 'Support' | 'Artisan' | 'Hidden';
  isHidden: boolean;
  unlockHint?: string;
  evolutionName: string;
  evolutionReqLevel: number;
  preferredWeapons: string[];
  portraitKey: string;
  description: string;
  baseStats: {
    hp: number;
    mp: number;
    strength: number;
    intelligence: number;
    agility: number;
    vitality: number;
    dexterity: number;
    defense: number;
    attackSpeed: number;
    critRate: number;
    critDamage: number;
  };
  passives: ClassPassive[];
  skills: ClassSkill[];
}

export interface RaceDef {
  name: string;
  description: string;
  statBonuses: {
    strength: number;
    intelligence: number;
    agility: number;
    vitality: number;
    dexterity: number;
  };
}

export const RACES: Record<string, RaceDef> = {
  Human: {
    name: 'Human',
    description: 'Adaptable adventurers gifted with balanced discipline and rapid mastery.',
    statBonuses: { strength: 2, intelligence: 2, agility: 2, vitality: 2, dexterity: 2 },
  },
  Elf: {
    name: 'Elf',
    description: 'Ancient forest-dwellers attuned to arcane currents and unerring precision.',
    statBonuses: { strength: 0, intelligence: 4, agility: 3, vitality: 0, dexterity: 3 },
  },
  Dragonkin: {
    name: 'Dragonkin',
    description: 'Descendants of crystal wyrms boasting draconic vigor and overwhelming force.',
    statBonuses: { strength: 4, intelligence: 1, agility: 0, vitality: 4, dexterity: 1 },
  },
  Demonborn: {
    name: 'Demonborn',
    description: 'Wielders of abyssal bloodlines who channel shadowflame into lethal strikes.',
    statBonuses: { strength: 3, intelligence: 4, agility: 2, vitality: 0, dexterity: 1 },
  },
  Spiritfox: {
    name: 'Spiritfox',
    description: 'Illusory mist-walkers blessed with blinding reflexes and critical finesse.',
    statBonuses: { strength: 0, intelligence: 2, agility: 5, vitality: 0, dexterity: 3 },
  },
  Celestial: {
    name: 'Celestial',
    description: 'Astral emissaries radiating restorative light and formidable spirit resilience.',
    statBonuses: { strength: 1, intelligence: 4, agility: 1, vitality: 3, dexterity: 1 },
  },
};

export const PORTRAITS: Record<string, { label: string; src: string }> = {
  swordsman: {
    label: 'Azure Vanguard',
    src: '/src/assets/images/portrait_swordsman_1795757195136.jpg',
  },
  mage: {
    label: 'Astral Arcanist',
    src: '/src/assets/images/portrait_mage_1795757194713.jpg',
  },
  assassin: {
    label: 'Midnight Shadow',
    src: '/src/assets/images/portrait_assassin_1795757195712.jpg',
  },
};

export const BACKGROUNDS = [
  'Royal Academy Squire',
  'Orphan of the Ashlands',
  'Wandering Guild Mercenary',
  'Disgraced Noble Heir',
  'Ancient Ruins Scholar',
  'Frontier Monster Hunter',
];

export const GAME_CLASSES: Record<string, GameClassDef> = {
  Swordsman: {
    name: 'Swordsman',
    archetype: 'Vanguard',
    isHidden: false,
    evolutionName: 'Blade Saint',
    evolutionReqLevel: 20,
    preferredWeapons: ['Sword', 'Greatsword'],
    portraitKey: 'swordsman',
    description: 'Versatile blade master combining fluid combo slashes with disciplined parries.',
    baseStats: { hp: 140, mp: 65, strength: 15, intelligence: 8, agility: 12, vitality: 13, dexterity: 12, defense: 14, attackSpeed: 108, critRate: 10, critDamage: 155 },
    passives: [
      { name: 'Sword Resonance', description: '+12% physical attack power and +5% crit rate.', bonus: { attackPct: 12, critRate: 5 } },
      { name: 'Duelist Footwork', description: '+6% evasion against incoming strikes.', bonus: { dodgePct: 6 } },
    ],
    skills: [
      { id: 'crescent_slash', name: 'Crescent Slash', element: 'Physical', mpCost: 12, cooldown: 1, multiplier: 1.45, scalingStat: 'strength', effectType: 'Bleed', effectPower: 10, effectTurns: 2, unlockLevel: 1, description: 'Sweeping arc slash inflicting Bleed for 2 turns.' },
      { id: 'azure_tempest', name: 'Azure Tempest', element: 'Lightning', mpCost: 22, cooldown: 3, multiplier: 1.95, scalingStat: 'strength', effectType: 'AtkBuff', effectPower: 15, effectTurns: 2, unlockLevel: 3, description: 'Lightning-charged combo that empowers ATK for 2 turns.' },
      { id: 'mirror_riposte', name: 'Mirror Riposte', element: 'Physical', mpCost: 18, cooldown: 3, multiplier: 1.35, scalingStat: 'dexterity', effectType: 'Shield', effectPower: 35, effectTurns: 2, unlockLevel: 6, description: 'Counter-stance granting an arcane barrier while striking.' },
      { id: 'heavenly_sever', name: 'Heavenly Sever', element: 'Holy', mpCost: 34, cooldown: 4, multiplier: 2.65, scalingStat: 'strength', effectType: 'DefBreak', effectPower: 25, effectTurns: 3, unlockLevel: 10, description: 'Ultimate downward cleave that shatters enemy defense.' },
    ],
  },
  Knight: {
    name: 'Knight',
    archetype: 'Vanguard',
    isHidden: false,
    evolutionName: 'Aegis Sovereign',
    evolutionReqLevel: 20,
    preferredWeapons: ['Sword', 'Shield'],
    portraitKey: 'swordsman',
    description: 'Unbreakable frontline bastion protecting allies with iron shields and bastion vows.',
    baseStats: { hp: 185, mp: 60, strength: 13, intelligence: 8, agility: 8, vitality: 18, dexterity: 10, defense: 22, attackSpeed: 95, critRate: 6, critDamage: 145 },
    passives: [
      { name: 'Iron Bastion', description: '+22% Defense and +10% Max HP.', bonus: { defensePct: 22, hpPct: 10 } },
      { name: 'Stalwart Guard', description: 'Reduces heavy boss damage passively.', bonus: { defensePct: 8 } },
    ],
    skills: [
      { id: 'shield_bash', name: 'Shield Bash', element: 'Physical', mpCost: 12, cooldown: 2, multiplier: 1.35, scalingStat: 'vitality', effectType: 'Stun', effectPower: 1, effectTurns: 1, unlockLevel: 1, description: 'Crushing shield impact with a chance to Stun the target.' },
      { id: 'aegis_vow', name: 'Aegis Vow', element: 'Holy', mpCost: 20, cooldown: 3, multiplier: 1.1, scalingStat: 'vitality', effectType: 'Shield', effectPower: 60, effectTurns: 3, unlockLevel: 3, description: 'Raises a massive protective ward scaled by Vitality.' },
      { id: 'phalanx_thrust', name: 'Phalanx Thrust', element: 'Physical', mpCost: 20, cooldown: 3, multiplier: 1.75, scalingStat: 'strength', effectType: 'DefBuff', effectPower: 25, effectTurns: 3, unlockLevel: 6, description: 'Piercing lance strike boosting Defense for 3 turns.' },
      { id: 'citadel_judgment', name: 'Citadel Judgment', element: 'Holy', mpCost: 32, cooldown: 4, multiplier: 2.35, scalingStat: 'vitality', effectType: 'DefBreak', effectPower: 20, effectTurns: 2, unlockLevel: 10, description: 'Radiant shockwave crushing enemy armor.' },
    ],
  },
  Assassin: {
    name: 'Assassin',
    archetype: 'Skirmisher',
    isHidden: false,
    evolutionName: 'Nightblade Phantom',
    evolutionReqLevel: 20,
    preferredWeapons: ['Dagger'],
    portraitKey: 'assassin',
    description: 'Lethal shadow operative specializing in critical strikes, venom, and high evasion.',
    baseStats: { hp: 115, mp: 70, strength: 13, intelligence: 9, agility: 18, vitality: 9, dexterity: 17, defense: 10, attackSpeed: 128, critRate: 18, critDamage: 180 },
    passives: [
      { name: 'Shadow Reflex', description: '+14% Dodge chance and +10% Crit Rate.', bonus: { dodgePct: 14, critRate: 10 } },
      { name: 'Heartseeker', description: '+25% Critical Damage.', bonus: { critDamage: 25 } },
    ],
    skills: [
      { id: 'venom_fang', name: 'Venom Fang', element: 'Shadow', mpCost: 12, cooldown: 1, multiplier: 1.4, scalingStat: 'agility', effectType: 'Poison', effectPower: 14, effectTurns: 3, unlockLevel: 1, description: 'Twin-dagger strike injecting lethal poison.' },
      { id: 'shadow_step', name: 'Shadow Step', element: 'Shadow', mpCost: 18, cooldown: 2, multiplier: 1.85, scalingStat: 'agility', effectType: 'AtkBuff', effectPower: 20, effectTurns: 2, unlockLevel: 3, description: 'Ambush from stealth, amplifying next strikes.' },
      { id: 'artery_sever', name: 'Artery Sever', element: 'Physical', mpCost: 24, cooldown: 3, multiplier: 2.1, scalingStat: 'dexterity', effectType: 'Bleed', effectPower: 18, effectTurns: 3, unlockLevel: 6, description: 'Precision cut causing severe hemorrhage.' },
      { id: 'eclipse_execution', name: 'Eclipse Execution', element: 'Shadow', mpCost: 34, cooldown: 4, multiplier: 2.8, scalingStat: 'agility', effectType: 'Lifesteal', effectPower: 25, effectTurns: 1, unlockLevel: 10, description: 'Devastating shadow finisher draining target vitality.' },
    ],
  },
  Archer: {
    name: 'Archer',
    archetype: 'Skirmisher',
    isHidden: false,
    evolutionName: 'Windstrider Ranger',
    evolutionReqLevel: 20,
    preferredWeapons: ['Bow'],
    portraitKey: 'assassin',
    description: 'Deadly marksman raining elemental volleys and piercing armor from range.',
    baseStats: { hp: 120, mp: 75, strength: 11, intelligence: 10, agility: 16, vitality: 10, dexterity: 19, defense: 11, attackSpeed: 122, critRate: 15, critDamage: 170 },
    passives: [
      { name: 'Hawkeye Focus', description: '+10% Crit Rate and +12% Physical Damage.', bonus: { critRate: 10, attackPct: 12 } },
      { name: 'Gale Stride', description: '+10% Evasion.', bonus: { dodgePct: 10 } },
    ],
    skills: [
      { id: 'piercing_arrow', name: 'Piercing Arrow', element: 'Physical', mpCost: 12, cooldown: 1, multiplier: 1.45, scalingStat: 'dexterity', effectType: 'DefBreak', effectPower: 15, effectTurns: 2, unlockLevel: 1, description: 'High-velocity shot penetrating armor.' },
      { id: 'frost_volley', name: 'Frost Volley', element: 'Ice', mpCost: 22, cooldown: 3, multiplier: 1.9, scalingStat: 'dexterity', effectType: 'Freeze', effectPower: 1, effectTurns: 1, unlockLevel: 3, description: 'Ice-tipped arrows with chilling Freeze impact.' },
      { id: 'storm_quiver', name: 'Storm Quiver', element: 'Lightning', mpCost: 24, cooldown: 3, multiplier: 2.15, scalingStat: 'agility', effectType: 'AtkBuff', effectPower: 15, effectTurns: 2, unlockLevel: 6, description: 'Rapid lightning barrage raising focus.' },
      { id: 'starfall_snipe', name: 'Starfall Snipe', element: 'Holy', mpCost: 34, cooldown: 4, multiplier: 2.75, scalingStat: 'dexterity', unlockLevel: 10, description: 'Sky-splitting radiant arrow with massive scaling.' },
    ],
  },
  Mage: {
    name: 'Mage',
    archetype: 'Arcane',
    isHidden: false,
    evolutionName: 'Grand Archmage',
    evolutionReqLevel: 20,
    preferredWeapons: ['Staff'],
    portraitKey: 'mage',
    description: 'Master of elemental cataclysms weaving Fire, Ice, and Lightning devastation.',
    baseStats: { hp: 105, mp: 135, strength: 6, intelligence: 20, agility: 10, vitality: 9, dexterity: 11, defense: 9, attackSpeed: 104, critRate: 11, critDamage: 165 },
    passives: [
      { name: 'Arcane Overflow', description: '+18% Magic Attack and +8 MP regen per turn.', bonus: { magicPct: 18, mpRegen: 8 } },
      { name: 'Elemental Mastery', description: '+15% Critical Damage.', bonus: { critDamage: 15 } },
    ],
    skills: [
      { id: 'crimson_fireball', name: 'Crimson Fireball', element: 'Fire', mpCost: 14, cooldown: 1, multiplier: 1.55, scalingStat: 'intelligence', effectType: 'Burn', effectPower: 16, effectTurns: 3, unlockLevel: 1, description: 'Explosive flame orb scorching foes over 3 turns.' },
      { id: 'glacial_lance', name: 'Glacial Lance', element: 'Ice', mpCost: 24, cooldown: 3, multiplier: 2.0, scalingStat: 'intelligence', effectType: 'Freeze', effectPower: 1, effectTurns: 1, unlockLevel: 3, description: 'Crystalline frost spear capable of freezing enemies.' },
      { id: 'mana_ward', name: 'Mana Ward', element: 'Holy', mpCost: 20, cooldown: 3, multiplier: 1.2, scalingStat: 'intelligence', effectType: 'Shield', effectPower: 50, effectTurns: 2, unlockLevel: 6, description: 'Converts mana into an arcane barrier while blasting.' },
      { id: 'astral_meteor', name: 'Astral Meteor', element: 'Fire', mpCost: 42, cooldown: 4, multiplier: 2.95, scalingStat: 'intelligence', effectType: 'Burn', effectPower: 25, effectTurns: 3, unlockLevel: 10, description: 'Calls down a blazing star from the heavens.' },
    ],
  },
  Summoner: {
    name: 'Summoner',
    archetype: 'Arcane',
    isHidden: false,
    evolutionName: 'Astral Caller',
    evolutionReqLevel: 20,
    preferredWeapons: ['Staff'],
    portraitKey: 'mage',
    description: 'Pact-weaver commanding elemental spirits and celestial familiars in battle.',
    baseStats: { hp: 120, mp: 125, strength: 7, intelligence: 18, agility: 11, vitality: 12, dexterity: 10, defense: 12, attackSpeed: 102, critRate: 9, critDamage: 155 },
    passives: [
      { name: 'Spirit Bond', description: '+14% Magic Attack and +10% Max HP.', bonus: { magicPct: 14, hpPct: 10 } },
      { name: 'Ethereal Conduit', description: '+7 MP regeneration per turn.', bonus: { mpRegen: 7 } },
    ],
    skills: [
      { id: 'ifrit_claw', name: 'Ifrit Pact: Claw', element: 'Fire', mpCost: 14, cooldown: 1, multiplier: 1.5, scalingStat: 'intelligence', effectType: 'Burn', effectPower: 12, effectTurns: 2, unlockLevel: 1, description: 'Summons an ember spirit to rend and burn foes.' },
      { id: 'sylph_blessing', name: 'Sylph Pact: Mend', element: 'Holy', mpCost: 20, cooldown: 3, multiplier: 1.25, scalingStat: 'intelligence', effectType: 'Heal', effectPower: 38, effectTurns: 1, unlockLevel: 3, description: 'Wind spirit restores HP while striking.' },
      { id: 'thunderbird_dive', name: 'Raiju Pact: Dive', element: 'Lightning', mpCost: 26, cooldown: 3, multiplier: 2.15, scalingStat: 'intelligence', effectType: 'Stun', effectPower: 1, effectTurns: 1, unlockLevel: 6, description: 'Lightning beast crashes down with stun shock.' },
      { id: 'bahamut_flare', name: 'Wyrm Pact: Flare', element: 'Holy', mpCost: 40, cooldown: 4, multiplier: 2.85, scalingStat: 'intelligence', effectType: 'DefBreak', effectPower: 20, effectTurns: 2, unlockLevel: 10, description: 'Manifests a spectral dragon breath.' },
    ],
  },
  Healer: {
    name: 'Healer',
    archetype: 'Support',
    isHidden: false,
    evolutionName: 'Seraphic Saint',
    evolutionReqLevel: 20,
    preferredWeapons: ['Staff', 'Shield'],
    portraitKey: 'mage',
    description: 'Sacred luminary sustaining parties with radiant renewal and smiting light.',
    baseStats: { hp: 135, mp: 130, strength: 7, intelligence: 17, agility: 10, vitality: 14, dexterity: 10, defense: 14, attackSpeed: 100, critRate: 8, critDamage: 150 },
    passives: [
      { name: 'Grace of Aether', description: '+10 MP regeneration per turn and +12% Max HP.', bonus: { mpRegen: 10, hpPct: 12 } },
      { name: 'Sanctuary Aura', description: '+12% Defense.', bonus: { defensePct: 12 } },
    ],
    skills: [
      { id: 'radiant_bolt', name: 'Radiant Bolt', element: 'Holy', mpCost: 12, cooldown: 1, multiplier: 1.4, scalingStat: 'intelligence', effectType: 'Heal', effectPower: 18, effectTurns: 1, unlockLevel: 1, description: 'Smites enemy and mends a portion of HP.' },
      { id: 'divine_renewal', name: 'Divine Renewal', element: 'Holy', mpCost: 22, cooldown: 2, multiplier: 0.9, scalingStat: 'intelligence', effectType: 'Heal', effectPower: 58, effectTurns: 1, unlockLevel: 3, description: 'Massive restorative blessing while projecting light.' },
      { id: 'sanctuary_bell', name: 'Sanctuary Bell', element: 'Holy', mpCost: 24, cooldown: 3, multiplier: 1.5, scalingStat: 'intelligence', effectType: 'Shield', effectPower: 48, effectTurns: 3, unlockLevel: 6, description: 'Wraps caster in a golden barrier.' },
      { id: 'seraph_verdict', name: 'Seraph Verdict', element: 'Holy', mpCost: 36, cooldown: 4, multiplier: 2.45, scalingStat: 'intelligence', effectType: 'DefBreak', effectPower: 22, effectTurns: 2, unlockLevel: 10, description: 'Celestial pillars pierce corrupted foes.' },
    ],
  },
  Berserker: {
    name: 'Berserker',
    archetype: 'Vanguard',
    isHidden: false,
    evolutionName: 'Bloodwarlord',
    evolutionReqLevel: 20,
    preferredWeapons: ['Greatsword'],
    portraitKey: 'swordsman',
    description: 'Furious juggernaut unleashing titanic greatsword cleaves and bloodthirst.',
    baseStats: { hp: 165, mp: 55, strength: 19, intelligence: 5, agility: 11, vitality: 15, dexterity: 10, defense: 12, attackSpeed: 102, critRate: 12, critDamage: 175 },
    passives: [
      { name: 'Undying Rage', description: '+18% Attack Power and +20% Critical Damage.', bonus: { attackPct: 18, critDamage: 20 } },
      { name: 'Iron Flesh', description: '+8% Max HP.', bonus: { hpPct: 8 } },
    ],
    skills: [
      { id: 'savage_cleave', name: 'Savage Cleave', element: 'Physical', mpCost: 12, cooldown: 1, multiplier: 1.55, scalingStat: 'strength', effectType: 'Bleed', effectPower: 14, effectTurns: 2, unlockLevel: 1, description: 'Brutal greatsword arc tearing armor.' },
      { id: 'blood_frenzy', name: 'Blood Frenzy', element: 'Fire', mpCost: 18, cooldown: 3, multiplier: 1.9, scalingStat: 'strength', effectType: 'Lifesteal', effectPower: 30, effectTurns: 1, unlockLevel: 3, description: 'Drains HP equal to 30% of damage dealt.' },
      { id: 'earthshatter', name: 'Earthshatter', element: 'Physical', mpCost: 22, cooldown: 3, multiplier: 2.2, scalingStat: 'strength', effectType: 'Stun', effectPower: 1, effectTurns: 1, unlockLevel: 6, description: 'Ground-splitting slam that can stun.' },
      { id: 'ragnarok_break', name: 'Ragnarok Break', element: 'Fire', mpCost: 30, cooldown: 4, multiplier: 2.9, scalingStat: 'strength', effectType: 'AtkBuff', effectPower: 25, effectTurns: 2, unlockLevel: 10, description: 'Cataclysmic overhead strike fueling rage.' },
    ],
  },
  Paladin: {
    name: 'Paladin',
    archetype: 'Support',
    isHidden: false,
    evolutionName: 'Templar Exemplar',
    evolutionReqLevel: 20,
    preferredWeapons: ['Sword', 'Shield', 'Greatsword'],
    portraitKey: 'swordsman',
    description: 'Holy crusader blending righteous steel, defensive wards, and healing smites.',
    baseStats: { hp: 165, mp: 90, strength: 14, intelligence: 13, agility: 9, vitality: 16, dexterity: 10, defense: 18, attackSpeed: 98, critRate: 8, critDamage: 155 },
    passives: [
      { name: 'Crusader Oath', description: '+12% Attack Power and +14% Defense.', bonus: { attackPct: 12, defensePct: 14 } },
      { name: 'Sacred Conviction', description: '+5 MP regen per turn.', bonus: { mpRegen: 5 } },
    ],
    skills: [
      { id: 'holy_smite', name: 'Holy Smite', element: 'Holy', mpCost: 14, cooldown: 1, multiplier: 1.5, scalingStat: 'strength', effectType: 'Heal', effectPower: 15, effectTurns: 1, unlockLevel: 1, description: 'Consecrated blade strike restoring HP.' },
      { id: 'bastion_light', name: 'Bastion of Light', element: 'Holy', mpCost: 22, cooldown: 3, multiplier: 1.3, scalingStat: 'vitality', effectType: 'Shield', effectPower: 52, effectTurns: 2, unlockLevel: 3, description: 'Projects a golden barrier while countering.' },
      { id: 'judgment_halo', name: 'Judgment Halo', element: 'Holy', mpCost: 26, cooldown: 3, multiplier: 2.0, scalingStat: 'intelligence', effectType: 'DefBreak', effectPower: 20, effectTurns: 2, unlockLevel: 6, description: 'Searing ring of light weakening enemy guard.' },
      { id: 'excalibur_dawn', name: 'Excalibur Dawn', element: 'Holy', mpCost: 36, cooldown: 4, multiplier: 2.7, scalingStat: 'strength', effectType: 'Heal', effectPower: 35, effectTurns: 1, unlockLevel: 10, description: 'Sovereign beam of dawn cleansing the battlefield.' },
    ],
  },
  Necromancer: {
    name: 'Necromancer',
    archetype: 'Arcane',
    isHidden: false,
    evolutionName: 'Abyssal Lich',
    evolutionReqLevel: 20,
    preferredWeapons: ['Staff'],
    portraitKey: 'mage',
    description: 'Lord of bone and shadow curses who drains enemy life force to sustain eternal power.',
    baseStats: { hp: 115, mp: 130, strength: 6, intelligence: 19, agility: 11, vitality: 11, dexterity: 10, defense: 10, attackSpeed: 105, critRate: 11, critDamage: 165 },
    passives: [
      { name: 'Soul Harvest', description: '+16% Magic Attack and +6 MP regen per turn.', bonus: { magicPct: 16, mpRegen: 6 } },
      { name: 'Deathchill Aura', description: '+10% Crit Rate.', bonus: { critRate: 10 } },
    ],
    skills: [
      { id: 'soul_siphon', name: 'Soul Siphon', element: 'Shadow', mpCost: 14, cooldown: 1, multiplier: 1.45, scalingStat: 'intelligence', effectType: 'Lifesteal', effectPower: 28, effectTurns: 1, unlockLevel: 1, description: 'Reaps dark essence and heals the caster.' },
      { id: 'blight_curse', name: 'Blight Curse', element: 'Shadow', mpCost: 22, cooldown: 3, multiplier: 1.75, scalingStat: 'intelligence', effectType: 'Poison', effectPower: 20, effectTurns: 3, unlockLevel: 3, description: 'Inflicts creeping necrotic poison.' },
      { id: 'bone_spear', name: 'Bone Prison', element: 'Ice', mpCost: 24, cooldown: 3, multiplier: 2.05, scalingStat: 'intelligence', effectType: 'DefBreak', effectPower: 22, effectTurns: 2, unlockLevel: 6, description: 'Impales enemy with frost-forged bone.' },
      { id: 'abyssal_requiem', name: 'Abyssal Requiem', element: 'Shadow', mpCost: 40, cooldown: 4, multiplier: 2.9, scalingStat: 'intelligence', effectType: 'Lifesteal', effectPower: 35, effectTurns: 1, unlockLevel: 10, description: 'Unleashes spectral legions to devour vitality.' },
    ],
  },
  Blacksmith: {
    name: 'Blacksmith',
    archetype: 'Artisan',
    isHidden: false,
    evolutionName: 'Mythic Forgemaster',
    evolutionReqLevel: 20,
    preferredWeapons: ['Greatsword', 'Shield'],
    portraitKey: 'swordsman',
    description: 'Master artisan-warrior crushing foes with molten forge hammers and superior gear craft.',
    baseStats: { hp: 155, mp: 80, strength: 16, intelligence: 11, agility: 9, vitality: 16, dexterity: 14, defense: 16, attackSpeed: 98, critRate: 9, critDamage: 160 },
    passives: [
      { name: 'Forge Tempered', description: '+15% Defense and +12% Attack Power.', bonus: { defensePct: 15, attackPct: 12 } },
      { name: 'Master Crafter', description: 'Higher enhancement & crafting precision.', bonus: { critRate: 5 } },
    ],
    skills: [
      { id: 'molten_strike', name: 'Molten Strike', element: 'Fire', mpCost: 13, cooldown: 1, multiplier: 1.48, scalingStat: 'strength', effectType: 'Burn', effectPower: 14, effectTurns: 2, unlockLevel: 1, description: 'Superheated strike searing armor.' },
      { id: 'anvil_guard', name: 'Anvil Guard', element: 'Physical', mpCost: 18, cooldown: 3, multiplier: 1.35, scalingStat: 'vitality', effectType: 'DefBuff', effectPower: 28, effectTurns: 3, unlockLevel: 3, description: 'Hardens armor like tempered mythril.' },
      { id: 'temper_shatter', name: 'Temper Shatter', element: 'Physical', mpCost: 24, cooldown: 3, multiplier: 2.05, scalingStat: 'strength', effectType: 'DefBreak', effectPower: 28, effectTurns: 3, unlockLevel: 6, description: 'Cracks enemy weapons and defenses.' },
      { id: 'volcanic_forge', name: 'Volcanic Forge', element: 'Fire', mpCost: 34, cooldown: 4, multiplier: 2.7, scalingStat: 'strength', effectType: 'Burn', effectPower: 24, effectTurns: 3, unlockLevel: 10, description: 'Erupts magma beneath the target.' },
    ],
  },
  Voidblade: {
    name: 'Voidblade',
    archetype: 'Hidden',
    isHidden: true,
    unlockHint: 'Slay the Void Sentinel in Ancient Ruins or reach Endless Tower Floor 10.',
    evolutionName: 'Rift Sovereign',
    evolutionReqLevel: 25,
    preferredWeapons: ['Sword', 'Dagger'],
    portraitKey: 'assassin',
    description: 'Secret spatial swordsman cutting across dimensions with shadow-astral blades.',
    baseStats: { hp: 145, mp: 105, strength: 17, intelligence: 15, agility: 17, vitality: 12, dexterity: 16, defense: 13, attackSpeed: 124, critRate: 16, critDamage: 185 },
    passives: [
      { name: 'Dimensional Edge', description: '+18% Attack, +10% Crit Rate, +10% Dodge.', bonus: { attackPct: 18, critRate: 10, dodgePct: 10 } },
      { name: 'Void Echo', description: '+6 MP regen per turn.', bonus: { mpRegen: 6 } },
    ],
    skills: [
      { id: 'rift_slash', name: 'Rift Slash', element: 'Shadow', mpCost: 14, cooldown: 1, multiplier: 1.65, scalingStat: 'agility', effectType: 'DefBreak', effectPower: 18, effectTurns: 2, unlockLevel: 1, description: 'Cuts space itself to bypass armor.' },
      { id: 'null_barrier', name: 'Null Barrier', element: 'Shadow', mpCost: 22, cooldown: 3, multiplier: 1.5, scalingStat: 'intelligence', effectType: 'Shield', effectPower: 55, effectTurns: 2, unlockLevel: 1, description: 'Absorbs blows into a void pocket.' },
      { id: 'event_horizon', name: 'Event Horizon', element: 'Shadow', mpCost: 30, cooldown: 3, multiplier: 2.35, scalingStat: 'strength', effectType: 'Stun', effectPower: 1, effectTurns: 1, unlockLevel: 5, description: 'Gravity collapse crushing and stunning targets.' },
      { id: 'singularity_sever', name: 'Singularity Sever', element: 'Shadow', mpCost: 42, cooldown: 4, multiplier: 3.15, scalingStat: 'agility', effectType: 'Lifesteal', effectPower: 25, effectTurns: 1, unlockLevel: 10, description: 'Ultimate dimensional execution.' },
    ],
  },
  Dragonheart: {
    name: 'Dragonheart',
    archetype: 'Hidden',
    isHidden: true,
    unlockHint: 'Defeat Ignis-Vael in Dragon Valley.',
    evolutionName: 'Eternal Wyrmlord',
    evolutionReqLevel: 25,
    preferredWeapons: ['Greatsword', 'Sword'],
    portraitKey: 'swordsman',
    description: 'Secret dragon-blooded knight channeling primordial wyrmfire and scales.',
    baseStats: { hp: 185, mp: 95, strength: 18, intelligence: 14, agility: 12, vitality: 18, dexterity: 12, defense: 18, attackSpeed: 108, critRate: 12, critDamage: 175 },
    passives: [
      { name: 'Wyrm Scales', description: '+20% Defense and +15% Max HP.', bonus: { defensePct: 20, hpPct: 15 } },
      { name: 'Dragon Fury', description: '+16% Attack Power.', bonus: { attackPct: 16 } },
    ],
    skills: [
      { id: 'crimson_breath', name: 'Crimson Breath', element: 'Fire', mpCost: 16, cooldown: 1, multiplier: 1.65, scalingStat: 'strength', effectType: 'Burn', effectPower: 20, effectTurns: 3, unlockLevel: 1, description: 'Scorches enemies with ancient dragonfire.' },
      { id: 'scale_fortress', name: 'Scale Fortress', element: 'Fire', mpCost: 22, cooldown: 3, multiplier: 1.4, scalingStat: 'vitality', effectType: 'Shield', effectPower: 65, effectTurns: 3, unlockLevel: 1, description: 'Hardens draconic scales into an impenetrable ward.' },
      { id: 'sky_dive', name: 'Dragon Dive', element: 'Physical', mpCost: 28, cooldown: 3, multiplier: 2.35, scalingStat: 'strength', effectType: 'DefBreak', effectPower: 25, effectTurns: 2, unlockLevel: 5, description: 'Meteor impact from high altitude.' },
      { id: 'cataclysm_nova', name: 'Cataclysm Nova', element: 'Fire', mpCost: 42, cooldown: 4, multiplier: 3.1, scalingStat: 'strength', effectType: 'Burn', effectPower: 30, effectTurns: 3, unlockLevel: 10, description: 'Unleashes the heart of the Crimson Wyrm.' },
    ],
  },
};
