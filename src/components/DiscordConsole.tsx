import React, { useState } from 'react';
import { Send, Terminal } from 'lucide-react';
import { CommandResponse } from '../types/mmorpg.ts';
import { DiscordEmbedCard } from './DiscordEmbedCard.tsx';

interface Props {
  history: CommandResponse[];
  onRunCommand: (command: string, args?: Record<string, unknown>) => Promise<void>;
  busy: boolean;
}

const SLASH_QUICK_BAR = [
  'profile',
  'stats',
  'inventory',
  'skills',
  'explore',
  'battle',
  'dungeon',
  'quest',
  'shop',
  'craft',
  'market',
  'trade',
  'guild',
  'party',
  'pvp',
  'leaderboard',
  'help',
];

export const DiscordConsole: React.FC<Props> = ({ history, onRunCommand, busy }) => {
  const [input, setInput] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = input.trim();
    if (!raw) return;

    const cleaned = raw.startsWith('/') ? raw.slice(1) : raw;
    const tokens = cleaned.split(/\s+/);
    const cmd = tokens[0].toLowerCase();
    const args: Record<string, unknown> = {};

    for (const tok of tokens.slice(1)) {
      const [k, v] = tok.split(':');
      if (k && v !== undefined) {
        args[k] = Number.isNaN(Number(v)) ? v : Number(v);
      }
    }

    setInput('');
    await onRunCommand(cmd, args);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-3 bg-[#131722] border border-slate-800 rounded-xl p-4 space-y-3 h-fit">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
          <Terminal className="w-4 h-4 text-amber-400" />
          <span>Slash Commands</span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
          {SLASH_QUICK_BAR.map((cmd) => (
            <button
              key={cmd}
              type="button"
              disabled={busy}
              onClick={() => onRunCommand(cmd)}
              className="px-3 py-2 rounded-lg text-left text-xs font-mono-tabular bg-[#0B0D14] hover:bg-slate-800/80 border border-slate-800 text-slate-200 transition-colors"
            >
              /{cmd}
            </button>
          ))}
        </div>
      </div>

      <div className="lg:col-span-9 flex flex-col gap-4">
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 bg-[#131722] border border-slate-800 rounded-xl p-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Run a Discord slash command (e.g. /explore, /battle, /stats stat:strength amount:2, /help)..."
            className="flex-1 bg-transparent px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none font-mono-tabular"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="px-4 py-2 rounded-lg bg-[#5865F2] hover:bg-[#4752C4] disabled:opacity-40 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </form>

        <div className="space-y-4">
          {history.length === 0 ? (
            <div className="p-8 rounded-xl bg-[#131722] border border-slate-800 text-center space-y-3">
              <p className="text-sm text-slate-300">
                Select any slash command on the left or type a command above to interact directly with the Discord Bot Engine.
              </p>
              <button
                type="button"
                onClick={() => onRunCommand('profile')}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold"
              >
                Load /profile
              </button>
            </div>
          ) : (
            history.map((item, index) => (
              <DiscordEmbedCard
                key={index}
                response={item}
                onAction={(cmd, args) => onRunCommand(cmd, args)}
                busy={busy}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
};
