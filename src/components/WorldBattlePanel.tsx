import React, { useState } from 'react';
import { DUNGEONS, REGIONS } from '../game/data/world.ts';
import { CommandResponse, PlayerBundle } from '../types/mmorpg.ts';
import { DiscordEmbedCard } from './DiscordEmbedCard.tsx';

interface Props {
  bundle: PlayerBundle;
  latestBattle: CommandResponse | null;
  onCommand: (command: string, args?: Record<string, unknown>) => Promise<void>;
  busy: boolean;
}

export const WorldBattlePanel: React.FC<Props> = ({ bundle, latestBattle, onCommand, busy }) => {
  const { char } = bundle;
  const [difficulty, setDifficulty] = useState<'Normal' | 'Hard' | 'Nightmare' | 'Mythic'>('Normal');
  const currentReg = REGIONS[char.currentRegion] || REGIONS['Starting Village'];

  return (
    <div className="space-y-6">
      {latestBattle && (
        <div className="space-y-2">
          <DiscordEmbedCard
            response={latestBattle}
            onAction={(cmd, args) => onCommand(cmd, args)}
            busy={busy}
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#131722] border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-100">
                World Map · Current Region: {char.currentRegion}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">{currentReg.description}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => onCommand('explore', { action: 'gather' })}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 whitespace-nowrap shrink-0"
              >
                Gather Resources
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onCommand('battle', { boss: false })}
                className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                Battle Monster
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onCommand('battle', { boss: true })}
                className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                Challenge Boss
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2">
            {Object.values(REGIONS).map((reg) => {
              const isCurrent = reg.name === char.currentRegion;
              const locked = char.level < reg.minLevel;
              return (
                <div
                  key={reg.name}
                  className={`p-3.5 rounded-lg border flex flex-col justify-between gap-3 ${
                    isCurrent
                      ? 'bg-amber-500/10 border-amber-500/60'
                      : 'bg-[#0B0D14] border-slate-800'
                  }`}
                >
                  <div>
                    <div className="text-xs text-slate-400 font-mono-tabular">
                      Lv.{reg.minLevel}+ · {reg.element}
                    </div>
                    <div className="text-sm font-semibold text-slate-100 mt-0.5">{reg.name}</div>
                    <div className="text-xs text-slate-400 mt-1">Boss: {reg.boss.name}</div>
                  </div>
                  <button
                    type="button"
                    disabled={busy || isCurrent || locked}
                    onClick={() => onCommand('explore', { region: reg.name })}
                    className="w-full py-1.5 px-3 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-medium text-slate-200"
                  >
                    {isCurrent ? 'Current Region' : locked ? `Requires Lv.${reg.minLevel}` : 'Travel'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#131722] border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-100">Dungeons, Tower & Raids</h3>
              <p className="text-xs text-slate-400 mt-0.5 font-mono-tabular">
                Endless Tower Floor: {char.towerFloor}
              </p>
            </div>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
              className="px-2.5 py-1.5 rounded-lg bg-[#0B0D14] border border-slate-700 text-xs text-slate-200"
            >
              <option value="Normal">Normal</option>
              <option value="Hard">Hard</option>
              <option value="Nightmare">Nightmare</option>
              <option value="Mythic">Mythic</option>
            </select>
          </div>

          <div className="space-y-2.5">
            {DUNGEONS.map((d) => {
              const locked = char.level < d.minLevel;
              return (
                <div
                  key={d.key}
                  className="p-3.5 rounded-lg bg-[#0B0D14] border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs text-amber-400 font-mono-tabular">
                      {d.type} · Lv.{d.minLevel}+ · {d.waves} Wave(s)
                    </div>
                    <div className="text-sm font-semibold text-slate-100 truncate">{d.name}</div>
                    <div className="text-xs text-slate-400 truncate">{d.description}</div>
                  </div>
                  <button
                    type="button"
                    disabled={busy || locked}
                    onClick={() => onCommand('dungeon', { dungeonKey: d.key, difficulty })}
                    className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-xs font-semibold text-white whitespace-nowrap shrink-0"
                  >
                    {locked ? `Lv.${d.minLevel}` : 'Enter'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
