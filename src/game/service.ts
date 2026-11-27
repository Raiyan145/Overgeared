import { PlayerIdentity } from './helpers.ts';
import {
  handleCharacter,
  handleHelp,
  handleProfile,
  handleSkills,
  handleStart,
  handleStats,
} from './handlers/character.ts';
import { handleBattle, handleDungeon, handleExplore } from './handlers/combat.ts';
import {
  handleCraft,
  handleEquip,
  handleInventory,
  handleMarket,
  handleShop,
  handleTrade,
  handleUnequip,
} from './handlers/economy.ts';
import {
  handleGuild,
  handleLeaderboard,
  handleParty,
  handlePvp,
  handleQuest,
} from './handlers/social.ts';
import { CommandResponse } from './types.ts';

export async function executeGameCommand(
  identity: PlayerIdentity,
  rawCommand: string,
  args: Record<string, unknown> = {}
): Promise<CommandResponse> {
  const command = rawCommand.replace(/^\//, '').toLowerCase().trim();

  switch (command) {
    case 'start':
      return handleStart(identity, args);
    case 'profile':
      return handleProfile(identity);
    case 'character':
      return handleCharacter(identity, args);
    case 'stats':
      return handleStats(identity, args);
    case 'skills':
      return handleSkills(identity, args);
    case 'inventory':
      return handleInventory(identity);
    case 'equip':
      return handleEquip(identity, args);
    case 'unequip':
      return handleUnequip(identity, args);
    case 'explore':
      return handleExplore(identity, args);
    case 'battle':
      return handleBattle(identity, args);
    case 'dungeon':
      return handleDungeon(identity, args);
    case 'quest':
      return handleQuest(identity, args);
    case 'shop':
      return handleShop(identity, args);
    case 'craft':
      return handleCraft(identity, args);
    case 'market':
      return handleMarket(identity, args);
    case 'trade':
      return handleTrade(identity, args);
    case 'guild':
      return handleGuild(identity, args);
    case 'party':
      return handleParty(identity, args);
    case 'pvp':
      return handlePvp(identity, args);
    case 'leaderboard':
      return handleLeaderboard(args);
    case 'help':
      return handleHelp();
    default:
      return {
        ok: false,
        command,
        embed: {
          title: 'Unknown Command',
          description: `Command \`/${command}\` is not recognized. Use \`/help\` to list all 21 MMORPG slash commands.`,
          color: 0xdc2626,
        },
      };
  }
}
