import React, { useState } from 'react';
import { BACKGROUNDS, GAME_CLASSES, PORTRAITS, RACES } from '../game/data/classes.ts';
import { CommandResponse } from '../types/mmorpg.ts';

interface Props {
  onCreate: (args: Record<string, unknown>) => Promise<CommandResponse>;
  busy: boolean;
}

export const CharacterCreator: React.FC<Props> = ({ onCreate, busy }) => {
  const starterClasses = Object.values(GAME_CLASSES).filter((c) => !c.isHidden);
  const [name, setName] = useState('');
  const [race, setRace] = useState('Human');
  const [className, setClassName] = useState('Swordsman');
  const [portraitKey, setPortraitKey] = useState('swordsman');
  const [background, setBackground] = useState(BACKGROUNDS[0]);
  const [error, setError] = useState<string | null>(null);

  const activeClass = GAME_CLASSES[className];
  const activeRace = RACES[race];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Character name must be at least 2 characters.');
      return;
    }
    const res = await onCreate({
      name: name.trim(),
      race,
      className,
      portraitKey,
      background,
    });
    if (!res.ok) {
      setError(res.embed.description || 'Could not create character.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-6 bg-[#131722] border border-slate-800 rounded-xl space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-100">
            Create Your Adventurer
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Forge your persistent character for both Discord slash commands and the live realm interface.
          </p>
        </div>
        <div className="text-xs text-slate-400 font-mono-tabular">
          Starting Region: Starting Village · Lv.1 · 300 Gold
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-5">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Unique Adventurer Name
            </label>
            <input
              type="text"
              maxLength={24}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Kirito, Erza, Ashveil..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0D14] border border-slate-700 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Race</label>
              <select
                value={race}
                onChange={(e) => setRace(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B0D14] border border-slate-700 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
              >
                {Object.keys(RACES).map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-400 mt-1.5">{activeRace.description}</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Background</label>
              <select
                value={background}
                onChange={(e) => setBackground(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B0D14] border border-slate-700 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
              >
                {BACKGROUNDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">
              Choose Class (11 Starter Classes + Hidden Evolutions)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {starterClasses.map((c) => {
                const selected = c.name === className;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => {
                      setClassName(c.name);
                      setPortraitKey(c.portraitKey);
                    }}
                    className={`px-3 py-2.5 rounded-lg text-left border transition-colors ${
                      selected
                        ? 'bg-amber-500/15 border-amber-500 text-amber-200'
                        : 'bg-[#0B0D14] border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-semibold truncate">{c.name}</div>
                    <div className="text-[11px] text-slate-400 truncate">{c.archetype}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">Portrait</label>
            <div className="grid grid-cols-3 gap-3">
              {Object.entries(PORTRAITS).map(([key, p]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPortraitKey(key)}
                  className={`p-2 rounded-lg border text-left transition-colors ${
                    portraitKey === key
                      ? 'border-amber-500 bg-amber-500/10'
                      : 'border-slate-800 bg-[#0B0D14] hover:border-slate-700'
                  }`}
                >
                  <img
                    src={p.src}
                    alt={p.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-24 object-cover rounded-md mb-1.5"
                  />
                  <div className="text-xs text-slate-200 font-medium truncate">{p.label}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#0B0D14] border border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <img
                src={PORTRAITS[portraitKey].src}
                alt={className}
                referrerPolicy="no-referrer"
                className="w-20 h-20 rounded-lg object-cover border border-slate-700 shrink-0"
              />
              <div>
                <div className="text-xs text-amber-400 font-medium">
                  {race} · {activeClass.archetype}
                </div>
                <h3 className="font-display text-xl font-bold text-slate-100">{className}</h3>
                <div className="text-xs text-slate-400 mt-0.5">
                  Evolution: {activeClass.evolutionName} (Lv.{activeClass.evolutionReqLevel})
                </div>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">{activeClass.description}</p>

            <div className="grid grid-cols-3 gap-2 text-xs font-mono-tabular pt-2 border-t border-slate-800">
              <div>
                <span className="text-slate-400">HP:</span>{' '}
                <span className="text-slate-100">{activeClass.baseStats.hp + activeRace.statBonuses.vitality * 4}</span>
              </div>
              <div>
                <span className="text-slate-400">MP:</span>{' '}
                <span className="text-slate-100">{activeClass.baseStats.mp + activeRace.statBonuses.intelligence * 2}</span>
              </div>
              <div>
                <span className="text-slate-400">STR:</span>{' '}
                <span className="text-slate-100">{activeClass.baseStats.strength + activeRace.statBonuses.strength}</span>
              </div>
              <div>
                <span className="text-slate-400">INT:</span>{' '}
                <span className="text-slate-100">{activeClass.baseStats.intelligence + activeRace.statBonuses.intelligence}</span>
              </div>
              <div>
                <span className="text-slate-400">AGI:</span>{' '}
                <span className="text-slate-100">{activeClass.baseStats.agility + activeRace.statBonuses.agility}</span>
              </div>
              <div>
                <span className="text-slate-400">VIT:</span>{' '}
                <span className="text-slate-100">{activeClass.baseStats.vitality + activeRace.statBonuses.vitality}</span>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-800">
              <div className="text-xs font-semibold text-slate-300">Starting Skills</div>
              {activeClass.skills.slice(0, 2).map((sk) => (
                <div key={sk.id} className="text-xs text-slate-400">
                  <span className="text-slate-200 font-medium">{sk.name}</span> ({sk.element}) — {sk.description}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {error && (
              <div className="p-3 rounded-lg bg-rose-950/50 border border-rose-800 text-xs text-rose-200">
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-sm transition-colors"
            >
              {busy ? 'Creating Adventurer...' : 'Create Character'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
