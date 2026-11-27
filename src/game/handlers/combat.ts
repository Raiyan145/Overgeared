import { and, eq } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import { characters, combatSessions, equipmentItems, guilds } from '../../db/schema.ts';
import { createEnemyState, createPlayerCombatState, resolveCombatTurn } from '../combatEngine.ts';
import { GAME_CLASSES } from '../data/classes.ts';
import { generateProceduralEquipment, RarityTier } from '../data/items.ts';
import { DUNGEONS, MonsterDef, REGIONS } from '../data/world.ts';
import {
  addMaterial,
  advanceQuests,
  awardXpAndCheckLevel,
  checkAndSetCooldown,
  consumeMaterial,
  findPlayerCharacter,
  getCharacterBundle,
  PlayerIdentity,
} from '../helpers.ts';
import { CommandResponse } from '../types.ts';

function buildBattleResponse(
  command: string,
  charName: string,
  className: string,
  charLevel: number,
  session: typeof combatSessions.$inferSelect,
  recentLogs: string[]
): CommandResponse {
  const p = session.playerState;
  const e = session.enemyState;
  const classDef = GAME_CLASSES[className] || GAME_CLASSES.Swordsman;

  const hpPct = Math.max(0, Math.round((p.hp / p.maxHp) * 100));
  const eHpPct = Math.max(0, Math.round((e.hp / e.maxHp) * 100));

  const statusFields = [
    {
      name: `${charName} (Lv.${charLevel} ${className})`,
      value: `HP: **${p.hp}/${p.maxHp}** (${hpPct}%)\nMP: **${p.mp}/${p.maxMp}** · Shield: **${p.shield}** · Combo: ${p.combo}`,
      inline: true,
    },
    {
      name: `${e.isBoss ? '[BOSS] ' : ''}${e.name} (Lv.${e.level})`,
      value: `HP: **${e.hp}/${e.maxHp}** (${eHpPct}%)\nElement: **${e.element}** · Phase ${e.phase}\nIntent: *${e.intent}*`,
      inline: true,
    },
    {
      name: `Turn ${session.turnNumber} · Wave ${session.waveIndex}/${session.totalWaves} (${session.difficulty})`,
      value: recentLogs.slice(-6).join('\n') || 'Battle begins!',
      inline: false,
    },
  ];

  const isBossDragon = e.id === 'ignis_vael';
  const buttons =
    session.status === 'Active'
      ? [
          { id: 'cbt_atk', label: 'Basic Attack', style: 'primary' as const, command: 'battle', args: { action: 'attack' } },
          ...classDef.skills
            .filter((s) => charLevel >= s.unlockLevel)
            .slice(0, 2)
            .map((s) => ({
              id: `cbt_sk_${s.id}`,
              label: `${s.name} (${s.mpCost} MP)`,
              style: 'success' as const,
              disabled: p.mp < s.mpCost || (p.cooldowns[s.id] || 0) > 0,
              command: 'battle',
              args: { action: 'skill', skillId: s.id },
            })),
          { id: 'cbt_grd', label: 'Guard', style: 'secondary' as const, command: 'battle', args: { action: 'guard' } },
          { id: 'cbt_hp', label: 'HP Potion', style: 'secondary' as const, command: 'battle', args: { action: 'potion_hp' } },
          { id: 'cbt_flee', label: 'Flee', style: 'danger' as const, command: 'battle', args: { action: 'flee' } },
        ]
      : [
          { id: 'cbt_again', label: 'Battle Again', style: 'primary' as const, command: 'battle' },
          { id: 'cbt_prof', label: 'Profile', style: 'secondary' as const, command: 'profile' },
        ];

  return {
    ok: true,
    command,
    embed: {
      title: `${session.mode}: ${e.name} — ${e.title}`,
      description: `Region: **${session.region}**`,
      color: session.status === 'Victory' ? 0x16a34a : session.status === 'Defeat' ? 0xdc2626 : 0xe11d48,
      image: isBossDragon ? '/src/assets/images/boss_crystal_dragon_1795757196313.jpg' : undefined,
      fields: statusFields,
      footer: session.status === 'Active' ? 'Select your next combat action below.' : `Outcome: ${session.status}`,
    },
    buttons,
    data: { session },
  };
}

export async function handleExplore(
  identity: PlayerIdentity,
  args: Record<string, unknown>
): Promise<CommandResponse> {
  const existing = await findPlayerCharacter(identity);
  if (!existing) {
    return {
      ok: false,
      command: 'explore',
      embed: { title: 'No Character', description: 'Use `/start` to create your adventurer first.', color: 0xd97706 },
    };
  }

  const targetRegion = typeof args.region === 'string' && REGIONS[args.region] ? args.region : '';
  if (targetRegion && targetRegion !== existing.currentRegion) {
    const regDef = REGIONS[targetRegion];
    if (existing.level < regDef.minLevel) {
      return {
        ok: false,
        command: 'explore',
        embed: {
          title: 'Region Too Dangerous',
          description: `**${targetRegion}** requires at least Level **${regDef.minLevel}** (you are Level ${existing.level}).`,
          color: 0xdc2626,
        },
      };
    }

    await db
      .update(characters)
      .set({ currentRegion: targetRegion, updatedAt: new Date() })
      .where(eq(characters.id, existing.id));

    return {
      ok: true,
      command: 'explore',
      embed: {
        title: `Traveled to ${targetRegion}`,
        description: `${regDef.description}\n\n**NPCs**: ${regDef.npcs.map((n) => `${n.name} (${n.role})`).join(', ')}`,
        color: 0x3b82f6,
        fields: [
          { name: 'Monsters', value: regDef.monsters.map((m) => `${m.name} (Lv.${m.level})`).join(' · '), inline: false },
          { name: 'Regional Boss', value: `**${regDef.boss.name}** — ${regDef.boss.title} (Lv.${regDef.boss.level})`, inline: false },
        ],
      },
      buttons: [
        { id: 'exp_gather', label: 'Gather Resources', style: 'primary', command: 'explore', args: { action: 'gather' } },
        { id: 'exp_hunt', label: 'Battle Monster', style: 'success', command: 'battle' },
        { id: 'exp_boss', label: 'Challenge Boss', style: 'danger', command: 'battle', args: { boss: true } },
      ],
      selectMenu: {
        id: 'sel_region',
        placeholder: 'Travel to another region...',
        command: 'explore',
        argKey: 'region',
        options: Object.values(REGIONS).map((r) => ({
          label: `${r.name} (Lv.${r.minLevel}+)`,
          value: r.name,
          description: `${r.element} Region`,
        })),
      },
    };
  }

  const regionDef = REGIONS[existing.currentRegion] || REGIONS['Starting Village'];

  if (args.action === 'gather') {
    const cd = await checkAndSetCooldown(existing.id, 'explore_gather', 5);
    if (cd > 0) {
      return {
        ok: false,
        command: 'explore',
        embed: {
          title: 'Stamina Recovering',
          description: `Please wait **${cd}s** before gathering again.`,
          color: 0xd97706,
        },
      };
    }

    const res = regionDef.resources[Math.floor(Math.random() * regionDef.resources.length)];
    const qty = 1 + Math.floor(Math.random() * 2);
    const goldFind = 15 + existing.level * 6;

    const result = await db.transaction(async (tx) => {
      await addMaterial(tx, existing.id, res.itemKey, res.name, 'Material', res.rarity, qty, res.description);
      const lvl = await awardXpAndCheckLevel(tx, existing.id, 18 + existing.level * 4, goldFind, 2);
      const completed = await advanceQuests(tx, existing.id, 'explore', 1);
      return { lvl, completed };
    });

    return {
      ok: true,
      command: 'explore',
      embed: {
        title: `Expedition in ${regionDef.name}`,
        description: `Gathered **${qty}x ${res.name}** (${res.rarity}) and discovered **${goldFind} Gold**!${
          result.completed.length ? `\n\nQuest Completed: **${result.completed.join(', ')}**` : ''
        }`,
        color: 0x16a34a,
        fields: [
          { name: 'Regional NPC', value: `**${regionDef.npcs[0]?.name}**: "${regionDef.npcs[0]?.dialogue}"`, inline: false },
        ],
      },
      buttons: [
        { id: 'exp_gather_again', label: 'Gather Again', style: 'primary', command: 'explore', args: { action: 'gather' } },
        { id: 'exp_battle', label: 'Hunt Monster', style: 'success', command: 'battle' },
        { id: 'exp_boss', label: 'Challenge Boss', style: 'danger', command: 'battle', args: { boss: true } },
      ],
      selectMenu: {
        id: 'sel_region',
        placeholder: 'Travel to another region...',
        command: 'explore',
        argKey: 'region',
        options: Object.values(REGIONS).map((r) => ({
          label: `${r.name} (Lv.${r.minLevel}+)`,
          value: r.name,
          description: `${r.element} Region`,
        })),
      },
    };
  }

  return {
    ok: true,
    command: 'explore',
    embed: {
      title: `World Map — ${regionDef.name}`,
      description: `${regionDef.description}\nElement Affinity: **${regionDef.element}** · Min Level: **${regionDef.minLevel}**`,
      color: 0x3b82f6,
      fields: [
        { name: 'Monsters', value: regionDef.monsters.map((m) => `${m.name} (Lv.${m.level})`).join(' · '), inline: false },
        { name: 'Regional Boss', value: `**${regionDef.boss.name}** (${regionDef.boss.title})`, inline: true },
        { name: 'Gatherables', value: regionDef.resources.map((r) => r.name).join(', '), inline: true },
      ],
    },
    buttons: [
      { id: 'exp_gather', label: 'Gather Resources', style: 'primary', command: 'explore', args: { action: 'gather' } },
      { id: 'exp_battle', label: 'Hunt Monster', style: 'success', command: 'battle' },
      { id: 'exp_boss', label: 'Challenge Boss', style: 'danger', command: 'battle', args: { boss: true } },
    ],
    selectMenu: {
      id: 'sel_region',
      placeholder: 'Travel to another region...',
      command: 'explore',
      argKey: 'region',
      options: Object.values(REGIONS).map((r) => ({
        label: `${r.name} (Lv.${r.minLevel}+)`,
        value: r.name,
        description: `${r.element} Region`,
      })),
    },
  };
}

export async function handleBattle(
  identity: PlayerIdentity,
  args: Record<string, unknown>
): Promise<CommandResponse> {
  const existing = await findPlayerCharacter(identity);
  if (!existing) {
    return {
      ok: false,
      command: 'battle',
      embed: { title: 'No Character', description: 'Use `/start` to create a character first.', color: 0xd97706 },
    };
  }

  const bundle = await getCharacterBundle(existing.id);
  if (!bundle) {
    return { ok: false, command: 'battle', embed: { title: 'Error', description: 'Character load failed.', color: 0xdc2626 } };
  }

  const activeRows = await db
    .select()
    .from(combatSessions)
    .where(and(eq(combatSessions.characterId, existing.id), eq(combatSessions.status, 'Active')))
    .limit(1);

  let session = activeRows[0];

  if (!session) {
    const regionDef = REGIONS[existing.currentRegion] || REGIONS['Starting Village'];
    const useBoss = Boolean(args.boss);
    const monster: MonsterDef = useBoss
      ? regionDef.boss
      : regionDef.monsters[Math.floor(Math.random() * regionDef.monsters.length)];

    const pState = createPlayerCombatState(existing.hp, existing.mp, bundle.derived);
    const eState = createEnemyState(monster, 'Normal', 1);

    const [created] = await db
      .insert(combatSessions)
      .values({
        characterId: existing.id,
        mode: useBoss ? 'Boss Battle' : 'Hunt',
        region: regionDef.name,
        difficulty: 'Normal',
        waveIndex: 1,
        totalWaves: 1,
        turnNumber: 1,
        status: 'Active',
        playerState: pState,
        enemyState: eState,
        combatLog: [`Encountered **${eState.name}** (${eState.title})!`],
      })
      .returning();

    return buildBattleResponse('battle', existing.name, existing.className, existing.level, created, created.combatLog);
  }

  const action = (typeof args.action === 'string' ? args.action : '') as
    | 'attack'
    | 'skill'
    | 'guard'
    | 'potion_hp'
    | 'potion_mp'
    | 'flee'
    | '';

  if (!action) {
    return buildBattleResponse('battle', existing.name, existing.className, existing.level, session, session.combatLog);
  }

  if (action === 'potion_hp' || action === 'potion_mp') {
    const itemKey = action === 'potion_hp' ? 'hp_potion' : 'mp_potion';
    const okPotion = await consumeMaterial(db, existing.id, itemKey, 1);
    if (!okPotion) {
      return buildBattleResponse('battle', existing.name, existing.className, existing.level, session, [
        ...session.combatLog,
        `Out of **${action === 'potion_hp' ? 'Crimson Health Vials' : 'Azure Mana Elixirs'}**! Buy more via /shop.`,
      ]);
    }
  }

  const turnRes = resolveCombatTurn(
    existing.className,
    existing.level,
    existing.skillMastery || {},
    bundle.derived,
    session.playerState,
    session.enemyState,
    session.turnNumber,
    { action, skillId: typeof args.skillId === 'string' ? args.skillId : undefined }
  );

  // Handle Multi-Wave Dungeon progression on Victory
  if (turnRes.status === 'Victory' && session.waveIndex < session.totalWaves) {
    const nextWave = session.waveIndex + 1;
    const regDef = REGIONS[session.region] || REGIONS['Starting Village'];
    const isBossWave = nextWave === session.totalWaves;
    const monster = isBossWave
      ? regDef.boss
      : regDef.monsters[Math.floor(Math.random() * regDef.monsters.length)];

    const nextEnemy = createEnemyState(
      monster,
      (session.difficulty as 'Normal' | 'Hard' | 'Nightmare' | 'Mythic') || 'Normal',
      session.mode === 'Endless Tower' ? 1 + existing.towerFloor * 0.08 : 1
    );
    const updatedLogs = [
      ...turnRes.logs,
      `Advancing to **Wave ${nextWave}/${session.totalWaves}**: **${nextEnemy.name}** appears!`,
    ];

    const [updated] = await db
      .update(combatSessions)
      .set({
        waveIndex: nextWave,
        turnNumber: turnRes.turnNumber,
        playerState: turnRes.playerState,
        enemyState: nextEnemy,
        combatLog: updatedLogs.slice(-12),
        updatedAt: new Date(),
      })
      .where(eq(combatSessions.id, session.id))
      .returning();

    return buildBattleResponse('battle', existing.name, existing.className, existing.level, updated, updated.combatLog);
  }

  // Final Victory / Defeat / Fled persistence inside DB transaction
  const rewardNotes: string[] = [];
  await db.transaction(async (tx) => {
    await tx
      .update(combatSessions)
      .set({
        status: turnRes.status,
        turnNumber: turnRes.turnNumber,
        playerState: turnRes.playerState,
        enemyState: turnRes.enemyState,
        combatLog: [...session.combatLog, ...turnRes.logs].slice(-14),
        updatedAt: new Date(),
      })
      .where(eq(combatSessions.id, session.id));

    if (turnRes.status === 'Victory') {
      const regDef = REGIONS[session.region] || REGIONS['Starting Village'];
      const diffMult =
        session.difficulty === 'Mythic' ? 2.5 : session.difficulty === 'Nightmare' ? 1.85 : session.difficulty === 'Hard' ? 1.35 : 1.0;

      const baseXp = turnRes.enemyState.isBoss ? regDef.boss.xpReward : 45 + turnRes.enemyState.level * 18;
      const baseGold = turnRes.enemyState.isBoss ? regDef.boss.goldReward : 30 + turnRes.enemyState.level * 14;
      const xpGain = Math.round(baseXp * diffMult * session.totalWaves);
      const goldGain = Math.round(baseGold * diffMult * session.totalWaves);
      const repGain = turnRes.enemyState.isBoss ? 25 : 4;

      const lvlInfo = await awardXpAndCheckLevel(tx, existing.id, xpGain, goldGain, repGain);
      rewardNotes.push(`Rewards: **+${xpGain} XP**, **+${goldGain} Gold**, **+${repGain} Rep**`);
      if (lvlInfo.leveledUp) rewardNotes.push(`**LEVEL UP!** Reached Level **${lvlInfo.newLevel}** (+5 Stat Points)!`);
      if (lvlInfo.unlockedEvolution) rewardNotes.push(`**CLASS EVOLUTION!** Awakened as **${lvlInfo.advancedClass}**!`);

      // Update kills, tower floor, hidden class unlocks
      const hiddenUnlocked = [...(existing.unlockedHiddenClasses || [])];
      if (turnRes.enemyState.id === 'ignis_vael' && !hiddenUnlocked.includes('Dragonheart')) {
        hiddenUnlocked.push('Dragonheart');
        rewardNotes.push('**HIDDEN CLASS UNLOCKED:** `Dragonheart`! Switch anytime via `/character`.');
      }
      if (turnRes.enemyState.id === 'void_sentinel' && !hiddenUnlocked.includes('Voidblade')) {
        hiddenUnlocked.push('Voidblade');
        rewardNotes.push('**HIDDEN CLASS UNLOCKED:** `Voidblade`! Switch anytime via `/character`.');
      }

      const nextTowerFloor =
        session.mode === 'Endless Tower' ? existing.towerFloor + 1 : existing.towerFloor;
      if (nextTowerFloor >= 10 && !hiddenUnlocked.includes('Voidblade')) {
        hiddenUnlocked.push('Voidblade');
        rewardNotes.push('**HIDDEN CLASS UNLOCKED:** `Voidblade` from Endless Tower Floor 10!');
      }

      await tx
        .update(characters)
        .set({
          hp: Math.max(1, turnRes.playerState.hp),
          mp: Math.max(0, turnRes.playerState.mp),
          killsCount: existing.killsCount + session.totalWaves,
          bossesSlain: existing.bossesSlain + (turnRes.enemyState.isBoss ? 1 : 0),
          towerFloor: nextTowerFloor,
          unlockedHiddenClasses: hiddenUnlocked,
          updatedAt: new Date(),
        })
        .where(eq(characters.id, existing.id));

      // Guild XP contribution on Guild Dungeon
      if (session.mode === 'Guild' && existing.guildId) {
        const [g] = await tx.select().from(guilds).where(eq(guilds.id, existing.guildId)).limit(1);
        if (g) {
          await tx
            .update(guilds)
            .set({
              xp: g.xp + 120,
              reputation: g.reputation + 40,
              treasuryGold: g.treasuryGold + Math.round(goldGain * 0.4),
            })
            .where(eq(guilds.id, g.id));
          rewardNotes.push('Contributed **+120 Guild XP** & treasury gold!');
        }
      }

      // Equipment Drop Roll
      const dropChance = turnRes.enemyState.isBoss ? 1.0 : 0.45;
      if (Math.random() < dropChance) {
        const forcedRarity: RarityTier | undefined =
          session.difficulty === 'Mythic'
            ? 'Legendary'
            : turnRes.enemyState.isBoss
              ? 'Rare'
              : undefined;
        const dropped = generateProceduralEquipment(turnRes.enemyState.level, forcedRarity);
        await tx.insert(equipmentItems).values({
          characterId: existing.id,
          ownerCharId: existing.id,
          name: dropped.name,
          category: dropped.category,
          rarity: dropped.rarity,
          levelReq: dropped.levelReq,
          element: dropped.element,
          stats: dropped.stats,
          equippedSlot: null,
          valueGold: dropped.valueGold,
        });
        rewardNotes.push(`Loot Drop: **[${dropped.rarity}] ${dropped.name}** (${dropped.category})`);
      }

      // Material Drop
      if (turnRes.enemyState.isBoss || Math.random() < 0.55) {
        await addMaterial(
          tx,
          existing.id,
          'enhance_stone',
          'Enhancement Stone',
          'Material',
          'Uncommon',
          turnRes.enemyState.isBoss ? 2 : 1,
          'Infuses equipment with +1 enhancement power.'
        );
        rewardNotes.push(`Material: **+${turnRes.enemyState.isBoss ? 2 : 1} Enhancement Stone**`);
      }

      // Advance quests
      const q1 = await advanceQuests(tx, existing.id, 'kills', session.totalWaves);
      const q2 = turnRes.enemyState.isBoss ? await advanceQuests(tx, existing.id, 'bosses', 1) : [];
      const q3 = session.mode === 'Endless Tower' ? await advanceQuests(tx, existing.id, 'tower', 0, nextTowerFloor) : [];
      const q4 = await advanceQuests(tx, existing.id, 'level', 0, lvlInfo.newLevel);
      const completedAll = [...q1, ...q2, ...q3, ...q4];
      if (completedAll.length > 0) {
        rewardNotes.push(`Quests Ready to Claim: **${completedAll.join(', ')}**`);
      }
    } else if (turnRes.status === 'Defeat') {
      await tx
        .update(characters)
        .set({
          hp: Math.max(1, Math.round(bundle.derived.maxHp * 0.5)),
          mp: Math.max(0, Math.round(bundle.derived.maxMp * 0.5)),
          updatedAt: new Date(),
        })
        .where(eq(characters.id, existing.id));
      rewardNotes.push('Recovered 50% HP/MP at the sanctuary.');
    } else if (turnRes.status === 'Fled') {
      await tx
        .update(characters)
        .set({ hp: Math.max(1, turnRes.playerState.hp), mp: Math.max(0, turnRes.playerState.mp) })
        .where(eq(characters.id, existing.id));
    }
  });

  const [latest] = await db.select().from(combatSessions).where(eq(combatSessions.id, session.id)).limit(1);
  return buildBattleResponse(
    'battle',
    existing.name,
    existing.className,
    existing.level,
    latest,
    [...turnRes.logs, ...rewardNotes]
  );
}

export async function handleDungeon(
  identity: PlayerIdentity,
  args: Record<string, unknown>
): Promise<CommandResponse> {
  const existing = await findPlayerCharacter(identity);
  if (!existing) {
    return {
      ok: false,
      command: 'dungeon',
      embed: { title: 'No Character', description: 'Create a character with `/start` first.', color: 0xd97706 },
    };
  }

  const dungeonKey = typeof args.dungeonKey === 'string' ? args.dungeonKey : '';
  const difficulty = (typeof args.difficulty === 'string' &&
  ['Normal', 'Hard', 'Nightmare', 'Mythic'].includes(args.difficulty)
    ? args.difficulty
    : 'Normal') as 'Normal' | 'Hard' | 'Nightmare' | 'Mythic';

  if (!dungeonKey) {
    return {
      ok: true,
      command: 'dungeon',
      embed: {
        title: 'Aetheria Dungeons, Towers & Raids',
        description: `Endless Tower Floor: **${existing.towerFloor}** · Select a dungeon to enter.`,
        color: 0x7c3aed,
        fields: DUNGEONS.map((d) => ({
          name: `${d.name} [${d.type}] — Lv.${d.minLevel}+`,
          value: `${d.waves} Wave(s) · ${d.region}\n${d.description}`,
          inline: false,
        })),
      },
      selectMenu: {
        id: 'sel_dungeon',
        placeholder: 'Choose a dungeon to enter...',
        command: 'dungeon',
        argKey: 'dungeonKey',
        options: DUNGEONS.map((d) => ({
          label: `${d.name} (${d.type} · Lv.${d.minLevel}+)`,
          value: d.key,
          description: `${d.waves} Waves · ${d.region}`,
        })),
      },
      buttons: [
        { id: 'dng_tower', label: `Enter Tower Fl.${existing.towerFloor}`, style: 'primary', command: 'dungeon', args: { dungeonKey: 'endless_tower', difficulty: 'Normal' } },
        { id: 'dng_solo', label: 'Solo Crypt', style: 'success', command: 'dungeon', args: { dungeonKey: 'goblin_crypt', difficulty: 'Normal' } },
      ],
    };
  }

  const dng = DUNGEONS.find((d) => d.key === dungeonKey);
  if (!dng) {
    return { ok: false, command: 'dungeon', embed: { title: 'Unknown Dungeon', description: 'Dungeon not found.', color: 0xdc2626 } };
  }

  if (existing.level < dng.minLevel) {
    return {
      ok: false,
      command: 'dungeon',
      embed: {
        title: 'Level Requirement Not Met',
        description: `**${dng.name}** requires Level **${dng.minLevel}**.`,
        color: 0xdc2626,
      },
    };
  }

  if (dng.type === 'Guild' && !existing.guildId) {
    return {
      ok: false,
      command: 'dungeon',
      embed: {
        title: 'Guild Required',
        description: 'You must belong to a Guild (`/guild`) to enter Guild Dungeons.',
        color: 0xd97706,
      },
    };
  }

  // Close any stale active combat before entering dungeon
  await db
    .update(combatSessions)
    .set({ status: 'Fled', updatedAt: new Date() })
    .where(and(eq(combatSessions.characterId, existing.id), eq(combatSessions.status, 'Active')));

  const bundle = await getCharacterBundle(existing.id);
  if (!bundle) {
    return { ok: false, command: 'dungeon', embed: { title: 'Error', description: 'Character load failed.', color: 0xdc2626 } };
  }

  const regDef = REGIONS[dng.region] || REGIONS['Starting Village'];
  const firstMonster =
    dng.waves === 1 ? regDef.boss : regDef.monsters[Math.floor(Math.random() * regDef.monsters.length)];
  const levelScale = dng.type === 'Endless Tower' ? 1 + (existing.towerFloor - 1) * 0.14 : 1;

  const pState = createPlayerCombatState(existing.hp, existing.mp, bundle.derived);
  const eState = createEnemyState(firstMonster, difficulty, levelScale);
  if (dng.type === 'Endless Tower') {
    eState.name = `Floor ${existing.towerFloor}: ${eState.name}`;
  }

  const [created] = await db
    .insert(combatSessions)
    .values({
      characterId: existing.id,
      mode: dng.type,
      region: dng.region,
      dungeonKey: dng.key,
      difficulty,
      waveIndex: 1,
      totalWaves: dng.waves,
      turnNumber: 1,
      status: 'Active',
      playerState: pState,
      enemyState: eState,
      combatLog: [`Entered **${dng.name}** (${difficulty}) — Wave 1/${dng.waves}!`],
    })
    .returning();

  return buildBattleResponse('battle', existing.name, existing.className, existing.level, created, created.combatLog);
}
