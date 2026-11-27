import type { CommandResponse, InteractiveButtonSpec } from '../game/types.ts';
import type { EquipmentStats } from '../db/schema.ts';
import type { DerivedCombatStats } from '../game/stats.ts';

export type { CommandResponse, InteractiveButtonSpec, EquipmentStats, DerivedCombatStats };

export interface CharacterData {
  id: number;
  name: string;
  race: string;
  className: string;
  advancedClass?: string | null;
  unlockedHiddenClasses: string[];
  portraitKey: string;
  background: string;
  title: string;
  level: number;
  xp: number;
  statPoints: number;
  skillPoints: number;
  gold: number;
  reputation: number;
  currentRegion: string;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  strength: number;
  intelligence: number;
  agility: number;
  vitality: number;
  dexterity: number;
  critRate: number;
  critDamage: number;
  defense: number;
  attackSpeed: number;
  skillMastery: Record<string, number>;
  pvpRating: number;
  pvpWins: number;
  pvpLosses: number;
  towerFloor: number;
  killsCount: number;
  bossesSlain: number;
  guildId?: number | null;
  guildRole?: string | null;
  partyId?: number | null;
}

export interface EquipmentRow {
  id: number;
  name: string;
  category: string;
  rarity: string;
  levelReq: number;
  enhancementLevel: number;
  enchantment?: string | null;
  element: string;
  stats: EquipmentStats;
  equippedSlot?: string | null;
  valueGold: number;
}

export interface MaterialRow {
  id: number;
  itemKey: string;
  name: string;
  category: string;
  rarity: string;
  quantity: number;
  description: string;
}

export interface PlayerBundle {
  char: CharacterData;
  equip: EquipmentRow[];
  equipped: EquipmentRow[];
  materials: MaterialRow[];
  derived: DerivedCombatStats;
  partySize: number;
}
