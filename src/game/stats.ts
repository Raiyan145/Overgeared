import { GAME_CLASSES } from './data/classes.ts';
import { EquipmentStats } from '../db/schema.ts';

export interface DerivedCombatStats {
  maxHp: number;
  maxMp: number;
  attackPower: number;
  magicPower: number;
  defense: number;
  strength: number;
  intelligence: number;
  agility: number;
  vitality: number;
  dexterity: number;
  critRate: number;
  critDamage: number;
  dodgeRate: number;
  attackSpeed: number;
  mpRegen: number;
  combatPower: number;
  weaponElement: string;
}

export function xpForNextLevel(level: number): number {
  return Math.round(100 * Math.pow(level, 1.48) + level * 45);
}

export function computeDerivedStats(
  character: {
    className: string;
    advancedClass?: string | null;
    level: number;
    maxHp: number;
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
    partyId?: number | null;
  },
  equippedItems: Array<{
    category: string;
    enhancementLevel: number;
    enchantment?: string | null;
    element: string;
    stats: EquipmentStats;
  }>,
  partySize = 1
): DerivedCombatStats {
  const classDef = GAME_CLASSES[character.className] || GAME_CLASSES.Swordsman;

  let str = character.strength;
  let intl = character.intelligence;
  let agi = character.agility;
  let vit = character.vitality;
  let dex = character.dexterity;
  let bonusHp = 0;
  let bonusMp = 0;
  let gearAtk = 0;
  let gearMatk = 0;
  let gearDef = 0;
  let critRate = character.critRate;
  let critDamage = character.critDamage;
  let atkSpeed = character.attackSpeed;
  let weaponElement = 'Physical';

  for (const item of equippedItems) {
    const enhMult = 1 + item.enhancementLevel * 0.08;
    const st = item.stats;
    str += Math.round((st.str || 0) * enhMult);
    intl += Math.round((st.int || 0) * enhMult);
    agi += Math.round((st.agi || 0) * enhMult);
    vit += Math.round((st.vit || 0) * enhMult);
    dex += Math.round((st.dex || 0) * enhMult);
    bonusHp += Math.round((st.hpBonus || 0) * enhMult);
    bonusMp += Math.round((st.mpBonus || 0) * enhMult);

    let atk = Math.round((st.attack || 0) * enhMult);
    let matk = Math.round((st.magicAttack || 0) * enhMult);
    let def = Math.round((st.defense || 0) * enhMult);

    if (classDef.preferredWeapons.includes(item.category)) {
      atk = Math.round(atk * 1.12);
      matk = Math.round(matk * 1.12);
    }

    if (item.enchantment === 'Sharpness') atk += 14;
    if (item.enchantment === 'Arcane') matk += 14;
    if (item.enchantment === 'Bastion') def += 12;
    if (item.enchantment === 'Precision') critRate += 5;

    gearAtk += atk;
    gearMatk += matk;
    gearDef += def;
    critRate += st.critRate || 0;
    critDamage += st.critDamage || 0;
    atkSpeed += st.attackSpeed || 0;

    if (['Sword', 'Greatsword', 'Dagger', 'Bow', 'Staff'].includes(item.category)) {
      weaponElement = item.element || 'Physical';
    }
  }

  let atkPct = 0;
  let magPct = 0;
  let defPct = 0;
  let hpPct = 0;
  let dodgePct = 0;
  let mpRegen = 4;

  for (const p of classDef.passives) {
    atkPct += p.bonus.attackPct || 0;
    magPct += p.bonus.magicPct || 0;
    defPct += p.bonus.defensePct || 0;
    hpPct += p.bonus.hpPct || 0;
    dodgePct += p.bonus.dodgePct || 0;
    critRate += p.bonus.critRate || 0;
    critDamage += p.bonus.critDamage || 0;
    mpRegen += p.bonus.mpRegen || 0;
  }

  // Advanced class evolution bonus (+18% all output)
  if (character.advancedClass) {
    atkPct += 18;
    magPct += 18;
    defPct += 15;
    hpPct += 12;
  }

  // Party synergy aura (+6% per extra member, capped at +18%)
  if (partySize > 1) {
    const partyBonus = Math.min(18, (partySize - 1) * 6);
    atkPct += partyBonus;
    magPct += partyBonus;
    defPct += partyBonus;
  }

  const maxHp = Math.round((character.maxHp + bonusHp + vit * 5) * (1 + hpPct / 100));
  const maxMp = Math.round(character.maxMp + bonusMp + intl * 3);
  const rawAtk = 12 + str * 2.3 + dex * 0.9 + gearAtk;
  const rawMatk = 12 + intl * 2.5 + gearMatk;
  const rawDef = character.defense + vit * 1.1 + gearDef;

  const attackPower = Math.round(rawAtk * (1 + atkPct / 100));
  const magicPower = Math.round(rawMatk * (1 + magPct / 100));
  const defense = Math.round(rawDef * (1 + defPct / 100));
  const dodgeRate = Math.min(45, Math.round(4 + agi * 0.45 + dodgePct));
  critRate = Math.min(75, critRate);

  const combatPower = Math.round(
    maxHp * 0.35 +
      maxMp * 0.2 +
      Math.max(attackPower, magicPower) * 4.2 +
      defense * 2.8 +
      critRate * 3 +
      character.level * 18
  );

  return {
    maxHp,
    maxMp,
    attackPower,
    magicPower,
    defense,
    strength: str,
    intelligence: intl,
    agility: agi,
    vitality: vit,
    dexterity: dex,
    critRate,
    critDamage,
    dodgeRate,
    attackSpeed: atkSpeed + Math.round(agi * 0.5),
    mpRegen,
    combatPower,
    weaponElement,
  };
}
