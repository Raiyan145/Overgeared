import React from 'react';
import { CommandResponse, InteractiveButtonSpec } from '../types/mmorpg.ts';

interface Props {
  response: CommandResponse;
  onAction: (command: string, args?: Record<string, unknown>) => void;
  busy?: boolean;
}

function renderFormattedLine(line: string) {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-slate-100">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={idx} className="px-1.5 py-0.5 rounded bg-slate-900 text-amber-300 font-mono-tabular text-xs">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={idx} className="italic text-slate-300">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function getButtonClasses(style: InteractiveButtonSpec['style'], disabled?: boolean) {
  if (disabled) {
    return 'bg-slate-800/60 text-slate-500 border-slate-800 cursor-not-allowed';
  }
  switch (style) {
    case 'primary':
      return 'bg-[#5865F2] hover:bg-[#4752C4] text-white border-[#5865F2]';
    case 'success':
      return 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-600';
    case 'danger':
      return 'bg-rose-600 hover:bg-rose-500 text-white border-rose-600';
    default:
      return 'bg-[#2B2D31] hover:bg-[#383A40] text-slate-100 border-slate-700';
  }
}

export const DiscordEmbedCard: React.FC<Props> = ({ response, onAction, busy }) => {
  const { embed, buttons, selectMenu } = response;
  const accentHex = `#${(embed.color || 0xf59e0b).toString(16).padStart(6, '0')}`;

  return (
    <div className="rounded-xl bg-[#181B24] border border-slate-800 overflow-hidden">
      <div className="h-1 w-full" style={{ backgroundColor: accentHex }} />
      <div className="p-5 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="text-xs text-slate-400 font-mono-tabular">
              /{response.command} · Aetheria Bot
            </div>
            <h3 className="text-base font-semibold text-slate-100 leading-snug">
              {embed.title}
            </h3>
            {embed.description && (
              <div className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                {embed.description.split('\n').map((line, i) => (
                  <p key={i}>{renderFormattedLine(line)}</p>
                ))}
              </div>
            )}
          </div>
          {embed.thumbnail && (
            <div className="w-20 h-20 rounded-lg overflow-hidden border border-slate-700 shrink-0 bg-slate-900">
              <img
                src={embed.thumbnail}
                alt={embed.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>

        {embed.image && (
          <div className="rounded-lg overflow-hidden border border-slate-800 bg-slate-900 max-h-64">
            <img
              src={embed.image}
              alt={embed.title}
              referrerPolicy="no-referrer"
              className="w-full h-56 object-cover"
            />
          </div>
        )}

        {embed.fields && embed.fields.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
            {embed.fields.map((field, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-lg bg-[#11131B] border border-slate-800/80 ${
                  field.inline ? '' : 'md:col-span-2 lg:col-span-3'
                }`}
              >
                <div className="text-xs font-semibold text-amber-400 mb-1">{field.name}</div>
                <div className="text-xs text-slate-300 leading-relaxed space-y-0.5 whitespace-pre-line font-mono-tabular">
                  {field.value.split('\n').map((line, li) => (
                    <div key={li}>{renderFormattedLine(line)}</div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {embed.footer && (
          <div className="text-xs text-slate-500 pt-1 border-t border-slate-800/80">
            {embed.footer}
          </div>
        )}

        {selectMenu && selectMenu.options.length > 0 && (
          <div>
            <select
              disabled={busy}
              defaultValue=""
              onChange={(e) => {
                if (!e.target.value) return;
                const extraArgs: Record<string, unknown> = { [selectMenu.argKey]: e.target.value };
                if (selectMenu.command === 'market' && selectMenu.argKey === 'listingId') {
                  extraArgs.action = 'buy';
                }
                if (selectMenu.command === 'guild' && selectMenu.argKey === 'guildId') {
                  extraArgs.action = 'join';
                }
                onAction(selectMenu.command, extraArgs);
                e.target.value = '';
              }}
              className="w-full px-3 py-2.5 rounded-lg bg-[#11131B] border border-slate-700 text-sm text-slate-200 focus:outline-none focus:border-amber-500"
            >
              <option value="" disabled>
                {selectMenu.placeholder}
              </option>
              {selectMenu.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {buttons && buttons.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {buttons.map((btn) => (
              <button
                key={btn.id}
                type="button"
                disabled={busy || btn.disabled}
                onClick={() => onAction(btn.command, btn.args)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${getButtonClasses(
                  btn.style,
                  busy || btn.disabled
                )}`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
