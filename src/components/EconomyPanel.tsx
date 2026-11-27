import React, { useState } from 'react';
import { CRAFT_RECIPES, SHOP_CATALOG } from '../game/data/items.ts';
import { CommandResponse, PlayerBundle } from '../types/mmorpg.ts';
import { DiscordEmbedCard } from './DiscordEmbedCard.tsx';

interface Props {
  bundle: PlayerBundle;
  latestEconResponse: CommandResponse | null;
  onCommand: (command: string, args?: Record<string, unknown>) => Promise<void>;
  busy: boolean;
}

export const EconomyPanel: React.FC<Props> = ({ bundle, latestEconResponse, onCommand, busy }) => {
  const { char, equip, materials } = bundle;
  const [listPrice, setListPrice] = useState<Record<number, number>>({});
  const [tradeTarget, setTradeTarget] = useState('');
  const [tradeGold, setTradeGold] = useState(100);

  return (
    <div className="space-y-6">
      {latestEconResponse && (
        <DiscordEmbedCard
          response={latestEconResponse}
          onAction={(cmd, args) => onCommand(cmd, args)}
          busy={busy}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#131722] border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-100">Equipment & Royal Forge</h3>
              <p className="text-xs text-slate-400 font-mono-tabular mt-0.5">
                Purse: {char.gold.toLocaleString()} Gold · {equip.length} Items
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => onCommand('market')}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200"
              >
                Refresh Market
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-800">
            {equip.length === 0 ? (
              <p className="text-sm text-slate-400 py-4">No equipment found. Hunt monsters or craft gear!</p>
            ) : (
              equip.map((item) => {
                const isEq = Boolean(item.equippedSlot);
                const priceVal = listPrice[item.id] ?? item.valueGold * 2;
                return (
                  <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs text-amber-400 font-mono-tabular">
                        #{item.id} · {item.rarity} {item.category} · Lv.{item.levelReq} · {item.element}
                        {isEq ? ` · Equipped (${item.equippedSlot})` : ''}
                      </div>
                      <div className="text-sm font-semibold text-slate-100 truncate">
                        {item.name}
                        {item.enhancementLevel > 0 ? ` +${item.enhancementLevel}` : ''}
                        {item.enchantment ? ` [${item.enchantment}]` : ''}
                      </div>
                      <div className="text-xs text-slate-400 font-mono-tabular">
                        ATK {item.stats.attack} · MATK {item.stats.magicAttack} · DEF {item.stats.defense} · Value {item.valueGold} G
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {isEq ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onCommand('unequip', { itemId: item.id })}
                          className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
                        >
                          Unequip
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busy || char.level < item.levelReq}
                          onClick={() => onCommand('equip', { itemId: item.id })}
                          className="px-2.5 py-1.5 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-xs font-semibold text-slate-950"
                        >
                          Equip
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onCommand('craft', { action: 'enhance', itemId: item.id })}
                        className="px-2.5 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-xs text-white"
                      >
                        Enhance
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onCommand('craft', { action: 'enchant', itemId: item.id })}
                        className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
                      >
                        Enchant
                      </button>
                      {!isEq && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onCommand('craft', { action: 'dismantle', itemId: item.id })}
                            className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-300"
                          >
                            Dismantle
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onCommand('shop', { sellItemId: item.id })}
                            className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs text-emerald-300"
                          >
                            Sell ({item.valueGold}G)
                          </button>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min={10}
                              value={priceVal}
                              onChange={(e) => setListPrice({ ...listPrice, [item.id]: Number(e.target.value) })}
                              className="w-20 px-2 py-1 rounded bg-[#0B0D14] border border-slate-700 text-xs text-slate-200 font-mono-tabular"
                            />
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => onCommand('market', { action: 'list', itemId: item.id, priceGold: priceVal })}
                              className="px-2.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-xs text-white"
                            >
                              List
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#131722] border border-slate-800 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-100">Materials & Supplies</h3>
            <div className="divide-y divide-slate-800">
              {materials.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">No materials yet. Explore regions or buy supplies.</p>
              ) : (
                materials.map((m) => (
                  <div key={m.id} className="py-2 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold text-slate-200">{m.name}</span>{' '}
                      <span className="text-slate-400">· {m.rarity} {m.category}</span>
                    </div>
                    <span className="font-mono-tabular font-semibold text-amber-400">x{m.quantity}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-[#131722] border border-slate-800 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-100">Merchant Shop</h3>
            <div className="space-y-2.5">
              {SHOP_CATALOG.map((item) => (
                <div
                  key={item.key}
                  className="p-3 rounded-lg bg-[#0B0D14] border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-100">{item.name}</div>
                    <div className="text-[11px] text-slate-400 truncate">{item.description}</div>
                  </div>
                  <button
                    type="button"
                    disabled={busy || char.gold < item.priceGold}
                    onClick={() => onCommand('shop', { buyKey: item.key, quantity: 1 })}
                    className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-xs font-semibold text-slate-950 font-mono-tabular whitespace-nowrap shrink-0"
                  >
                    Buy {item.priceGold}G
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#131722] border border-slate-800 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-100">Blacksmith Crafting</h3>
            <div className="space-y-2.5">
              {CRAFT_RECIPES.map((r) => (
                <div
                  key={r.key}
                  className="p-3 rounded-lg bg-[#0B0D14] border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-100">
                      {r.name} ({r.rarity})
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {r.materials.map((m) => `${m.quantity}x ${m.name}`).join(', ')} · Lv.{r.minLevel}+
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy || char.level < r.minLevel || char.gold < r.goldCost}
                    onClick={() => onCommand('craft', { recipeKey: r.key })}
                    className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-xs font-semibold text-white font-mono-tabular whitespace-nowrap shrink-0"
                  >
                    Craft {r.goldCost}G
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#131722] border border-slate-800 rounded-xl p-6 space-y-3">
            <h3 className="text-base font-semibold text-slate-100">Direct Player Trade</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Player Name"
                value={tradeTarget}
                onChange={(e) => setTradeTarget(e.target.value)}
                className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#0B0D14] border border-slate-700 text-xs text-slate-100"
              />
              <input
                type="number"
                min={1}
                value={tradeGold}
                onChange={(e) => setTradeGold(Number(e.target.value))}
                className="px-3 py-2 rounded-lg bg-[#0B0D14] border border-slate-700 text-xs text-slate-100 font-mono-tabular"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy || !tradeTarget.trim()}
                onClick={() => onCommand('trade', { action: 'create', targetName: tradeTarget.trim(), gold: tradeGold })}
                className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-xs font-semibold text-white"
              >
                Send Gold Offer
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onCommand('trade')}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200"
              >
                Check Incoming Trades
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
