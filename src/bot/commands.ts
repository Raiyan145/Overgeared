import { SlashCommandBuilder } from 'discord.js';
import { BACKGROUNDS, GAME_CLASSES, RACES } from '../game/data/classes.ts';
import { DUNGEONS, REGIONS } from '../game/data/world.ts';

export const SLASH_COMMANDS = [
  new SlashCommandBuilder()
    .setName('start')
    .setDescription('Create your anime MMORPG adventurer in Aetheria Chronicles')
    .addStringOption((opt) => opt.setName('name').setDescription('Unique character name').setRequired(false))
    .addStringOption((opt) =>
      opt
        .setName('race')
        .setDescription('Choose your race')
        .addChoices(...Object.keys(RACES).map((r) => ({ name: r, value: r })))
    )
    .addStringOption((opt) =>
      opt
        .setName('class')
        .setDescription('Choose your starting class')
        .addChoices(
          ...Object.values(GAME_CLASSES)
            .filter((c) => !c.isHidden)
            .map((c) => ({ name: c.name, value: c.name }))
        )
    )
    .addStringOption((opt) =>
      opt
        .setName('background')
        .setDescription('Character origin story')
        .addChoices(...BACKGROUNDS.map((b) => ({ name: b, value: b })))
    ),

  new SlashCommandBuilder().setName('profile').setDescription('View your adventurer profile, power, and equipped gear'),
  new SlashCommandBuilder()
    .setName('character')
    .setDescription('Rest at sanctuary or switch to an unlocked class')
    .addStringOption((opt) => opt.setName('action').setDescription('rest').addChoices({ name: 'Rest (Full HP/MP)', value: 'rest' }))
    .addStringOption((opt) => opt.setName('class').setDescription('Switch to a class')),

  new SlashCommandBuilder()
    .setName('stats')
    .setDescription('View attributes and distribute unspent stat points')
    .addStringOption((opt) =>
      opt
        .setName('stat')
        .setDescription('Stat to upgrade')
        .addChoices(
          { name: 'Strength', value: 'strength' },
          { name: 'Intelligence', value: 'intelligence' },
          { name: 'Agility', value: 'agility' },
          { name: 'Vitality', value: 'vitality' },
          { name: 'Dexterity', value: 'dexterity' }
        )
    )
    .addIntegerOption((opt) => opt.setName('amount').setDescription('Points to allocate').setMinValue(1).setMaxValue(25)),

  new SlashCommandBuilder().setName('inventory').setDescription('Inspect equipped gear, bag items, and crafting materials'),
  new SlashCommandBuilder()
    .setName('equip')
    .setDescription('Equip an item from your bag by ID')
    .addIntegerOption((opt) => opt.setName('item_id').setDescription('Equipment ID').setRequired(true)),
  new SlashCommandBuilder()
    .setName('unequip')
    .setDescription('Unequip an item by ID or slot')
    .addIntegerOption((opt) => opt.setName('item_id').setDescription('Equipment ID'))
    .addStringOption((opt) => opt.setName('slot').setDescription('Slot name')),

  new SlashCommandBuilder()
    .setName('skills')
    .setDescription('Inspect class passives, active skills, and upgrade mastery')
    .addStringOption((opt) => opt.setName('upgrade_skill_id').setDescription('Skill ID to upgrade')),

  new SlashCommandBuilder()
    .setName('battle')
    .setDescription('Fight a regional monster or Boss in turn-based combat')
    .addBooleanOption((opt) => opt.setName('boss').setDescription('Challenge the regional Boss')),

  new SlashCommandBuilder()
    .setName('explore')
    .setDescription('Explore Aetheria, gather materials, or travel between regions')
    .addStringOption((opt) =>
      opt
        .setName('region')
        .setDescription('Region to travel to')
        .addChoices(...Object.keys(REGIONS).map((r) => ({ name: r, value: r })))
    )
    .addStringOption((opt) =>
      opt.setName('action').setDescription('Action').addChoices({ name: 'Gather Resources', value: 'gather' })
    ),

  new SlashCommandBuilder()
    .setName('dungeon')
    .setDescription('Enter Solo, Party, Guild, Endless Tower, Hidden, or Raid dungeons')
    .addStringOption((opt) =>
      opt
        .setName('dungeon')
        .setDescription('Dungeon to enter')
        .addChoices(...DUNGEONS.map((d) => ({ name: `${d.name} (${d.type})`, value: d.key })))
    )
    .addStringOption((opt) =>
      opt
        .setName('difficulty')
        .setDescription('Difficulty tier')
        .addChoices(
          { name: 'Normal', value: 'Normal' },
          { name: 'Hard', value: 'Hard' },
          { name: 'Nightmare', value: 'Nightmare' },
          { name: 'Mythic', value: 'Mythic' }
        )
    ),

  new SlashCommandBuilder()
    .setName('quest')
    .setDescription('View Main, Daily, Weekly, Class, Hidden, and Legendary quests')
    .addStringOption((opt) => opt.setName('claim_key').setDescription('Quest key to claim'))
    .addStringOption((opt) => opt.setName('accept_key').setDescription('Quest key to accept')),

  new SlashCommandBuilder()
    .setName('shop')
    .setDescription('Buy potions, enhancement stones, or sell bag equipment')
    .addStringOption((opt) => opt.setName('buy_key').setDescription('Catalog item key'))
    .addIntegerOption((opt) => opt.setName('quantity').setDescription('Quantity').setMinValue(1).setMaxValue(20))
    .addIntegerOption((opt) => opt.setName('sell_item_id').setDescription('Equipment ID to sell')),

  new SlashCommandBuilder()
    .setName('market')
    .setDescription('Browse and trade on the Global Player Marketplace')
    .addStringOption((opt) =>
      opt
        .setName('action')
        .setDescription('Action')
        .addChoices(
          { name: 'Browse', value: 'browse' },
          { name: 'List Item', value: 'list' },
          { name: 'Buy Listing', value: 'buy' },
          { name: 'Cancel Listing', value: 'cancel' }
        )
    )
    .addIntegerOption((opt) => opt.setName('listing_id').setDescription('Listing ID'))
    .addIntegerOption((opt) => opt.setName('item_id').setDescription('Equipment ID to list'))
    .addIntegerOption((opt) => opt.setName('price').setDescription('Price in Gold')),

  new SlashCommandBuilder()
    .setName('trade')
    .setDescription('Send or accept secure direct player-to-player trade offers')
    .addStringOption((opt) =>
      opt
        .setName('action')
        .setDescription('Trade action')
        .addChoices({ name: 'Send Offer', value: 'create' }, { name: 'Accept Offer', value: 'accept' })
    )
    .addStringOption((opt) => opt.setName('target_name').setDescription('Recipient character name'))
    .addIntegerOption((opt) => opt.setName('gold').setDescription('Gold to offer'))
    .addIntegerOption((opt) => opt.setName('trade_id').setDescription('Trade ID to accept')),

  new SlashCommandBuilder()
    .setName('craft')
    .setDescription('Forge equipment, enhance (+1 to +15), enchant, or dismantle gear')
    .addStringOption((opt) => opt.setName('recipe_key').setDescription('Recipe key to craft'))
    .addStringOption((opt) =>
      opt
        .setName('action')
        .setDescription('Forge action')
        .addChoices(
          { name: 'Enhance', value: 'enhance' },
          { name: 'Enchant', value: 'enchant' },
          { name: 'Dismantle', value: 'dismantle' }
        )
    )
    .addIntegerOption((opt) => opt.setName('item_id').setDescription('Equipment ID')),

  new SlashCommandBuilder()
    .setName('guild')
    .setDescription('Manage guilds, treasury donations, and guild raids')
    .addStringOption((opt) =>
      opt
        .setName('action')
        .setDescription('Guild action')
        .addChoices(
          { name: 'Create Guild', value: 'create' },
          { name: 'Join Guild', value: 'join' },
          { name: 'Donate Gold', value: 'donate' },
          { name: 'Leave Guild', value: 'leave' }
        )
    )
    .addStringOption((opt) => opt.setName('name').setDescription('Guild name'))
    .addStringOption((opt) => opt.setName('tag').setDescription('2-5 letter tag'))
    .addIntegerOption((opt) => opt.setName('guild_id').setDescription('Guild ID to join'))
    .addIntegerOption((opt) => opt.setName('amount').setDescription('Gold to donate')),

  new SlashCommandBuilder()
    .setName('party')
    .setDescription('Create or join a 4-player party for synergy buffs')
    .addStringOption((opt) =>
      opt
        .setName('action')
        .setDescription('Party action')
        .addChoices({ name: 'Create', value: 'create' }, { name: 'Join', value: 'join' }, { name: 'Leave', value: 'leave' })
    )
    .addStringOption((opt) => opt.setName('name').setDescription('Party name'))
    .addIntegerOption((opt) => opt.setName('party_id').setDescription('Party ID to join')),

  new SlashCommandBuilder()
    .setName('pvp')
    .setDescription('Enter the Ranked 1v1 PvP Arena')
    .addStringOption((opt) =>
      opt.setName('action').setDescription('Action').addChoices({ name: 'Find Ranked Match', value: 'fight' })
    )
    .addIntegerOption((opt) => opt.setName('opponent_id').setDescription('Specific opponent character ID')),

  new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('View global adventurer and guild rankings')
    .addStringOption((opt) =>
      opt
        .setName('category')
        .setDescription('Ranking metric')
        .addChoices(
          { name: 'Level & XP', value: 'level' },
          { name: 'PvP Rating', value: 'pvp' },
          { name: 'Endless Tower', value: 'tower' }
        )
    ),

  new SlashCommandBuilder().setName('help').setDescription('Show all Aetheria Chronicles slash commands'),
].map((cmd) => cmd.toJSON());
