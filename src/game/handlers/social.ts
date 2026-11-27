import { and, desc, eq, ne } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import { characters, CombatEnemyState, guilds, parties, questProgress } from '../../db/schema.ts';
import { resolveCombatTurn, createPlayerCombatState } from '../combatEngine.ts';
import { GAME_CLASSES } from '../data/classes.ts';
import { QUESTS } from '../data/quests.ts';
import {
  addMaterial,
  advanceQuests,
  awardXpAndCheckLevel,
  findPlayerCharacter,
  getCharacterBundle,
  PlayerIdentity,
} from '../helpers.ts';
import { CommandResponse } from '../types.ts';

function noChar(cmd: string): CommandResponse {
  return {
    ok: false,
    command: cmd,
    embed: { title: 'No Character', description: 'Create your character with `/start` first.', color: 0xd97706 },
  };
}

export async function handleQuest(
  identity: PlayerIdentity,
  args: Record<string, unknown>
): Promise<CommandResponse> {
  const existing = await findPlayerCharacter(identity);
  if (!existing) return noChar('quest');

  const claimKey = typeof args.claimKey === 'string' ? args.claimKey : '';
  const acceptKey = typeof args.acceptKey === 'string' ? args.acceptKey : '';

  if (acceptKey) {
    const def = QUESTS.find((q) => q.key === acceptKey);
    if (!def) {
      return { ok: false, command: 'quest', embed: { title: 'Unknown Quest', description: 'Quest not found.', color: 0xdc2626 } };
    }
    const existingRow = await db
      .select()
      .from(questProgress)
      .where(and(eq(questProgress.characterId, existing.id), eq(questProgress.questKey, acceptKey)))
      .limit(1);

    if (!existingRow[0]) {
      const initProg =
        def.objectiveType === 'level'
          ? existing.level
          : def.objectiveType === 'tower'
            ? existing.towerFloor
            : 0;
      await db.insert(questProgress).values({
        characterId: existing.id,
        questKey: def.key,
        category: def.category,
        status: initProg >= def.target ? 'Completed' : 'Active',
        progress: Math.min(def.target, initProg),
        target: def.target,
      });
    }
  }

  let claimMsg = '';
  if (claimKey) {
    const res = await db.transaction(async (tx) => {
      const [row] = await tx
        .select()
        .from(questProgress)
        .where(
          and(
            eq(questProgress.characterId, existing.id),
            eq(questProgress.questKey, claimKey),
            eq(questProgress.status, 'Completed')
          )
        )
        .limit(1);
      if (!row) return { ok: false, msg: 'Quest is not ready to claim.' };
      const def = QUESTS.find((q) => q.key === claimKey);
      if (!def) return { ok: false, msg: 'Quest definition missing.' };

      await tx.update(questProgress).set({ status: 'Claimed', updatedAt: new Date() }).where(eq(questProgress.id, row.id));
      const lvl = await awardXpAndCheckLevel(tx, existing.id, def.rewardXp, def.rewardGold, def.rewardRep);

      if (def.rewardTitle) {
        await tx.update(characters).set({ title: def.rewardTitle }).where(eq(characters.id, existing.id));
      }
      if (def.rewardMaterial) {
        await addMaterial(
          tx,
          existing.id,
          def.rewardMaterial.itemKey,
          def.rewardMaterial.name,
          'Material',
          def.rewardMaterial.rarity,
          def.rewardMaterial.quantity,
          def.rewardMaterial.description
        );
      }

      return {
        ok: true,
        msg: `Claimed **${def.title}**: +${def.rewardXp} XP, +${def.rewardGold} Gold, +${def.rewardRep} Rep${
          lvl.leveledUp ? ` (Leveled Up to Lv.${lvl.newLevel}!)` : ''
        }`,
      };
    });
    claimMsg = `${res.msg}\n\n`;
  }

  const rows = await db.select().from(questProgress).where(eq(questProgress.characterId, existing.id));
  const trackedKeys = new Set(rows.map((r) => r.questKey));
  const available = QUESTS.filter((q) => !trackedKeys.has(q.key) && existing.level >= q.minLevel);

  const claimable = rows.filter((r) => r.status === 'Completed');

  return {
    ok: true,
    command: 'quest',
    embed: {
      title: `${existing.name} — Quest Journal`,
      description: `${claimMsg}Track Main Storyline, Daily, Weekly, Class, Hidden, Legendary & Achievement quests.`,
      color: 0x10b981,
      fields: [
        ...rows.slice(0, 8).map((r) => {
          const def = QUESTS.find((q) => q.key === r.questKey);
          return {
            name: `[${r.category}] ${def?.title || r.questKey} — ${r.status}`,
            value: `Progress: **${r.progress}/${r.target}** · Rewards: ${def?.rewardXp ?? 0} XP, ${def?.rewardGold ?? 0} G`,
            inline: false,
          };
        }),
        ...(available.length > 0
          ? [
              {
                name: 'Available Quests to Accept',
                value: available.map((a) => `• [${a.category}] **${a.title}** (Lv.${a.minLevel}+)`).join('\n'),
                inline: false,
              },
            ]
          : []),
      ],
    },
    buttons: claimable.slice(0, 4).map((c) => {
      const def = QUESTS.find((q) => q.key === c.questKey);
      return {
        id: `qst_claim_${c.questKey}`,
        label: `Claim: ${def?.title.slice(0, 22) || c.questKey}`,
        style: 'success',
        command: 'quest',
        args: { claimKey: c.questKey },
      };
    }),
    selectMenu:
      available.length > 0
        ? {
            id: 'sel_accept_quest',
            placeholder: 'Accept an available quest...',
            command: 'quest',
            argKey: 'acceptKey',
            options: available.map((a) => ({
              label: `[${a.category}] ${a.title}`,
              value: a.key,
              description: `${a.rewardXp} XP · ${a.rewardGold} G`,
            })),
          }
        : undefined,
    data: { rows, available },
  };
}

export async function handleGuild(
  identity: PlayerIdentity,
  args: Record<string, unknown>
): Promise<CommandResponse> {
  const existing = await findPlayerCharacter(identity);
  if (!existing) return noChar('guild');

  const action = typeof args.action === 'string' ? args.action : '';

  if (action === 'create') {
    const name = typeof args.name === 'string' ? args.name.trim() : '';
    const tag = typeof args.tag === 'string' ? args.tag.trim().toUpperCase().slice(0, 5) : '';
    const description =
      typeof args.description === 'string' && args.description.trim()
        ? args.description.trim()
        : 'An honorable adventurer guild of Aetheria.';

    if (existing.guildId) {
      return { ok: false, command: 'guild', embed: { title: 'Already in a Guild', description: 'Leave your current guild first.', color: 0xdc2626 } };
    }
    if (!name || !tag || existing.gold < 500) {
      return {
        ok: false,
        command: 'guild',
        embed: {
          title: 'Guild Creation Requirements',
          description: 'Creating a Guild requires a unique Name, 2–5 letter Tag, and **500 Gold**.',
          color: 0xd97706,
        },
      };
    }

    const created = await db.transaction(async (tx) => {
      await tx.update(characters).set({ gold: existing.gold - 500 }).where(eq(characters.id, existing.id));
      const [g] = await tx
        .insert(guilds)
        .values({ name, tag, description, leaderCharId: existing.id })
        .returning();
      await tx
        .update(characters)
        .set({ guildId: g.id, guildRole: 'Leader' })
        .where(eq(characters.id, existing.id));
      return g;
    });

    return {
      ok: true,
      command: 'guild',
      embed: {
        title: `Guild Founded: [${created.tag}] ${created.name}`,
        description: created.description,
        color: 0xf59e0b,
      },
    };
  }

  if (action === 'join' && args.guildId) {
    const guildId = Number(args.guildId);
    const [g] = await db.select().from(guilds).where(eq(guilds.id, guildId)).limit(1);
    if (!g) return { ok: false, command: 'guild', embed: { title: 'Guild Not Found', description: 'Invalid guild ID.', color: 0xdc2626 } };

    await db.update(characters).set({ guildId: g.id, guildRole: 'Member' }).where(eq(characters.id, existing.id));
    return {
      ok: true,
      command: 'guild',
      embed: { title: `Joined [${g.tag}] ${g.name}`, description: 'Welcome to your new guild hall!', color: 0x16a34a },
    };
  }

  if (action === 'donate' && existing.guildId) {
    const amount = Math.max(50, Number(args.amount || 100));
    if (existing.gold < amount) {
      return { ok: false, command: 'guild', embed: { title: 'Insufficient Gold', description: `Need ${amount} Gold.`, color: 0xdc2626 } };
    }
    await db.transaction(async (tx) => {
      await tx.update(characters).set({ gold: existing.gold - amount }).where(eq(characters.id, existing.id));
      const [g] = await tx.select().from(guilds).where(eq(guilds.id, existing.guildId!)).limit(1);
      if (g) {
        const nextXp = g.xp + Math.round(amount * 0.5);
        const nextLvl = nextXp >= g.level * 500 ? g.level + 1 : g.level;
        await tx
          .update(guilds)
          .set({
            treasuryGold: g.treasuryGold + amount,
            xp: nextXp,
            level: nextLvl,
            reputation: g.reputation + 15,
          })
          .where(eq(guilds.id, g.id));
      }
    });
  }

  if (action === 'leave' && existing.guildId) {
    await db.update(characters).set({ guildId: null, guildRole: null }).where(eq(characters.id, existing.id));
    return {
      ok: true,
      command: 'guild',
      embed: { title: 'Left Guild', description: 'You have departed from your guild.', color: 0x3b82f6 },
    };
  }

  if (existing.guildId) {
    const [g] = await db.select().from(guilds).where(eq(guilds.id, existing.guildId)).limit(1);
    const members = await db.select().from(characters).where(eq(characters.guildId, existing.guildId));
    if (g) {
      return {
        ok: true,
        command: 'guild',
        embed: {
          title: `[${g.tag}] ${g.name} — Level ${g.level} Guild`,
          description: g.description,
          color: 0xf59e0b,
          fields: [
            { name: 'Treasury & Rep', value: `${g.treasuryGold.toLocaleString()} G · ${g.reputation} Rep · ${g.warWins} War Wins`, inline: true },
            { name: 'Guild XP', value: `${g.xp} / ${g.level * 500} XP`, inline: true },
            { name: `Members (${members.length})`, value: members.map((m) => `• ${m.name} (Lv.${m.level} ${m.className}) — ${m.guildRole}`).join('\n'), inline: false },
          ],
        },
        buttons: [
          { id: 'gld_don', label: 'Donate 100G', style: 'primary', command: 'guild', args: { action: 'donate', amount: 100 } },
          { id: 'gld_raid', label: 'Guild Dungeon', style: 'success', command: 'dungeon', args: { dungeonKey: 'sun_tomb', difficulty: 'Normal' } },
          { id: 'gld_leave', label: 'Leave Guild', style: 'danger', command: 'guild', args: { action: 'leave' } },
        ],
        data: { guild: g, members },
      };
    }
  }

  const allGuilds = await db.select().from(guilds).orderBy(desc(guilds.reputation)).limit(10);
  return {
    ok: true,
    command: 'guild',
    embed: {
      title: 'Aetheria Guild Registry',
      description: 'Join an existing guild or found your own for **500 Gold**.',
      color: 0xf59e0b,
      fields:
        allGuilds.length > 0
          ? allGuilds.map((g) => ({
              name: `[${g.tag}] ${g.name} (Lv.${g.level})`,
              value: `Rep: ${g.reputation} · War Wins: ${g.warWins} · ${g.description}`,
              inline: false,
            }))
          : [{ name: 'No Guilds Founded Yet', value: 'Be the first to establish a legendary guild!', inline: false }],
    },
    selectMenu:
      allGuilds.length > 0
        ? {
            id: 'sel_join_guild',
            placeholder: 'Select a Guild to join...',
            command: 'guild',
            argKey: 'guildId',
            options: allGuilds.map((g) => ({ label: `[${g.tag}] ${g.name}`, value: String(g.id), description: `Lv.${g.level} · ${g.reputation} Rep` })),
          }
        : undefined,
    data: { guilds: allGuilds },
  };
}

export async function handleParty(
  identity: PlayerIdentity,
  args: Record<string, unknown>
): Promise<CommandResponse> {
  const existing = await findPlayerCharacter(identity);
  if (!existing) return noChar('party');

  const action = typeof args.action === 'string' ? args.action : '';

  if (action === 'create') {
    const name = typeof args.name === 'string' && args.name.trim() ? args.name.trim() : `${existing.name}'s Squad`;
    const created = await db.transaction(async (tx) => {
      const [p] = await tx
        .insert(parties)
        .values({ name, leaderCharId: existing.id, region: existing.currentRegion, memberIds: [existing.id] })
        .returning();
      await tx.update(characters).set({ partyId: p.id }).where(eq(characters.id, existing.id));
      return p;
    });
    return {
      ok: true,
      command: 'party',
      embed: { title: `Party Formed: ${created.name}`, description: 'Members gain +6% ATK/MATK/DEF per ally!', color: 0x3b82f6 },
    };
  }

  if (action === 'join' && args.partyId) {
    const pid = Number(args.partyId);
    const [p] = await db.select().from(parties).where(eq(parties.id, pid)).limit(1);
    if (!p || p.memberIds.length >= 4) {
      return { ok: false, command: 'party', embed: { title: 'Party Full or Missing', description: 'Cannot join party.', color: 0xdc2626 } };
    }
    const nextMembers = Array.from(new Set([...p.memberIds, existing.id]));
    await db.transaction(async (tx) => {
      await tx.update(parties).set({ memberIds: nextMembers }).where(eq(parties.id, p.id));
      await tx.update(characters).set({ partyId: p.id }).where(eq(characters.id, existing.id));
    });
  }

  if (action === 'leave' && existing.partyId) {
    const [p] = await db.select().from(parties).where(eq(parties.id, existing.partyId)).limit(1);
    await db.update(characters).set({ partyId: null }).where(eq(characters.id, existing.id));
    if (p) {
      const next = p.memberIds.filter((id) => id !== existing.id);
      await db.update(parties).set({ memberIds: next }).where(eq(parties.id, p.id));
    }
    return { ok: true, command: 'party', embed: { title: 'Left Party', description: 'Returned to solo adventuring.', color: 0x3b82f6 } };
  }

  if (existing.partyId) {
    const [p] = await db.select().from(parties).where(eq(parties.id, existing.partyId)).limit(1);
    if (p) {
      const members = await db.select().from(characters).where(eq(characters.partyId, p.id));
      return {
        ok: true,
        command: 'party',
        embed: {
          title: `Party: ${p.name} (${members.length}/4)`,
          description: `Synergy Aura: **+${Math.min(18, (members.length - 1) * 6)}%** Combat Stats`,
          color: 0x3b82f6,
          fields: members.map((m) => ({
            name: `${m.name} (Lv.${m.level} ${m.className})`,
            value: `Region: ${m.currentRegion}`,
            inline: true,
          })),
        },
        buttons: [
          { id: 'pty_dng', label: 'Party Dungeon', style: 'success', command: 'dungeon', args: { dungeonKey: 'emerald_grove', difficulty: 'Normal' } },
          { id: 'pty_leave', label: 'Leave Party', style: 'danger', command: 'party', args: { action: 'leave' } },
        ],
      };
    }
  }

  const openParties = await db.select().from(parties).orderBy(desc(parties.createdAt)).limit(8);
  return {
    ok: true,
    command: 'party',
    embed: {
      title: 'Adventurer Party Finder',
      description: 'Form a 4-player squad to unlock Party Dungeons and stat synergy bonuses.',
      color: 0x3b82f6,
      fields:
        openParties.length > 0
          ? openParties.map((p) => ({ name: p.name, value: `Members: ${p.memberIds.length}/4 · Region: ${p.region}`, inline: true }))
          : [{ name: 'No Open Parties', value: 'Create a party to rally allies!', inline: false }],
    },
    buttons: [
      { id: 'pty_create', label: 'Form New Party', style: 'primary', command: 'party', args: { action: 'create' } },
    ],
  };
}

export async function handlePvp(
  identity: PlayerIdentity,
  args: Record<string, unknown>
): Promise<CommandResponse> {
  const existing = await findPlayerCharacter(identity);
  if (!existing) return noChar('pvp');

  const opponentId = Number(args.opponentId || 0);
  const rivals = await db
    .select()
    .from(characters)
    .where(ne(characters.id, existing.id))
    .orderBy(desc(characters.pvpRating))
    .limit(10);

  if (args.action === 'fight' || opponentId) {
    const opp =
      (opponentId ? rivals.find((r) => r.id === opponentId) : null) ||
      rivals[Math.floor(Math.random() * Math.max(1, rivals.length))];

    if (!opp) {
      return {
        ok: false,
        command: 'pvp',
        embed: {
          title: 'Colosseum Waiting for Challengers',
          description: 'No other player characters exist yet to duel. Create another hero or invite friends to Discord!',
          color: 0xd97706,
        },
      };
    }

    const myBundle = await getCharacterBundle(existing.id);
    const oppBundle = await getCharacterBundle(opp.id);
    if (!myBundle || !oppBundle) return noChar('pvp');

    let myState = createPlayerCombatState(myBundle.derived.maxHp, myBundle.derived.maxMp, myBundle.derived);
    let oppEnemy: CombatEnemyState = {
      id: `pvp_${opp.id}`,
      name: opp.name,
      title: `Lv.${opp.level} ${opp.className}`,
      level: opp.level,
      element: oppBundle.derived.weaponElement,
      isBoss: false,
      hp: oppBundle.derived.maxHp,
      maxHp: oppBundle.derived.maxHp,
      atk: Math.max(oppBundle.derived.attackPower, oppBundle.derived.magicPower),
      def: oppBundle.derived.defense,
      spd: oppBundle.derived.attackSpeed,
      phase: 1,
      intent: 'Ranked Duel',
      mechanics: [],
      buffs: [],
      debuffs: [],
    };

    const classDef = GAME_CLASSES[existing.className] || GAME_CLASSES.Swordsman;
    const duelLog: string[] = [`**Ranked Arena:** ${existing.name} vs ${opp.name}`];
    let outcome: 'Victory' | 'Defeat' = 'Victory';

    for (let t = 1; t <= 12; t++) {
      const readySkill = classDef.skills.find(
        (s) => existing.level >= s.unlockLevel && myState.mp >= s.mpCost && (myState.cooldowns[s.id] || 0) === 0
      );
      const res = resolveCombatTurn(
        existing.className,
        existing.level,
        existing.skillMastery || {},
        myBundle.derived,
        myState,
        oppEnemy,
        t,
        readySkill ? { action: 'skill', skillId: readySkill.id } : { action: 'attack' }
      );
      myState = res.playerState;
      oppEnemy = res.enemyState;
      duelLog.push(...res.logs.slice(0, 2));
      if (res.status === 'Victory') {
        outcome = 'Victory';
        break;
      }
      if (res.status === 'Defeat') {
        outcome = 'Defeat';
        break;
      }
      if (t === 12) {
        outcome = myState.hp / myState.maxHp >= oppEnemy.hp / oppEnemy.maxHp ? 'Victory' : 'Defeat';
      }
    }

    const delta = outcome === 'Victory' ? 24 : -16;
    await db.transaction(async (tx) => {
      await tx
        .update(characters)
        .set({
          pvpRating: Math.max(600, existing.pvpRating + delta),
          pvpWins: existing.pvpWins + (outcome === 'Victory' ? 1 : 0),
          pvpLosses: existing.pvpLosses + (outcome === 'Defeat' ? 1 : 0),
          gold: existing.gold + (outcome === 'Victory' ? 120 : 25),
        })
        .where(eq(characters.id, existing.id));
      await tx
        .update(characters)
        .set({
          pvpRating: Math.max(600, opp.pvpRating - delta),
          pvpWins: opp.pvpWins + (outcome === 'Defeat' ? 1 : 0),
          pvpLosses: opp.pvpLosses + (outcome === 'Victory' ? 1 : 0),
        })
        .where(eq(characters.id, opp.id));

      if (outcome === 'Victory') {
        await advanceQuests(tx, existing.id, 'pvp', 1);
      }
    });

    return {
      ok: true,
      command: 'pvp',
      embed: {
        title: outcome === 'Victory' ? `Arena Victory vs ${opp.name}!` : `Arena Defeat vs ${opp.name}`,
        description: `Rating: **${existing.pvpRating + delta}** (${delta >= 0 ? `+${delta}` : delta}) · Reward: **+${outcome === 'Victory' ? 120 : 25} Gold**`,
        color: outcome === 'Victory' ? 0x16a34a : 0xdc2626,
        fields: [{ name: 'Combat Highlights', value: duelLog.slice(-6).join('\n'), inline: false }],
      },
      buttons: [{ id: 'pvp_rematch', label: 'Find Next Match', style: 'primary', command: 'pvp', args: { action: 'fight' } }],
    };
  }

  return {
    ok: true,
    command: 'pvp',
    embed: {
      title: 'Grand Colosseum — Ranked PvP Arena',
      description: `Your Rating: **${existing.pvpRating}** (${existing.pvpWins}W / ${existing.pvpLosses}L)\nSelect an opponent or queue for ranked matchmaking.`,
      color: 0xe11d48,
      fields: rivals.slice(0, 6).map((r) => ({
        name: `${r.name} (Lv.${r.level} ${r.className})`,
        value: `Rating: **${r.pvpRating}** · ${r.pvpWins}W/${r.pvpLosses}L`,
        inline: true,
      })),
    },
    buttons: [{ id: 'pvp_queue', label: 'Enter Ranked Match', style: 'danger', command: 'pvp', args: { action: 'fight' } }],
    data: { rivals },
  };
}

export async function handleLeaderboard(args: Record<string, unknown>): Promise<CommandResponse> {
  const category = typeof args.category === 'string' ? args.category : 'level';

  const topChars =
    category === 'pvp'
      ? await db.select().from(characters).orderBy(desc(characters.pvpRating)).limit(10)
      : category === 'tower'
        ? await db.select().from(characters).orderBy(desc(characters.towerFloor)).limit(10)
        : await db.select().from(characters).orderBy(desc(characters.level), desc(characters.xp)).limit(10);

  const topGuilds = await db.select().from(guilds).orderBy(desc(guilds.reputation)).limit(5);

  return {
    ok: true,
    command: 'leaderboard',
    embed: {
      title: `Aetheria Global Rankings — ${category.toUpperCase()}`,
      description: 'Live persistent rankings across all adventurers and guilds.',
      color: 0xf59e0b,
      fields: [
        {
          name: 'Top Adventurers',
          value:
            topChars.length > 0
              ? topChars
                  .map(
                    (c, idx) =>
                      `**#${idx + 1}** ${c.name} — Lv.${c.level} ${c.advancedClass || c.className} · PvP ${c.pvpRating} · Tower Fl.${c.towerFloor}`
                  )
                  .join('\n')
              : 'No adventurers yet.',
          inline: false,
        },
        {
          name: 'Top Guilds',
          value:
            topGuilds.length > 0
              ? topGuilds.map((g, idx) => `**#${idx + 1}** [${g.tag}] ${g.name} — Lv.${g.level} · ${g.reputation} Rep`).join('\n')
              : 'No guilds founded yet.',
          inline: false,
        },
      ],
    },
    buttons: [
      { id: 'lb_lvl', label: 'By Level', style: 'primary', command: 'leaderboard', args: { category: 'level' } },
      { id: 'lb_pvp', label: 'By PvP Rating', style: 'danger', command: 'leaderboard', args: { category: 'pvp' } },
      { id: 'lb_twr', label: 'By Tower Floor', style: 'success', command: 'leaderboard', args: { category: 'tower' } },
    ],
    data: { topChars, topGuilds },
  };
}
