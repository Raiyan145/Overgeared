import React, { useState } from 'react';
import { CommandResponse, PlayerBundle } from '../types/mmorpg.ts';
import { DiscordEmbedCard } from './DiscordEmbedCard.tsx';

interface BotRuntimeInfo {
  configured: boolean;
  status: string;
  botTag: string | null;
  error: string | null;
  slashCommandCount: number;
}

interface Props {
  bundle: PlayerBundle;
  botInfo: BotRuntimeInfo | null;
  latestSocialResponse: CommandResponse | null;
  onCommand: (command: string, args?: Record<string, unknown>) => Promise<void>;
  busy: boolean;
}

export const SocialPvpPanel: React.FC<Props> = ({
  bundle,
  botInfo,
  latestSocialResponse,
  onCommand,
  busy,
}) => {
  const { char } = bundle;
  const [guildName, setGuildName] = useState('');
  const [guildTag, setGuildTag] = useState('');
  const [partyName, setPartyName] = useState('');

  return (
    <div className="space-y-6">
      {latestSocialResponse && (
        <DiscordEmbedCard
          response={latestSocialResponse}
          onAction={(cmd, args) => onCommand(cmd, args)}
          busy={busy}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-[#131722] border border-slate-800 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-100">Quests & Rankings</h3>
          <p className="text-xs text-slate-400">
            Track Main Storyline, Daily, Weekly, Class, Hidden, and Legendary quests or inspect global leaderboards.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => onCommand('quest')}
              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
            >
              Open Quest Journal
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onCommand('leaderboard', { category: 'level' })}
              className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-slate-950"
            >
              Global Leaderboard
            </button>
          </div>
        </div>

        <div className="lg:col-span-4 bg-[#131722] border border-slate-800 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-100">Ranked PvP Arena</h3>
          <div className="text-xs text-slate-300 font-mono-tabular">
            Rating: <span className="text-amber-400 font-semibold">{char.pvpRating}</span> ·{' '}
            {char.pvpWins}W / {char.pvpLosses}L
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => onCommand('pvp')}
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100"
            >
              Browse Opponents
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onCommand('pvp', { action: 'fight' })}
              className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white"
            >
              Fight Ranked Match
            </button>
          </div>
        </div>

        <div className="lg:col-span-4 bg-[#131722] border border-slate-800 rounded-xl p-6 space-y-3">
          <h3 className="text-base font-semibold text-slate-100">Discord Bot Gateway</h3>
          <div className="text-xs text-slate-300 font-mono-tabular">
            Status: <span className="text-amber-400">{botInfo?.status ?? 'idle'}</span> ·{' '}
            {botInfo?.slashCommandCount ?? 21} Slash Commands Ready
          </div>
          {botInfo?.botTag ? (
            <p className="text-xs text-emerald-400">Connected as {botInfo.botTag}</p>
          ) : (
            <p className="text-xs text-slate-400 leading-relaxed">
              Add <code className="text-amber-300">DISCORD_BOT_TOKEN</code> and{' '}
              <code className="text-amber-300">DISCORD_CLIENT_ID</code> in Secrets to connect the live Discord.js v14 bot to your Discord server.
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#131722] border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-100">Guild Hall</h3>
            <button
              type="button"
              disabled={busy}
              onClick={() => onCommand('guild')}
              className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
            >
              View Guild
            </button>
          </div>
          {!char.guildId ? (
            <div className="space-y-3">
              <p className="text-xs text-slate-400">
                Found a Guild for 500 Gold or select one from the Guild Registry.
              </p>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Guild Name"
                  value={guildName}
                  onChange={(e) => setGuildName(e.target.value)}
                  className="col-span-2 px-3 py-2 rounded-lg bg-[#0B0D14] border border-slate-700 text-xs text-slate-100"
                />
                <input
                  type="text"
                  maxLength={5}
                  placeholder="TAG"
                  value={guildTag}
                  onChange={(e) => setGuildTag(e.target.value.toUpperCase())}
                  className="px-3 py-2 rounded-lg bg-[#0B0D14] border border-slate-700 text-xs text-slate-100 uppercase font-mono-tabular"
                />
              </div>
              <button
                type="button"
                disabled={busy || !guildName.trim() || !guildTag.trim() || char.gold < 500}
                onClick={() => onCommand('guild', { action: 'create', name: guildName.trim(), tag: guildTag.trim() })}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-xs font-semibold text-slate-950"
              >
                Found Guild (500G)
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy || char.gold < 100}
                onClick={() => onCommand('guild', { action: 'donate', amount: 100 })}
                className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-slate-950"
              >
                Donate 100 Gold
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onCommand('dungeon', { dungeonKey: 'sun_tomb', difficulty: 'Normal' })}
                className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
              >
                Enter Guild Raid
              </button>
            </div>
          )}
        </div>

        <div className="bg-[#131722] border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-100">Adventurer Party</h3>
            <button
              type="button"
              disabled={busy}
              onClick={() => onCommand('party')}
              className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
            >
              View Party
            </button>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Party Name (optional)"
              value={partyName}
              onChange={(e) => setPartyName(e.target.value)}
              className="flex-1 px-3 py-2 rounded-lg bg-[#0B0D14] border border-slate-700 text-xs text-slate-100"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => onCommand('party', { action: 'create', name: partyName.trim() || undefined })}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white whitespace-nowrap shrink-0"
            >
              Form Party
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
