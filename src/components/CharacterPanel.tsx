import React from 'react';
import { GAME_CLASSES, PORTRAITS } from '../game/data/classes.ts';
import { xpForNextLevel } from '../game/stats.ts';
import { PlayerBundle } from '../types/mmorpg.ts';

interface Props {
  bundle: PlayerBundle;
  onCommand: (command: string, args?: Record<string, unknown>) => Promise<void>;
  busy: boolean;
}

export const CharacterPanel: React.FC<Props> = ({ bundle, onCommand, busy }) => {
  const { char, derived, equipped } = bundle;
  const classDef = GAME_CLASSES[char.className] || GAME_CLASSES.Swordsman;
  const nextXp = xpForNextLevel(char.level);
  const hpPct = Math.min(100, Math.round((char.hp / Math.max(1, derived.maxHp)) * 100));
  const mpPct = Math.min(100, Math.round((char.mp / Math.max(1, derived.maxMp)) * 100));
  const xpPct = Math.min(100, Math.round((char.xp / Math.max(1, nextXp)) * 100));

  const portraitSrc = (PORTRAITS[char.portraitKey] || PORTRAITS.swordsman).src;
  const statRows: Array<{ key: string; label: string; base: number; eff: number }> = [
    { key: 'strength', label: 'Strength', base: char.strength, eff: derived.strength },
    { key: 'intelligence', label: 'Intelligence', base: char.intelligence, eff: derived.intelligence },
    { key: 'agility', label: 'Agility', base: char.agility, eff: derived.agility },
    { key: 'vitality', label: 'Vitality', base: char.vitality, eff: derived.vitality },
    { key: 'dexterity', label: 'Dexterity', base: char.dexterity, eff: derived.dexterity },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 bg-[#131722] border border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-5">
          <div className="flex items-start gap-4">
            <img
              src={portraitSrc}
              alt={char.name}
              referrerPolicy="no-referrer"
              className="w-24 h-24 rounded-xl object-cover border border-slate-700 shrink-0"
            />
            <div className="min-w-0 space-y-1">
              <div className="text-xs text-amber-400 font-medium">
                {char.title} · {char.race}
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-100 truncate">
                {char.name}
              </h2>
              <div className="text-sm text-slate-300">
                Lv. <span className="font-mono-tabular font-semibold">{char.level}</span>{' '}
                {char.advancedClass ? `${char.className} / ${char.advancedClass}` : char.className}
              </div>
              <div className="text-xs text-slate-400">{char.background}</div>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs font-mono-tabular mb-1">
                <span className="text-slate-300">HP</span>
                <span className="text-slate-200">{char.hp} / {derived.maxHp}</span>
              </div>
              <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                <div className="h-full bg-rose-500 transition-all" style={{ width: `${hpPct}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs font-mono-tabular mb-1">
                <span className="text-slate-300">MP</span>
                <span className="text-slate-200">{char.mp} / {derived.maxMp}</span>
              </div>
              <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                <div className="h-full bg-sky-500 transition-all" style={{ width: `${mpPct}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs font-mono-tabular mb-1">
                <span className="text-slate-300">Experience</span>
                <span className="text-slate-200">{char.xp} / {nextXp} XP ({xpPct}%)</span>
              </div>
              <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                <div className="h-full bg-amber-500 transition-all" style={{ width: `${xpPct}%` }} />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-800">
            <div className="text-xs text-slate-400 font-mono-tabular">
              CP: <span className="text-amber-400 font-semibold">{derived.combatPower.toLocaleString()}</span> · Gold:{' '}
              <span className="text-slate-100">{char.gold.toLocaleString()}</span>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => onCommand('character', { action: 'rest' })}
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 transition-colors"
            >
              Rest at Sanctuary
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#131722] border border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-100">Attributes & Stat Allocation</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Unspent Stat Points: <span className="text-amber-400 font-mono-tabular font-semibold">{char.statPoints}</span>
              </p>
            </div>
            <div className="text-xs text-slate-400 font-mono-tabular">
              ATK {derived.attackPower} · MATK {derived.magicPower} · DEF {derived.defense}
            </div>
          </div>

          <div className="divide-y divide-slate-800/80">
            {statRows.map((row) => (
              <div key={row.key} className="py-2.5 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-slate-200">{row.label}</div>
                  <div className="text-xs text-slate-400 font-mono-tabular">
                    Base {row.base} · Effective {row.eff}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy || char.statPoints < 1}
                    onClick={() => onCommand('stats', { stat: row.key, amount: 1 })}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-semibold transition-colors"
                  >
                    +1
                  </button>
                  <button
                    type="button"
                    disabled={busy || char.statPoints < 5}
                    onClick={() => onCommand('stats', { stat: row.key, amount: 5 })}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-medium transition-colors"
                  >
                    +5
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-800 text-xs font-mono-tabular">
            <div>
              <div className="text-slate-400">Crit Rate</div>
              <div className="text-slate-100 font-semibold mt-0.5">{derived.critRate}%</div>
            </div>
            <div>
              <div className="text-slate-400">Crit Damage</div>
              <div className="text-slate-100 font-semibold mt-0.5">{derived.critDamage}%</div>
            </div>
            <div>
              <div className="text-slate-400">Dodge</div>
              <div className="text-slate-100 font-semibold mt-0.5">{derived.dodgeRate}%</div>
            </div>
            <div>
              <div className="text-slate-400">Attack Speed</div>
              <div className="text-slate-100 font-semibold mt-0.5">{derived.attackSpeed}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#131722] border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-100">
              Class Passives & Active Skills
            </h3>
            <div className="text-xs text-slate-400 font-mono-tabular">
              Skill Points: <span className="text-amber-400 font-semibold">{char.skillPoints}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3 border-b border-slate-800">
            {classDef.passives.map((p) => (
              <div key={p.name} className="p-3 rounded-lg bg-[#0B0D14] border border-slate-800">
                <div className="text-xs font-semibold text-amber-400">Passive · {p.name}</div>
                <div className="text-xs text-slate-300 mt-1">{p.description}</div>
              </div>
            ))}
          </div>

          <div className="space-y-2.5">
            {classDef.skills.map((sk) => {
              const rank = char.skillMastery?.[sk.id] || 1;
              const locked = char.level < sk.unlockLevel;
              return (
                <div
                  key={sk.id}
                  className="p-3.5 rounded-lg bg-[#0B0D14] border border-slate-800 flex items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-slate-100">
                      {sk.name}{' '}
                      <span className="text-xs font-mono-tabular text-slate-400">
                        Rank {rank} · {sk.element} · {sk.mpCost} MP · {sk.cooldown}T CD
                      </span>
                    </div>
                    <div className="text-xs text-slate-400">{sk.description}</div>
                  </div>
                  <button
                    type="button"
                    disabled={busy || locked || char.skillPoints < 1}
                    onClick={() => onCommand('skills', { upgradeSkillId: sk.id })}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-medium text-slate-100 whitespace-nowrap shrink-0"
                  >
                    {locked ? `Lv.${sk.unlockLevel}` : 'Upgrade'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#131722] border border-slate-800 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-100">Equipped Loadout & Class Mastery</h3>
          <div className="divide-y divide-slate-800">
            {equipped.length === 0 ? (
              <p className="text-sm text-slate-400 py-4">No gear equipped. Visit Inventory to equip weapons and armor.</p>
            ) : (
              equipped.map((eq) => (
                <div key={eq.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs text-slate-400">{eq.equippedSlot} · {eq.rarity}</div>
                    <div className="text-sm font-medium text-slate-100 truncate">
                      {eq.name}{eq.enhancementLevel > 0 ? ` +${eq.enhancementLevel}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onCommand('unequip', { itemId: eq.id })}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 whitespace-nowrap shrink-0"
                  >
                    Unequip
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="pt-3 border-t border-slate-800 space-y-2">
            <div className="text-xs font-semibold text-slate-300">Hidden & Unlocked Classes</div>
            {char.unlockedHiddenClasses && char.unlockedHiddenClasses.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {char.unlockedHiddenClasses.map((hc) => (
                  <button
                    key={hc}
                    type="button"
                    disabled={busy || char.className === hc}
                    onClick={() => onCommand('character', { switchClass: hc })}
                    className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-xs text-amber-200 hover:bg-amber-500/30"
                  >
                    Switch to {hc}
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Defeat Ignis-Vael in Dragon Valley to unlock Dragonheart, or reach Tower Floor 10 / defeat Omega Void Sentinel to unlock Voidblade.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
