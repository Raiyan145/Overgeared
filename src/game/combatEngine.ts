import { GAME_CLASSES, ElementType } from './data/classes.ts';
import { ELEMENT_ADVANTAGE, MonsterDef } from './data/world.ts';
import { CombatEnemyState, CombatPlayerState } from '../db/schema.ts';
import { DerivedCombatStats } from './stats.ts';

export function createEnemyState(
  monster: MonsterDef,
  difficulty: 'Normal' | 'Hard' | 'Nightmare' | 'Mythic' = 'Normal',
  levelScale = 1
): CombatEnemyState {
  const diffMult =
    difficulty === 'Mythic' ? 2.4 : difficulty === 'Nightmare' ? 1.8 : difficulty === 'Hard' ? 1.35 : 1.0;

  const hp = Math.round(monster.hp * diffMult * levelScale);
  const atk = Math.round(monster.atk * diffMult * levelScale);
  const def = Math.round(monster.def * diffMult * levelScale);

  return {
    id: monster.id,
    name: monster.name,
    title: monster.title,
    level: Math.round(monster.level * levelScale),
    element: monster.element,
    isBoss: monster.isBoss,
    hp,
    maxHp: hp,
    atk,
    def,
    spd: monster.spd,
    phase: 1,
    intent: monster.isBoss ? 'Charging Heavy Strike' : 'Aggressive Strike',
    mechanics: monster.mechanics,
    buffs: [],
    debuffs: [],
  };
}

export function createPlayerCombatState(
  currentHp: number,
  currentMp: number,
  stats: DerivedCombatStats
): CombatPlayerState {
  return {
    hp: Math.min(stats.maxHp, Math.max(1, currentHp)),
    maxHp: stats.maxHp,
    mp: Math.min(stats.maxMp, Math.max(0, currentMp)),
    maxMp: stats.maxMp,
    shield: 0,
    guarding: false,
    combo: 0,
    cooldowns: {},
    buffs: [],
    debuffs: [],
  };
}

function getElementMultiplier(attacker: string, defender: string): { mult: number; tag: string } {
  const adv = ELEMENT_ADVANTAGE[attacker as ElementType];
  if (adv && adv === defender) {
    return { mult: 1.3, tag: ' (Weakness!)' };
  }
  const reverse = ELEMENT_ADVANTAGE[defender as ElementType];
  if (reverse && reverse === attacker) {
    return { mult: 0.8, tag: ' (Resisted)' };
  }
  return { mult: 1.0, tag: '' };
}

export interface TurnActionInput {
  action: 'attack' | 'skill' | 'guard' | 'potion_hp' | 'potion_mp' | 'flee';
  skillId?: string;
}

export interface TurnResult {
  playerState: CombatPlayerState;
  enemyState: CombatEnemyState;
  status: 'Active' | 'Victory' | 'Defeat' | 'Fled';
  logs: string[];
  turnNumber: number;
}

export function resolveCombatTurn(
  className: string,
  characterLevel: number,
  skillMastery: Record<string, number>,
  stats: DerivedCombatStats,
  prevPlayer: CombatPlayerState,
  prevEnemy: CombatEnemyState,
  turnNumber: number,
  input: TurnActionInput
): TurnResult {
  const player: CombatPlayerState = JSON.parse(JSON.stringify(prevPlayer));
  const enemy: CombatEnemyState = JSON.parse(JSON.stringify(prevEnemy));
  const logs: string[] = [];

  player.guarding = false;

  // Tick cooldowns
  for (const key of Object.keys(player.cooldowns)) {
    if (player.cooldowns[key] > 0) {
      player.cooldowns[key] -= 1;
    }
  }

  // Passive MP regen
  player.mp = Math.min(player.maxMp, player.mp + stats.mpRegen);

  if (input.action === 'flee') {
    if (enemy.isBoss) {
      logs.push('You attempted to retreat, but the boss blocks every exit!');
    } else if (Math.random() < 0.78) {
      logs.push(`You disengaged cleanly from ${enemy.name}.`);
      return { playerState: player, enemyState: enemy, status: 'Fled', logs, turnNumber: turnNumber + 1 };
    } else {
      logs.push(`Escape failed! ${enemy.name} intercepts your retreat.`);
    }
  }

  const classDef = GAME_CLASSES[className] || GAME_CLASSES.Swordsman;
  const atkBuffBonus = player.buffs
    .filter((b) => b.stat === 'atk')
    .reduce((acc, b) => acc + b.amount, 0);
  const defBuffBonus = player.buffs
    .filter((b) => b.stat === 'def')
    .reduce((acc, b) => acc + b.amount, 0);
  const enemyDefBreak = enemy.debuffs
    .filter((d) => d.type === 'DefBreak')
    .reduce((acc, d) => acc + d.power, 0);

  const effectiveEnemyDef = Math.max(0, Math.round(enemy.def * (1 - Math.min(0.6, enemyDefBreak / 100))));

  // Player Action
  if (input.action === 'attack') {
    const isMagicClass = ['Mage', 'Summoner', 'Healer', 'Necromancer'].includes(className);
    const baseOffense = isMagicClass ? stats.magicPower : stats.attackPower;
    const boostedOffense = Math.round(baseOffense * (1 + atkBuffBonus / 100));
    const { mult, tag } = getElementMultiplier(stats.weaponElement, enemy.element);
    const isCrit = Math.random() * 100 < stats.critRate;
    const critMult = isCrit ? stats.critDamage / 100 : 1.0;

    const rawDamage = Math.max(8, boostedOffense * 1.05 - effectiveEnemyDef * 0.55);
    const finalDamage = Math.max(5, Math.round(rawDamage * mult * critMult * (0.94 + Math.random() * 0.12)));

    enemy.hp = Math.max(0, enemy.hp - finalDamage);
    player.combo += 1;
    player.mp = Math.min(player.maxMp, player.mp + 6);

    logs.push(
      `You strike **${enemy.name}** for **${finalDamage}** ${stats.weaponElement} damage${isCrit ? ' [CRIT!]' : ''}${tag}.`
    );
  } else if (input.action === 'guard') {
    player.guarding = true;
    const ward = Math.round(18 + stats.defense * 0.85);
    player.shield += ward;
    player.mp = Math.min(player.maxMp, player.mp + 14);
    logs.push(`You raise your guard, gaining **${ward} Shield** and recovering **14 MP**.`);
  } else if (input.action === 'potion_hp') {
    const heal = Math.round(120 + stats.maxHp * 0.2);
    player.hp = Math.min(player.maxHp, player.hp + heal);
    logs.push(`You drink a Crimson Health Vial and restore **${heal} HP**.`);
  } else if (input.action === 'potion_mp') {
    const restore = Math.round(85 + stats.maxMp * 0.25);
    player.mp = Math.min(player.maxMp, player.mp + restore);
    logs.push(`You drink an Azure Mana Elixir and recover **${restore} MP**.`);
  } else if (input.action === 'skill') {
    const skill = classDef.skills.find((s) => s.id === input.skillId) || classDef.skills[0];
    if (characterLevel < skill.unlockLevel) {
      logs.push(`${skill.name} requires Level ${skill.unlockLevel}. Performing basic strike instead.`);
    } else if ((player.cooldowns[skill.id] || 0) > 0) {
      logs.push(`${skill.name} is on cooldown (${player.cooldowns[skill.id]} turns left).`);
    } else if (player.mp < skill.mpCost) {
      logs.push(`Insufficient MP for ${skill.name} (need ${skill.mpCost} MP).`);
    } else {
      player.mp -= skill.mpCost;
      player.cooldowns[skill.id] = skill.cooldown;
      const masteryLvl = skillMastery[skill.id] || 1;
      const masteryBonus = 1 + (masteryLvl - 1) * 0.08;

      const statValue =
        skill.scalingStat === 'intelligence'
          ? stats.magicPower
          : skill.scalingStat === 'vitality'
            ? Math.round((stats.attackPower + stats.defense) * 0.75)
            : stats.attackPower;

      const boosted = Math.round(statValue * (1 + atkBuffBonus / 100));
      const { mult, tag } = getElementMultiplier(skill.element, enemy.element);
      const isCrit = Math.random() * 100 < stats.critRate + 6;
      const critMult = isCrit ? stats.critDamage / 100 : 1.0;

      const dmg = Math.max(
        10,
        Math.round((boosted * skill.multiplier * masteryBonus - effectiveEnemyDef * 0.45) * mult * critMult)
      );
      enemy.hp = Math.max(0, enemy.hp - dmg);
      player.combo += 1;

      logs.push(
        `Cast **${skill.name}** (${skill.element}) -> **${dmg}** dmg${isCrit ? ' [CRIT!]' : ''}${tag}!`
      );

      if (skill.effectType && skill.effectPower && skill.effectTurns) {
        if (skill.effectType === 'Heal') {
          const healAmt = Math.round(skill.effectPower + stats.magicPower * 0.55);
          player.hp = Math.min(player.maxHp, player.hp + healAmt);
          logs.push(`Restored **${healAmt} HP**.`);
        } else if (skill.effectType === 'Lifesteal') {
          const healAmt = Math.round((dmg * skill.effectPower) / 100);
          player.hp = Math.min(player.maxHp, player.hp + healAmt);
          logs.push(`Drained **${healAmt} HP** from ${enemy.name}.`);
        } else if (skill.effectType === 'Shield') {
          const shieldAmt = Math.round(skill.effectPower + stats.defense * 0.9);
          player.shield += shieldAmt;
          logs.push(`Gained **${shieldAmt} Arcane Shield**.`);
        } else if (skill.effectType === 'AtkBuff') {
          player.buffs.push({ name: skill.name, stat: 'atk', amount: skill.effectPower, turns: skill.effectTurns });
          logs.push(`Attack Power increased by **+${skill.effectPower}%** for ${skill.effectTurns} turns.`);
        } else if (skill.effectType === 'DefBuff') {
          player.buffs.push({ name: skill.name, stat: 'def', amount: skill.effectPower, turns: skill.effectTurns });
          logs.push(`Defense increased by **+${skill.effectPower}%** for ${skill.effectTurns} turns.`);
        } else if (skill.effectType === 'Stun' || skill.effectType === 'Freeze') {
          if (Math.random() < 0.72) {
            enemy.debuffs.push({ name: skill.effectType, type: skill.effectType, power: 1, turns: skill.effectTurns });
            logs.push(`**${enemy.name}** is afflicted with **${skill.effectType}**!`);
          }
        } else {
          enemy.debuffs.push({
            name: skill.effectType,
            type: skill.effectType,
            power: Math.round(skill.effectPower + characterLevel * 1.2),
            turns: skill.effectTurns,
          });
          logs.push(`Inflicted **${skill.effectType}** on ${enemy.name}.`);
        }
      }
    }
  }

  // Apply DoTs on enemy (Burn, Poison, Bleed)
  for (const d of enemy.debuffs) {
    if (d.type === 'Burn' || d.type === 'Poison' || d.type === 'Bleed') {
      const dotDmg = Math.max(6, Math.round(d.power + characterLevel * 1.6));
      enemy.hp = Math.max(0, enemy.hp - dotDmg);
      logs.push(`${d.type} deals **${dotDmg}** damage to ${enemy.name}.`);
    }
  }
  enemy.debuffs = enemy.debuffs
    .map((d) => ({ ...d, turns: d.turns - 1 }))
    .filter((d) => d.turns > 0);

  if (enemy.hp <= 0) {
    logs.push(`**Victory!** ${enemy.name} has been defeated!`);
    return { playerState: player, enemyState: enemy, status: 'Victory', logs, turnNumber: turnNumber + 1 };
  }

  // Boss Phase Transition
  if (enemy.isBoss && enemy.phase === 1 && enemy.hp <= enemy.maxHp * 0.5) {
    enemy.phase = 2;
    enemy.atk = Math.round(enemy.atk * 1.18);
    logs.push(`**Phase II Awakened!** ${enemy.name} surges with rage (+18% ATK)!`);
  }

  // Enemy Turn
  const isIncapacitated = enemy.debuffs.some((d) => d.type === 'Stun' || d.type === 'Freeze');
  if (isIncapacitated) {
    logs.push(`${enemy.name} is stunned/frozen and cannot attack this turn!`);
  } else {
    const dodged = Math.random() * 100 < stats.dodgeRate;
    if (dodged) {
      logs.push(`You swiftly **dodged** ${enemy.name}'s attack!`);
    } else {
      const playerDef = Math.round(stats.defense * (1 + defBuffBonus / 100));
      const isSpecialTurn = enemy.isBoss && turnNumber % 3 === 0;
      const bossMult = isSpecialTurn ? 1.45 : 1.0;
      const rawEnemyDmg = Math.max(6, enemy.atk * bossMult - playerDef * 0.52);
      let finalEnemyDmg = Math.max(4, Math.round(rawEnemyDmg * (0.92 + Math.random() * 0.16)));

      if (player.guarding) {
        finalEnemyDmg = Math.max(2, Math.round(finalEnemyDmg * 0.45));
      }

      if (player.shield > 0) {
        const absorbed = Math.min(player.shield, finalEnemyDmg);
        player.shield -= absorbed;
        finalEnemyDmg -= absorbed;
        if (absorbed > 0) {
          logs.push(`Your barrier absorbed **${absorbed}** damage.`);
        }
      }

      player.hp = Math.max(0, player.hp - finalEnemyDmg);
      const attackLabel = isSpecialTurn ? `unleashes **${enemy.mechanics[0] || 'Overdrive'}**` : 'strikes you';
      logs.push(`${enemy.name} ${attackLabel} for **${finalEnemyDmg}** damage.`);
    }
  }

  // Update next boss intent
  if (enemy.isBoss) {
    enemy.intent = (turnNumber + 1) % 3 === 0 ? `Preparing ${enemy.mechanics[0] || 'Ultimate Skill'}!` : 'Standard Assault';
  }

  // Tick player buffs
  player.buffs = player.buffs
    .map((b) => ({ ...b, turns: b.turns - 1 }))
    .filter((b) => b.turns > 0);

  if (player.hp <= 0) {
    logs.push(`**Defeat...** You collapsed in battle and were evacuated to safety.`);
    return { playerState: player, enemyState: enemy, status: 'Defeat', logs, turnNumber: turnNumber + 1 };
  }

  return { playerState: player, enemyState: enemy, status: 'Active', logs, turnNumber: turnNumber + 1 };
}

declare module './stats.ts' {
  interface DerivedCombatStats {
    levelOrPowerSafe?: () => number;
  }
}
