import { useState } from 'react';
import { ArrowRight, Check, RotateCcw } from 'lucide-react';
import {
  UPGRADE_DEFS,
  canPurchaseUpgrade,
  getRebirthMultiplier,
  getUpgradeCost,
} from '../game/rules';
import { UpgradeId } from '../game/types';

import type { DriveProps } from './HudOverlay';
import { Depot, dollars } from './Depot';
import { FLEET_RIGS } from '../game/fleet';

export function RebirthModal({snap,game}:DriveProps) {
  const {cash,rebirths,rebirthMult,rebirthCost,canRebirth,upgrades}=snap;
  const onRebirth=()=>game.triggerRebirth();
  const onBuyPerk=(id:UpgradeId)=>game.purchaseUpgrade(id);
  const [confirming, setConfirming] = useState(false);
  const nextTruck = FLEET_RIGS.find(r=>r.minRebirths===rebirths+1 && !snap.unlockedRigs.includes(r.id));
  const nextMult = getRebirthMultiplier(rebirths + 1);
  const pct = Math.min(100, Math.round((cash / Math.max(1, rebirthCost)) * 100));
  const prestigePerks = UPGRADE_DEFS.filter((d) => d.tab === 'prestige');

  const handleConfirm = () => {
    setConfirming(false);
    onRebirth();
  };

  return <Depot snap={snap} game={game} title="Rebirth Shrine" rig={nextTruck?.id} subtitle={'Rebirth '+rebirths+' · ×'+rebirthMult+' cash & XP'}>
    <div className="inventory space-y-4">
          {nextTruck && <article className="rebirth-truck">
            <small>Rebirth {rebirths+1} · New in Shop</small>
            <h4>{nextTruck.name}</h4>
            Available at level {nextTruck.minLevel} for {dollars(nextTruck.cost)} after rebirth.
          </article>}
          <div className="rounded-xl bg-[#2c1d45] border border-[#a855f7]/40 p-4 text-center">
            <div className="flex items-center justify-center gap-3 tabular-nums">
              <div>
                <div className="text-[11px] font-bold text-[#d8b4fe]">Now</div>
                <div className="text-2xl font-extrabold text-white">×{rebirthMult}</div>
              </div>
              <ArrowRight className="w-5 h-5 text-[#fbbf24]" />
              <div>
                <div className="text-[11px] font-bold text-[#fde047]">Next</div>
                <div className="text-2xl font-extrabold text-[#fbbf24]">×{nextMult}</div>
              </div>
            </div>

            <div className="mt-3 text-xs font-bold text-[#e9d5ff] tabular-nums">
              ${cash.toLocaleString()} / ${rebirthCost.toLocaleString()} ({pct}%)
            </div>
            <div className="mt-1.5 h-3 rounded-full bg-black/45 overflow-hidden">
              <div
                className="h-full bg-[#fbbf24] transition-all duration-200"
                style={{ width: `${pct}%` }}
              />
            </div>

            {/* Honest Keep vs Reset Comparison */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 text-left text-xs">
              <div className="rounded-lg bg-black/25 p-2.5">
                <div className="flex items-center gap-1 font-bold text-[#fda4af]">
                  <RotateCcw className="w-3.5 h-3.5" /> Resets
                </div>
                <ul className="mt-1 space-y-0.5 text-[#cbd5e1]">
                  <li>Cash balance</li>
                  <li>Stored silo snow</li>
                  <li>Workshop levels &amp; perks</li>
                </ul>
              </div>
              <div className="rounded-lg bg-black/25 p-2.5">
                <div className="flex items-center gap-1 font-bold text-[#86efac]">
                  <Check className="w-3.5 h-3.5" /> Keeps Forever
                </div>
                <ul className="mt-1 space-y-0.5 text-[#cbd5e1]">
                  <li>Trucks &amp; fitted kits</li>
                  <li>Rank XP &amp; badges</li>
                  <li>+{Math.round((nextMult - rebirthMult) * 100)}% cash boost</li>
                </ul>
              </div>
            </div>

            {/* 2-Step Safe Rebirth Trigger */}
            {!confirming ? (
              <button
                type="button"
                disabled={!canRebirth}
                onClick={() => setConfirming(true)}
                className={`mt-4 w-full h-12 rounded-xl font-extrabold text-sm tabular-nums transition-colors ${
                  canRebirth
                    ? 'bg-[#fbbf24] hover:bg-[#fde047] text-[#1a140c] cursor-pointer shadow-[0_3px_0_#b45309]'
                    : 'bg-white/8 text-[#9a8cb5] cursor-not-allowed'
                }`}
              >
                {canRebirth ? `Rebirth Now (×${nextMult})` : `Need $${(rebirthCost - cash).toLocaleString()} More`}
              </button>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="h-12 rounded-xl bg-white/12 hover:bg-white/20 text-sm font-bold text-[#f3e8ff] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  className="h-12 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-[#052e16] text-sm font-extrabold cursor-pointer shadow-[0_3px_0_#047857]"
                >
                  Confirm Rebirth
                </button>
              </div>
            )}
          </div>

          {/* Special Prestige Perks */}
          <div>
            <h3 className="text-xs font-extrabold text-[#d8b4fe] mb-2">
              Special Perks
            </h3>
            <div className="space-y-2">
              {prestigePerks.map((def) => {
                const level = upgrades[def.id];
                const isMax = level >= def.maxLevel;
                const cost = getUpgradeCost(def.id, level);
                const affordable = canPurchaseUpgrade(def.id, cash, upgrades);
                return (
                  <div
                    key={def.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-[#271b3b] border border-white/8 px-3.5 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-[#f3e8ff] truncate">
                        {def.name} · <span className="text-[#fbbf24]">Lv.{level}/{def.maxLevel}</span>
                      </div>
                      <div className="text-xs text-[#c4b5fd] truncate">{def.role}</div>
                    </div>
                    <button
                      type="button"
                      disabled={!affordable}
                      onClick={() => onBuyPerk(def.id)}
                      className={`shrink-0 min-w-20 h-9 px-3 rounded-lg font-extrabold text-xs tabular-nums ${
                        isMax
                          ? 'bg-white/8 text-[#9a8cb5] cursor-default'
                          : affordable
                            ? 'bg-[#a855f7] hover:bg-[#c084fc] text-white cursor-pointer'
                            : 'bg-white/6 text-[#7d6f96] cursor-not-allowed'
                      }`}
                    >
                      {isMax ? 'MAX' : `$${cost.toLocaleString()}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

    </div>
  </Depot>;
}
