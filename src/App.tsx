import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './context/AuthContext.tsx';
import { CharacterCreator } from './components/CharacterCreator.tsx';
import { DiscordConsole } from './components/DiscordConsole.tsx';
import { CharacterPanel } from './components/CharacterPanel.tsx';
import { WorldBattlePanel } from './components/WorldBattlePanel.tsx';
import { EconomyPanel } from './components/EconomyPanel.tsx';
import { SocialPvpPanel } from './components/SocialPvpPanel.tsx';
import { CommandResponse, PlayerBundle } from './types/mmorpg.ts';

type NavTab = 'console' | 'character' | 'world' | 'economy' | 'social';

export default function App() {
  const { user, loading, loginWithGoogle, logout, apiFetch } = useAuth();
  const [activeTab, setActiveTab] = useState<NavTab>('console');
  const [bundle, setBundle] = useState<PlayerBundle | null>(null);
  const [botInfo, setBotInfo] = useState<{
    configured: boolean;
    status: string;
    botTag: string | null;
    error: string | null;
    slashCommandCount: number;
  } | null>(null);
  const [fetchingProfile, setFetchingProfile] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [consoleHistory, setConsoleHistory] = useState<CommandResponse[]>([]);
  const [latestBattle, setLatestBattle] = useState<CommandResponse | null>(null);
  const [latestEcon, setLatestEcon] = useState<CommandResponse | null>(null);
  const [latestSocial, setLatestSocial] = useState<CommandResponse | null>(null);

  const loadPlayer = useCallback(async () => {
    if (!user) return;
    setFetchingProfile(true);
    setErrorMsg(null);
    try {
      const data = await apiFetch<{
        character: unknown;
        bundle: PlayerBundle | null;
        bot: typeof botInfo;
      }>('/api/mmorpg/me');
      setBundle(data.bundle);
      setBotInfo(data.bot);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load character state.');
    } finally {
      setFetchingProfile(false);
    }
  }, [user, apiFetch]);

  useEffect(() => {
    if (user) {
      void loadPlayer();
    } else {
      setBundle(null);
    }
  }, [user, loadPlayer]);

  const runCommand = async (
    command: string,
    args: Record<string, unknown> = {}
  ): Promise<CommandResponse> => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch<CommandResponse>('/api/mmorpg/command', {
        method: 'POST',
        body: JSON.stringify({ command, args }),
      });
      setConsoleHistory((prev) => [res, ...prev].slice(0, 12));

      if (['battle', 'dungeon', 'explore'].includes(res.command)) {
        setLatestBattle(res);
      }
      if (['inventory', 'equip', 'unequip', 'shop', 'craft', 'market', 'trade'].includes(res.command)) {
        setLatestEcon(res);
      }
      if (['quest', 'guild', 'party', 'pvp', 'leaderboard'].includes(res.command)) {
        setLatestSocial(res);
      }

      await loadPlayer();
      return res;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Command failed';
      setErrorMsg(msg);
      return {
        ok: false,
        command,
        embed: { title: 'Command Error', description: msg, color: 0xdc2626 },
      };
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0D14] text-slate-100 flex flex-col">
      <header className="border-b border-slate-800/90 bg-[#0B0D14]/95 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('console');
            }}
            className="font-display text-lg font-bold tracking-wide text-slate-100 whitespace-nowrap shrink-0"
          >
            Aetheria Chronicles
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            <button
              type="button"
              onClick={() => setActiveTab('console')}
              className={`hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'console' ? 'text-amber-400' : ''
              }`}
            >
              Realm Console
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('character')}
              className={`hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'character' ? 'text-amber-400' : ''
              }`}
            >
              Character
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('world')}
              className={`hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'world' ? 'text-amber-400' : ''
              }`}
            >
              World & Dungeons
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('economy')}
              className={`hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'economy' ? 'text-amber-400' : ''
              }`}
            >
              Economy
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('social')}
              className={`hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'social' ? 'text-amber-400' : ''
              }`}
            >
              Guilds & PvP
            </button>
          </nav>

          <div className="shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => void logout()}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                disabled={loading}
                onClick={() => void loginWithGoogle()}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-slate-950 transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 space-y-6">
        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800 text-sm text-rose-200 flex items-center justify-between gap-4">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="text-xs underline text-rose-300"
            >
              Dismiss
            </button>
          </div>
        )}

        {loading || fetchingProfile ? (
          <div className="p-12 rounded-xl bg-[#131722] border border-slate-800 text-center text-sm text-slate-400">
            Synchronizing adventurer data...
          </div>
        ) : !user ? (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-[#131722] border border-slate-800 rounded-2xl overflow-hidden">
            <div className="lg:col-span-6 p-8 lg:p-10 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="text-xs text-amber-400 font-medium">
                  Persistent Anime Fantasy MMORPG · Discord & Web
                </div>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-100 leading-tight text-balance">
                  Enter the Floating Citadel of Aetheria
                </h1>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  Forge your hero across 11 classes and 6 races, battle regional bosses and 5-wave raids in turn-based combat, craft Divine relics, trade on the escrow marketplace, and climb ranked PvP seasons.
                </p>
                <div className="grid grid-cols-2 gap-4 pt-2 text-xs text-slate-400 font-mono-tabular border-t border-slate-800">
                  <div>21 Discord Slash Commands</div>
                  <div>9 Explorable World Regions</div>
                  <div>8 Equipment Rarity Tiers</div>
                  <div>Cloud SQL PostgreSQL Persistence</div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => void loginWithGoogle()}
                  className="px-6 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors"
                >
                  Sign in with Google to Play
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 min-h-72 bg-slate-900">
              <img
                src="/src/assets/images/hero_anime_citadel_1795757194188.jpg"
                alt="Aetheria Floating Sky Citadel"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </section>
        ) : !bundle ? (
          <CharacterCreator
            onCreate={(args) => runCommand('start', args)}
            busy={busy}
          />
        ) : (
          <>
            <div className="md:hidden flex overflow-x-auto gap-2 pb-2">
              {(
                [
                  ['console', 'Console'],
                  ['character', 'Character'],
                  ['world', 'World'],
                  ['economy', 'Economy'],
                  ['social', 'Guilds & PvP'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 ${
                    activeTab === key
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-[#131722] text-slate-300 border border-slate-800'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {activeTab === 'console' && (
              <DiscordConsole
                history={consoleHistory}
                onRunCommand={async (cmd, args) => {
                  await runCommand(cmd, args);
                }}
                busy={busy}
              />
            )}

            {activeTab === 'character' && (
              <CharacterPanel
                bundle={bundle}
                onCommand={async (cmd, args) => {
                  await runCommand(cmd, args);
                }}
                busy={busy}
              />
            )}

            {activeTab === 'world' && (
              <WorldBattlePanel
                bundle={bundle}
                latestBattle={latestBattle}
                onCommand={async (cmd, args) => {
                  await runCommand(cmd, args);
                }}
                busy={busy}
              />
            )}

            {activeTab === 'economy' && (
              <EconomyPanel
                bundle={bundle}
                latestEconResponse={latestEcon}
                onCommand={async (cmd, args) => {
                  await runCommand(cmd, args);
                }}
                busy={busy}
              />
            )}

            {activeTab === 'social' && (
              <SocialPvpPanel
                bundle={bundle}
                botInfo={botInfo}
                latestSocialResponse={latestSocial}
                onCommand={async (cmd, args) => {
                  await runCommand(cmd, args);
                }}
                busy={busy}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
