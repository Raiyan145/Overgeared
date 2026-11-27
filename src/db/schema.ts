import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export interface EquipmentStats {
  attack: number;
  magicAttack: number;
  defense: number;
  hpBonus: number;
  mpBonus: number;
  str: number;
  int: number;
  agi: number;
  vit: number;
  dex: number;
  critRate: number;
  critDamage: number;
  attackSpeed: number;
}

export interface CombatPlayerState {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  shield: number;
  guarding: boolean;
  combo: number;
  cooldowns: Record<string, number>;
  buffs: Array<{ name: string; stat: string; amount: number; turns: number }>;
  debuffs: Array<{ name: string; type: string; power: number; turns: number }>;
}

export interface CombatEnemyState {
  id: string;
  name: string;
  title: string;
  level: number;
  element: string;
  isBoss: boolean;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  phase: number;
  intent: string;
  mechanics: string[];
  buffs: Array<{ name: string; stat: string; amount: number; turns: number }>;
  debuffs: Array<{ name: string; type: string; power: number; turns: number }>;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  discordId: text('discord_id').unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const guilds = pgTable('guilds', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  tag: text('tag').notNull().unique(),
  description: text('description').notNull(),
  leaderCharId: integer('leader_char_id').notNull(),
  level: integer('level').default(1).notNull(),
  xp: integer('xp').default(0).notNull(),
  reputation: integer('reputation').default(100).notNull(),
  treasuryGold: integer('treasury_gold').default(0).notNull(),
  warWins: integer('war_wins').default(0).notNull(),
  bossProgress: jsonb('boss_progress').$type<Record<string, number>>().default({}).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const parties = pgTable('parties', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  leaderCharId: integer('leader_char_id').notNull(),
  region: text('region').default('Starting Village').notNull(),
  memberIds: jsonb('member_ids').$type<number[]>().default([]).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const characters = pgTable('characters', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  discordId: text('discord_id').unique(),
  name: text('name').notNull().unique(),
  race: text('race').notNull(),
  className: text('class_name').notNull(),
  advancedClass: text('advanced_class'),
  unlockedHiddenClasses: jsonb('unlocked_hidden_classes').$type<string[]>().default([]).notNull(),
  portraitKey: text('portrait_key').notNull(),
  background: text('background').notNull(),
  title: text('title').default('Novice Adventurer').notNull(),
  level: integer('level').default(1).notNull(),
  xp: integer('xp').default(0).notNull(),
  statPoints: integer('stat_points').default(5).notNull(),
  skillPoints: integer('skill_points').default(1).notNull(),
  gold: integer('gold').default(250).notNull(),
  reputation: integer('reputation').default(0).notNull(),
  currentRegion: text('current_region').default('Starting Village').notNull(),
  hp: integer('hp').notNull(),
  maxHp: integer('max_hp').notNull(),
  mp: integer('mp').notNull(),
  maxMp: integer('max_mp').notNull(),
  strength: integer('strength').notNull(),
  intelligence: integer('intelligence').notNull(),
  agility: integer('agility').notNull(),
  vitality: integer('vitality').notNull(),
  dexterity: integer('dexterity').notNull(),
  critRate: integer('crit_rate').default(8).notNull(),
  critDamage: integer('crit_damage').default(150).notNull(),
  defense: integer('defense').default(10).notNull(),
  attackSpeed: integer('attack_speed').default(100).notNull(),
  skillMastery: jsonb('skill_mastery').$type<Record<string, number>>().default({}).notNull(),
  achievements: jsonb('achievements').$type<string[]>().default([]).notNull(),
  pvpRating: integer('pvp_rating').default(1000).notNull(),
  pvpWins: integer('pvp_wins').default(0).notNull(),
  pvpLosses: integer('pvp_losses').default(0).notNull(),
  towerFloor: integer('tower_floor').default(1).notNull(),
  killsCount: integer('kills_count').default(0).notNull(),
  bossesSlain: integer('bosses_slain').default(0).notNull(),
  guildId: integer('guild_id').references(() => guilds.id),
  guildRole: text('guild_role'),
  partyId: integer('party_id').references(() => parties.id),
  lastDailyReset: timestamp('last_daily_reset').defaultNow().notNull(),
  lastWeeklyReset: timestamp('last_weekly_reset').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const equipmentItems = pgTable('equipment_items', {
  id: serial('id').primaryKey(),
  characterId: integer('character_id').references(() => characters.id),
  ownerCharId: integer('owner_char_id').notNull(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  rarity: text('rarity').notNull(),
  levelReq: integer('level_req').default(1).notNull(),
  enhancementLevel: integer('enhancement_level').default(0).notNull(),
  enchantment: text('enchantment'),
  element: text('element').default('Physical').notNull(),
  stats: jsonb('stats').$type<EquipmentStats>().notNull(),
  equippedSlot: text('equipped_slot'),
  isSoulbound: boolean('is_soulbound').default(false).notNull(),
  valueGold: integer('value_gold').default(50).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const inventoryMaterials = pgTable('inventory_materials', {
  id: serial('id').primaryKey(),
  characterId: integer('character_id').references(() => characters.id).notNull(),
  itemKey: text('item_key').notNull(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  rarity: text('rarity').default('Common').notNull(),
  quantity: integer('quantity').default(1).notNull(),
  description: text('description').notNull(),
});

export const combatSessions = pgTable('combat_sessions', {
  id: serial('id').primaryKey(),
  characterId: integer('character_id').references(() => characters.id).notNull(),
  mode: text('mode').notNull(),
  region: text('region').notNull(),
  dungeonKey: text('dungeon_key'),
  difficulty: text('difficulty').default('Normal').notNull(),
  waveIndex: integer('wave_index').default(1).notNull(),
  totalWaves: integer('total_waves').default(1).notNull(),
  turnNumber: integer('turn_number').default(1).notNull(),
  status: text('status').default('Active').notNull(),
  playerState: jsonb('player_state').$type<CombatPlayerState>().notNull(),
  enemyState: jsonb('enemy_state').$type<CombatEnemyState>().notNull(),
  opponentCharId: integer('opponent_char_id'),
  combatLog: jsonb('combat_log').$type<string[]>().default([]).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const questProgress = pgTable('quest_progress', {
  id: serial('id').primaryKey(),
  characterId: integer('character_id').references(() => characters.id).notNull(),
  questKey: text('quest_key').notNull(),
  category: text('category').notNull(),
  status: text('status').default('Active').notNull(),
  progress: integer('progress').default(0).notNull(),
  target: integer('target').default(1).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const marketListings = pgTable('market_listings', {
  id: serial('id').primaryKey(),
  sellerCharId: integer('seller_char_id').references(() => characters.id).notNull(),
  equipmentItemId: integer('equipment_item_id'),
  materialKey: text('material_key'),
  quantity: integer('quantity').default(1).notNull(),
  itemSnapshot: jsonb('item_snapshot').$type<Record<string, unknown>>().notNull(),
  listingType: text('listing_type').default('Fixed').notNull(),
  priceGold: integer('price_gold').notNull(),
  highestBidGold: integer('highest_bid_gold').default(0).notNull(),
  highestBidderCharId: integer('highest_bidder_char_id'),
  expiresAt: timestamp('expires_at').notNull(),
  status: text('status').default('Active').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const tradeOffers = pgTable('trade_offers', {
  id: serial('id').primaryKey(),
  senderCharId: integer('sender_char_id').notNull(),
  receiverCharId: integer('receiver_char_id').notNull(),
  senderGold: integer('sender_gold').default(0).notNull(),
  receiverGold: integer('receiver_gold').default(0).notNull(),
  senderItemIds: jsonb('sender_item_ids').$type<number[]>().default([]).notNull(),
  receiverItemIds: jsonb('receiver_item_ids').$type<number[]>().default([]).notNull(),
  senderConfirmed: boolean('sender_confirmed').default(false).notNull(),
  receiverConfirmed: boolean('receiver_confirmed').default(false).notNull(),
  status: text('status').default('Pending').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const cooldowns = pgTable('cooldowns', {
  id: serial('id').primaryKey(),
  characterId: integer('character_id').notNull(),
  actionKey: text('action_key').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
});

export const botConfigs = pgTable('bot_configs', {
  id: serial('id').primaryKey(),
  guildId: text('guild_id').notNull().unique(),
  worldBossChannelId: text('world_boss_channel_id'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  characters: many(characters),
}));

export const charactersRelations = relations(characters, ({ one, many }) => ({
  user: one(users, {
    fields: [characters.userId],
    references: [users.id],
  }),
  guild: one(guilds, {
    fields: [characters.guildId],
    references: [guilds.id],
  }),
  equipment: many(equipmentItems),
  materials: many(inventoryMaterials),
  quests: many(questProgress),
}));
