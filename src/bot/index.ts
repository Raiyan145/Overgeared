import { Client, GatewayIntentBits, Interaction, REST, Routes } from 'discord.js';
import { executeGameCommand } from '../game/service.ts';
import { SLASH_COMMANDS } from './commands.ts';
import { decodeActionId, toDiscordReplyPayload } from './embedBuilder.ts';

let botClient: Client | null = null;
let botStatus: 'idle' | 'connecting' | 'online' | 'error' = 'idle';
let botTag: string | null = null;
let botError: string | null = null;

export function getBotRuntimeInfo() {
  return {
    configured: Boolean(process.env.DISCORD_BOT_TOKEN && process.env.DISCORD_CLIENT_ID),
    status: botStatus,
    botTag,
    error: botError,
    slashCommandCount: SLASH_COMMANDS.length,
  };
}

function extractSlashArgs(interaction: Interaction): Record<string, unknown> {
  if (!interaction.isChatInputCommand()) return {};
  const opts = interaction.options;
  const cmd = interaction.commandName;

  if (cmd === 'start') {
    return {
      name: opts.getString('name') || undefined,
      race: opts.getString('race') || undefined,
      className: opts.getString('class') || undefined,
      background: opts.getString('background') || undefined,
    };
  }
  if (cmd === 'character') {
    return { action: opts.getString('action') || undefined, switchClass: opts.getString('class') || undefined };
  }
  if (cmd === 'stats') {
    return { stat: opts.getString('stat') || undefined, amount: opts.getInteger('amount') || 1 };
  }
  if (cmd === 'equip') {
    return { itemId: opts.getInteger('item_id') || 0 };
  }
  if (cmd === 'unequip') {
    return { itemId: opts.getInteger('item_id') || 0, slot: opts.getString('slot') || undefined };
  }
  if (cmd === 'skills') {
    return { upgradeSkillId: opts.getString('upgrade_skill_id') || undefined };
  }
  if (cmd === 'battle') {
    return { boss: opts.getBoolean('boss') || false };
  }
  if (cmd === 'explore') {
    return { region: opts.getString('region') || undefined, action: opts.getString('action') || undefined };
  }
  if (cmd === 'dungeon') {
    return { dungeonKey: opts.getString('dungeon') || undefined, difficulty: opts.getString('difficulty') || 'Normal' };
  }
  if (cmd === 'quest') {
    return { claimKey: opts.getString('claim_key') || undefined, acceptKey: opts.getString('accept_key') || undefined };
  }
  if (cmd === 'shop') {
    return {
      buyKey: opts.getString('buy_key') || undefined,
      quantity: opts.getInteger('quantity') || 1,
      sellItemId: opts.getInteger('sell_item_id') || 0,
    };
  }
  if (cmd === 'market') {
    return {
      action: opts.getString('action') || undefined,
      listingId: opts.getInteger('listing_id') || 0,
      itemId: opts.getInteger('item_id') || 0,
      priceGold: opts.getInteger('price') || 0,
    };
  }
  if (cmd === 'trade') {
    return {
      action: opts.getString('action') || undefined,
      targetName: opts.getString('target_name') || undefined,
      gold: opts.getInteger('gold') || 0,
      tradeId: opts.getInteger('trade_id') || 0,
    };
  }
  if (cmd === 'craft') {
    return {
      recipeKey: opts.getString('recipe_key') || undefined,
      action: opts.getString('action') || undefined,
      itemId: opts.getInteger('item_id') || 0,
    };
  }
  if (cmd === 'guild') {
    return {
      action: opts.getString('action') || undefined,
      name: opts.getString('name') || undefined,
      tag: opts.getString('tag') || undefined,
      guildId: opts.getInteger('guild_id') || 0,
      amount: opts.getInteger('amount') || 100,
    };
  }
  if (cmd === 'party') {
    return {
      action: opts.getString('action') || undefined,
      name: opts.getString('name') || undefined,
      partyId: opts.getInteger('party_id') || 0,
    };
  }
  if (cmd === 'pvp') {
    return { action: opts.getString('action') || undefined, opponentId: opts.getInteger('opponent_id') || 0 };
  }
  if (cmd === 'leaderboard') {
    return { category: opts.getString('category') || 'level' };
  }
  return {};
}

export async function startDiscordBot() {
  const token = process.env.DISCORD_BOT_TOKEN;
  const clientId = process.env.DISCORD_CLIENT_ID;
  if (!token || !clientId) {
    botStatus = 'idle';
    return;
  }

  if (botClient) return;
  botStatus = 'connecting';

  try {
    const rest = new REST({ version: '10' }).setToken(token);
    await rest.put(Routes.applicationCommands(clientId), { body: SLASH_COMMANDS });

    const client = new Client({
      intents: [GatewayIntentBits.Guilds],
    });

    client.once('ready', () => {
      botStatus = 'online';
      botTag = client.user?.tag ?? 'Aetheria Bot';
      console.log(`Discord bot connected as ${botTag}`);
    });

    client.on('interactionCreate', async (interaction) => {
      try {
        if (interaction.isChatInputCommand()) {
          await interaction.deferReply();
          const args = extractSlashArgs(interaction);
          const result = await executeGameCommand(
            { discordId: interaction.user.id },
            interaction.commandName,
            args
          );
          await interaction.editReply(toDiscordReplyPayload(result));
        } else if (interaction.isButton()) {
          const decoded = decodeActionId(interaction.customId);
          if (!decoded) return;
          await interaction.deferUpdate();
          const result = await executeGameCommand(
            { discordId: interaction.user.id },
            decoded.command,
            decoded.args
          );
          await interaction.editReply(toDiscordReplyPayload(result));
        } else if (interaction.isStringSelectMenu()) {
          if (!interaction.customId.startsWith('aesel|')) return;
          const [, command, argKey] = interaction.customId.split('|');
          const value = interaction.values[0];
          await interaction.deferUpdate();
          const extraArgs: Record<string, unknown> = { [argKey]: value };
          if (command === 'market' && argKey === 'listingId') extraArgs.action = 'buy';
          if (command === 'guild' && argKey === 'guildId') extraArgs.action = 'join';
          const result = await executeGameCommand(
            { discordId: interaction.user.id },
            command,
            extraArgs
          );
          await interaction.editReply(toDiscordReplyPayload(result));
        }
      } catch (err) {
        console.error('Discord interaction error:', err);
      }
    });

    await client.login(token);
    botClient = client;
  } catch (err) {
    botStatus = 'error';
    botError = err instanceof Error ? err.message : 'Failed to connect Discord bot';
    console.error('Discord bot initialization error:', err);
  }
}
