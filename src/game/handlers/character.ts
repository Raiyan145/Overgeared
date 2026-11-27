import { eq } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import { characters, guilds, parties } from '../../db/schema.ts';
import { BACKGROUNDS, GAME_CLASSES, PORTRAITS, RACES } from '../data/classes.ts';
import {
  findPlayerCharacter,
  getCharacterBundle,
  getPortraitUrl,
  grantStarterKit,
  PlayerIdentity,
} from '../helpers.ts';
import { xpForNextLevel } from '../stats.ts';
import { CommandResponse } from '../types.ts';

function noCharResponse(command: string): CommandResponse {
  return {
    ok: false,
    command,
    embed: {
      title: 'No Adventurer Found',
      description: 'You have not created a character yet. Use `/start` to forge your hero and enter Aetheria.',
      color: 0xd97706,
    },
    buttons: [
      { id: 'btn_open_start', label: 'Create Character', style: 'primary', command: 'start', args: { mode: 'wizard' } },
    ],
  };
}

export async function handleStart(
  identity: PlayerIdentity,
  args: Record<string, unknown>
): Promise<CommandResponse> {
  const existing = await findPlayerCharacter(identity);
  if (existing && !args.forceNew) {
    return handleProfile(identity);
  }

  const name = typeof args.name === 'string' ? args.name.trim() : '';
  const race = typeof args.race === 'string' && RACES[args.race] ? args.race : 'Human';
  const className = typeof args.className === 'string' && GAME_CLASSES[args.className] ? args.className : 'Swordsman';
  const background =
    typeof args.background === 'string' && BACKGROUNDS.includes(args.background)
      ? args.background
      : BACKGROUNDS[0];
  const portraitKey =
    typeof args.portraitKey === 'string' && PORTRAITS[args.portraitKey]
      ? args.portraitKey
      : GAME_CLASSES[className].portraitKey;

  if (!name || name.length < 2 || name.length > 24) {
    return {
      ok: true,
      command: 'start',
      embed: {
        title: 'Aetheria Chronicles — Character Creation',
        description:
          'Welcome to Aetheria. Choose your unique adventurer name, race, class, portrait, and background to begin your journey.',
        color: 0xf59e0b,
        image: '/src/assets/images/hero_anime_citadel_1795757194188.jpg',
        fields: [
          {
            name: 'Available Races',
            value: Object.keys(RACES).join(' · '),
          },
          {
            name: 'Available Starter Classes',
            value: Object.values(GAME_CLASSES)
              .filter((c) => !c.isHidden)
              .map((c) => c.name)
              .join(' · '),
          },
        ],
        footer: 'Tip: Use /start name:<Name> race:<Race> class:<Class> in Discord or fill the creation form.',
      },
      data: { needsCreation: true },
    };
  }

  const classDef = GAME_CLASSES[className];
  if (classDef.isHidden) {
    return {
      ok: false,
      command: 'start',
      embed: {
        title: 'Class Sealed',
        description: `**${className}** is a rare Hidden Class. Unlock condition: ${classDef.unlockHint}`,
        color: 0xdc2626,
      },
    };
  }

  const raceDef = RACES[race];
  const dup = await db.select({ id: characters.id }).from(characters).where(eq(characters.name, name)).limit(1);
  if (dup[0]) {
    return {
      ok: false,
      command: 'start',
      embed: {
        title: 'Name Already Taken',
        description: `An adventurer named **${name}** already walks Aetheria. Please choose a different name.`,
        color: 0xdc2626,
      },
    };
  }

  const created = await db.transaction(async (tx) => {
    const base = classDef.baseStats;
    const rb = raceDef.statBonuses;
    const [char] = await tx
      .insert(characters)
      .values({
        userId: identity.dbUserId ?? null,
        discordId: identity.discordId ?? null,
        name,
        race,
        className,
        portraitKey,
        background,
        title: 'Novice Adventurer',
        level: 1,
        xp: 0,
        statPoints: 5,
        skillPoints: 1,
        gold: 300,
        reputation: 0,
        currentRegion: 'Starting Village',
        hp: base.hp + rb.vitality * 4,
        maxHp: base.hp + rb.vitality * 4,
        mp: base.mp + rb.intelligence * 2,
        maxMp: base.mp + rb.intelligence * 2,
        strength: base.strength + rb.strength,
        intelligence: base.intelligence + rb.intelligence,
        agility: base.agility + rb.agility,
        vitality: base.vitality + rb.vitality,
        dexterity: base.dexterity + rb.dexterity,
        critRate: base.critRate,
        critDamage: base.critDamage,
        defense: base.defense,
        attackSpeed: base.attackSpeed,
      })
      .returning();

    await grantStarterKit(tx, char.id, className);
    return char;
  });

  return {
    ok: true,
    command: 'start',
    embed: {
      title: `Adventurer Awakened: ${created.name}`,
      description: `**${created.race} ${created.className}** · *${created.background}*\nYou awaken at the **Starting Village** with your starter weapon, armor, and 300 Gold.`,
      color: 0x16a34a,
      thumbnail: getPortraitUrl(created.portraitKey),
      fields: [
        { name: 'HP / MP', value: `${created.hp}/${created.maxHp} · ${created.mp}/${created.maxMp}`, inline: true },
        { name: 'Stat Points', value: `${created.statPoints} Unspent`, inline: true },
        { name: 'Next Step', value: 'Use `/explore`, `/battle`, or `/quest` to begin!', inline: false },
      ],
    },
    buttons: [
      { id: 'btn_profile', label: 'View Profile', style: 'primary', command: 'profile' },
      { id: 'btn_battle', label: 'Hunt Monster', style: 'success', command: 'battle' },
      { id: 'btn_quests', label: 'Open Quests', style: 'secondary', command: 'quest' },
    ],
    data: { characterId: created.id },
  };
}

export async function handleProfile(identity: PlayerIdentity): Promise<CommandResponse> {
  const existing = await findPlayerCharacter(identity);
  if (!existing) return noCharResponse('profile');

  const bundle = await getCharacterBundle(existing.id);
  if (!bundle) return noCharResponse('profile');
  const { char, equipped, derived } = bundle;

  let guildName = 'None';
  if (char.guildId) {
    const [g] = await db.select().from(guilds).where(eq(guilds.id, char.guildId)).limit(1);
    if (g) guildName = `[${g.tag}] ${g.name} (${char.guildRole || 'Member'})`;
  }

  let partyText = 'Solo';
  if (char.partyId) {
    const [p] = await db.select().from(parties).where(eq(parties.id, char.partyId)).limit(1);
    if (p) partyText = `${p.name} (${p.memberIds.length}/4)`;
  }

  const nextXp = xpForNextLevel(char.level);
  const eqSummary =
    equipped.length > 0
      ? equipped.map((e) => `• **${e.equippedSlot}**: ${e.name}${e.enhancementLevel > 0 ? ` +${e.enhancementLevel}` : ''} (${e.rarity})`).join('\n')
      : 'No equipment equipped.';

  const classLabel = char.advancedClass ? `${char.className} -> **${char.advancedClass}**` : char.className;

  return {
    ok: true,
    command: 'profile',
    embed: {
      title: `${char.name} — ${char.title}`,
      description: `${char.race} · ${classLabel}\n*${char.background}*`,
      color: 0xf59e0b,
      thumbnail: getPortraitUrl(char.portraitKey),
      fields: [
        { name: 'Level & XP', value: `Lv. **${char.level}** (${char.xp} / ${nextXp} XP)`, inline: true },
        { name: 'Combat Power', value: `**${derived.combatPower.toLocaleString()}** CP`, inline: true },
        { name: 'Gold & Rep', value: `${char.gold.toLocaleString()} G · ${char.reputation} Rep`, inline: true },
        { name: 'HP / MP', value: `${char.hp}/${derived.maxHp} HP · ${char.mp}/${derived.maxMp} MP`, inline: true },
        { name: 'ATK / MATK / DEF', value: `${derived.attackPower} / ${derived.magicPower} / ${derived.defense}`, inline: true },
        { name: 'Region', value: char.currentRegion, inline: true },
        { name: 'Guild & Party', value: `Guild: ${guildName}\nParty: ${partyText}`, inline: true },
        { name: 'Arena & Tower', value: `PvP: ${char.pvpRating} (${char.pvpWins}W/${char.pvpLosses}L)\nTower Floor: ${char.towerFloor}`, inline: true },
        { name: 'Equipped Gear', value: eqSummary, inline: false },
      ],
      footer: `Unspent Points: ${char.statPoints} Stat · ${char.skillPoints} Skill`,
    },
    buttons: [
      { id: 'btn_stats', label: 'Allocate Stats', style: 'primary', command: 'stats' },
      { id: 'btn_inv', label: 'Inventory', style: 'secondary', command: 'inventory' },
      { id: 'btn_battle', label: 'Battle', style: 'success', command: 'battle' },
      { id: 'btn_rest', label: 'Rest (Full HP/MP)', style: 'secondary', command: 'character', args: { action: 'rest' } },
    ],
    data: { character: char, derived, equipped, nextXp },
  };
}

export async function handleStats(
  identity: PlayerIdentity,
  args: Record<string, unknown>
): Promise<CommandResponse> {
  const existing = await findPlayerCharacter(identity);
  if (!existing) return noCharResponse('stats');

  const statArg = typeof args.stat === 'string' ? args.stat.toLowerCase() : '';
  const amount = Math.max(1, Math.min(25, Number(args.amount || 1)));
  const validMap: Record<string, 'strength' | 'intelligence' | 'agility' | 'vitality' | 'dexterity'> = {
    str: 'strength',
    strength: 'strength',
    int: 'intelligence',
    intelligence: 'intelligence',
    agi: 'agility',
    agility: 'agility',
    vit: 'vitality',
    vitality: 'vitality',
    dex: 'dexterity',
    dexterity: 'dexterity',
  };

  let notice = '';
  if (statArg && validMap[statArg]) {
    const col = validMap[statArg];
    const result = await db.transaction(async (tx) => {
      const [c] = await tx.select().from(characters).where(eq(characters.id, existing.id)).limit(1);
      if (!c || c.statPoints < amount) return { ok: false, left: c?.statPoints ?? 0 };
      const updatePayload: Record<string, unknown> = {
        statPoints: c.statPoints - amount,
        [col]: c[col] + amount,
        updatedAt: new Date(),
      };
      if (col === 'vitality') {
        updatePayload.maxHp = c.maxHp + amount * 6;
        updatePayload.hp = c.hp + amount * 6;
      }
      if (col === 'intelligence') {
        updatePayload.maxMp = c.maxMp + amount * 4;
        updatePayload.mp = c.mp + amount * 4;
      }
      await tx.update(characters).set(updatePayload).where(eq(characters.id, c.id));
      return { ok: true, left: c.statPoints - amount };
    });

    notice = result.ok
      ? `Allocated **+${amount} ${col.toUpperCase()}**. (${result.left} stat points remaining)\n\n`
      : `Not enough unspent Stat Points (available: ${result.left}).\n\n`;
  }

  const bundle = await getCharacterBundle(existing.id);
  if (!bundle) return noCharResponse('stats');
  const { char, derived } = bundle;

  return {
    ok: true,
    command: 'stats',
    embed: {
      title: `${char.name} — Attributes & Stat Distribution`,
      description: `${notice}Unspent Stat Points: **${char.statPoints}**`,
      color: 0x3b82f6,
      thumbnail: getPortraitUrl(char.portraitKey),
      fields: [
        { name: 'Strength (STR)', value: `${char.strength} (Eff: ${derived.strength})`, inline: true },
        { name: 'Intelligence (INT)', value: `${char.intelligence} (Eff: ${derived.intelligence})`, inline: true },
        { name: 'Agility (AGI)', value: `${char.agility} (Eff: ${derived.agility})`, inline: true },
        { name: 'Vitality (VIT)', value: `${char.vitality} (Eff: ${derived.vitality})`, inline: true },
        { name: 'Dexterity (DEX)', value: `${char.dexterity} (Eff: ${derived.dexterity})`, inline: true },
        { name: 'Defense (DEF)', value: `${derived.defense}`, inline: true },
        { name: 'Crit Rate / DMG', value: `${derived.critRate}% / ${derived.critDamage}%`, inline: true },
        { name: 'Attack Speed / Dodge', value: `${derived.attackSpeed} / ${derived.dodgeRate}%`, inline: true },
        { name: 'Physical / Magic Power', value: `${derived.attackPower} / ${derived.magicPower}`, inline: true },
      ],
    },
    buttons: [
      { id: 'stat_str', label: '+1 STR', style: 'primary', disabled: char.statPoints < 1, command: 'stats', args: { stat: 'strength', amount: 1 } },
      { id: 'stat_int', label: '+1 INT', style: 'primary', disabled: char.statPoints < 1, command: 'stats', args: { stat: 'intelligence', amount: 1 } },
      { id: 'stat_agi', label: '+1 AGI', style: 'primary', disabled: char.statPoints < 1, command: 'stats', args: { stat: 'agility', amount: 1 } },
      { id: 'stat_vit', label: '+1 VIT', style: 'primary', disabled: char.statPoints < 1, command: 'stats', args: { stat: 'vitality', amount: 1 } },
      { id: 'stat_dex', label: '+1 DEX', style: 'primary', disabled: char.statPoints < 1, command: 'stats', args: { stat: 'dexterity', amount: 1 } },
    ],
    data: { char, derived },
  };
}

export async function handleSkills(
  identity: PlayerIdentity,
  args: Record<string, unknown>
): Promise<CommandResponse> {
  const existing = await findPlayerCharacter(identity);
  if (!existing) return noCharResponse('skills');

  const upgradeId = typeof args.upgradeSkillId === 'string' ? args.upgradeSkillId : '';
  const classDef = GAME_CLASSES[existing.className] || GAME_CLASSES.Swordsman;
  let notice = '';

  if (upgradeId) {
    const skill = classDef.skills.find((s) => s.id === upgradeId);
    if (skill) {
      const res = await db.transaction(async (tx) => {
        const [c] = await tx.select().from(characters).where(eq(characters.id, existing.id)).limit(1);
        if (!c || c.skillPoints < 1) return false;
        const mastery = { ...(c.skillMastery || {}) };
        mastery[upgradeId] = (mastery[upgradeId] || 1) + 1;
        await tx
          .update(characters)
          .set({ skillPoints: c.skillPoints - 1, skillMastery: mastery, updatedAt: new Date() })
          .where(eq(characters.id, c.id));
        return mastery[upgradeId];
      });
      notice = res
        ? `Upgraded **${skill.name}** to Mastery Rank **${res}**!\n\n`
        : 'Not enough Skill Points (earn 1 every 2 levels).\n\n';
    }
  }

  const [char] = await db.select().from(characters).where(eq(characters.id, existing.id)).limit(1);
  const mastery = char.skillMastery || {};

  return {
    ok: true,
    command: 'skills',
    embed: {
      title: `${char.name} — ${char.className} Skills & Passives`,
      description: `${notice}Unspent Skill Points: **${char.skillPoints}** · Evolution: **${classDef.evolutionName}** (Lv.${classDef.evolutionReqLevel})`,
      color: 0x8b5cf6,
      fields: [
        ...classDef.passives.map((p) => ({
          name: `Passive: ${p.name}`,
          value: p.description,
          inline: true,
        })),
        ...classDef.skills.map((s) => {
          const rank = mastery[s.id] || 1;
          const locked = char.level < s.unlockLevel;
          return {
            name: `${s.name} [Rank ${rank}] ${locked ? `(Unlocks Lv.${s.unlockLevel})` : ''}`,
            value: `Element: ${s.element} · MP: ${s.mpCost} · CD: ${s.cooldown}T · Mult: ${s.multiplier}x\n${s.description}`,
            inline: false,
          };
        }),
      ],
    },
    buttons: classDef.skills.map((s) => ({
      id: `upg_${s.id}`,
      label: `Master ${s.name}`,
      style: 'primary',
      disabled: char.skillPoints < 1 || char.level < s.unlockLevel,
      command: 'skills',
      args: { upgradeSkillId: s.id },
    })),
  };
}

export async function handleCharacter(
  identity: PlayerIdentity,
  args: Record<string, unknown>
): Promise<CommandResponse> {
  const existing = await findPlayerCharacter(identity);
  if (!existing) return noCharResponse('character');

  if (args.action === 'rest') {
    const bundle = await getCharacterBundle(existing.id);
    if (!bundle) return noCharResponse('character');
    await db
      .update(characters)
      .set({ hp: bundle.derived.maxHp, mp: bundle.derived.maxMp, updatedAt: new Date() })
      .where(eq(characters.id, existing.id));
    return {
      ok: true,
      command: 'character',
      embed: {
        title: `${existing.name} Rested at Sanctuary`,
        description: `HP restored to **${bundle.derived.maxHp}** and MP restored to **${bundle.derived.maxMp}**.`,
        color: 0x16a34a,
      },
      buttons: [{ id: 'btn_back_prof', label: 'View Profile', style: 'primary', command: 'profile' }],
    };
  }

  if (typeof args.switchClass === 'string' && GAME_CLASSES[args.switchClass]) {
    const target = args.switchClass;
    const isHiddenUnlocked = (existing.unlockedHiddenClasses || []).includes(target);
    if (GAME_CLASSES[target].isHidden && !isHiddenUnlocked) {
      return {
        ok: false,
        command: 'character',
        embed: {
          title: 'Hidden Class Locked',
          description: `Unlock **${target}** first: ${GAME_CLASSES[target].unlockHint}`,
          color: 0xdc2626,
        },
      };
    }

    const newDef = GAME_CLASSES[target];
    await db
      .update(characters)
      .set({
        className: target,
        advancedClass: existing.level >= newDef.evolutionReqLevel ? newDef.evolutionName : null,
        portraitKey: newDef.portraitKey,
        updatedAt: new Date(),
      })
      .where(eq(characters.id, existing.id));

    return {
      ok: true,
      command: 'character',
      embed: {
        title: `Class Changed: ${target}`,
        description: `${existing.name} now walks the path of **${target}**!`,
        color: 0xf59e0b,
        thumbnail: getPortraitUrl(newDef.portraitKey),
      },
    };
  }

  return handleProfile(identity);
}

export async function handleHelp(): Promise<CommandResponse> {
  return {
    ok: true,
    command: 'help',
    embed: {
      title: 'Aetheria Chronicles — Slash Command Codex',
      description: 'Every command works inside Discord via Slash Commands and inside the Realm Console.',
      color: 0x3b82f6,
      fields: [
        { name: 'Character & Progression', value: '`/start` `/profile` `/character` `/stats` `/skills` `/inventory` `/equip` `/unequip`', inline: false },
        { name: 'World, Combat & Dungeons', value: '`/explore` `/battle` `/dungeon` `/quest`', inline: false },
        { name: 'Economy & Crafting', value: '`/shop` `/craft` `/market` `/trade`', inline: false },
        { name: 'Multiplayer & PvP', value: '`/guild` `/party` `/pvp` `/leaderboard`', inline: false },
      ],
      footer: 'Database persistence powered by Cloud SQL PostgreSQL with atomic economy transactions.',
    },
  };
}
