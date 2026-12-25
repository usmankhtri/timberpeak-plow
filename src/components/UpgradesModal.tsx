import { useState } from 'react';
import { Building2, Gauge, Radio, Wrench, X } from 'lucide-react';
import {
  UPGRADE_DEFS,
  canPurchaseUpgrade,
  getUpgradeCost,
} from '../game/rules';
import { QuestItem, UpgradeId, UpgradeLevels } from '../game/types';

type UpgradeTabId = 'truck' | 'depot' | 'towers';

interface UpgradesModalProps {
  cash: number;
  upgrades: UpgradeLevels;
  quests: QuestItem[];
  onBuy: (id: UpgradeId) => void;
  onBuyMax: (id: UpgradeId) => void;
  onClaimQuest: (id: string) => void;
  onClose: () => void;
}

const TABS: Array<{ id: UpgradeTabId; label: string }> = [
  { id: 'truck', label: 'Truck' },
  { id: 'depot', label: 'Depot' },
  { id: 'towers', label: 'Towers' },
];

function getMaxBuyPreview(id: UpgradeId, cash: number, upgrades: UpgradeLevels): { levels: number; cost: number } {
  const def = UPGRADE_DEFS.find((d) => d.id === id);
  if (!def) return { levels: 0, cost: 0 };
  let rem = cash;
  let lvl = upgrades[id];
  let bought = 0;
  let spent = 0;
  while (lvl < def.maxLevel) {
    const next = getUpgradeCost(id, lvl);
    if (rem < next) break;
    rem -= next;
    spent += next;
    lvl += 1;
    bought += 1;
  }
  return { levels: bought, cost: spent };
}

export function UpgradesModal({
  cash,
  upgrades,
  quests,
  onBuy,
  onBuyMax,
  onClaimQuest,
  onClose,
}: UpgradesModalProps) {
  const [tab, setTab] = useState<UpgradeTabId>('truck');
  const items = UPGRADE_DEFS.filter((d) => d.tab === tab);
  const readyQuest = quests.find((q) => !q.claimed && q.progress >= q.target);

  const renderIcon = (t: UpgradeTabId) => {
    if (t === 'truck') return <Gauge className="w-4 h-4 text-[#fbbf24]" />;
    if (t === 'depot') return <Building2 className="w-4 h-4 text-[#fbbf24]" />;
    return <Radio className="w-4 h-4 text-[#fbbf24]" />;
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5"
      style={{ backgroundColor: 'rgba(20, 14, 8, 0.80)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Upgrades"
    >
      <div
        className="station w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-[#f59e0b]/40 p-4 sm:p-5 text-[#f7f2e8] shadow-2xl overflow-hidden"
        style={{ backgroundColor: '#1f1a14' }}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#f59e0b] text-[#1a140c] flex items-center justify-center shrink-0">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-[#fef3c7] leading-tight">
                Upgrades
              </h2>
              <p className="text-xs font-bold text-[#fde68a] tabular-nums">
                Balance: ${cash.toLocaleString()}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close Upgrades"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-white/8 hover:bg-white/15 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Ready Quest Banner */}
        {readyQuest && (
          <button
            type="button"
            onClick={() => onClaimQuest(readyQuest.id)}
            className="shrink-0 mt-3 w-full rounded-xl bg-[#064e3b] hover:bg-[#065f46] border border-[#34d399]/40 px-3.5 py-2 flex items-center justify-between text-xs font-bold text-[#a7f3d0] cursor-pointer"
          >
            <span>Quest complete: {readyQuest.label}</span>
            <span className="text-[#4ade80]">Claim +${readyQuest.rewardCash}</span>
          </button>
        )}

        {/* 3 Focused Tabs */}
        <div className="shop-tabs shrink-0 mt-3 grid grid-cols-3 gap-1.5 rounded-xl bg-[#071828] p-1">
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                aria-pressed={active}
                type="button"
                onClick={() => setTab(t.id)}
                className={`py-2 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#f59e0b] text-[#1a140c]'
                    : 'text-[#d3e4f2] hover:text-white'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Upgrade list */}
        <div className="upgrade-list flex-1 min-h-0 overflow-y-auto mt-3 pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {items.map((def) => {
            const level = upgrades[def.id];
            const isMax = level >= def.maxLevel;
            const cost = getUpgradeCost(def.id, level);
            const affordable = canPurchaseUpgrade(def.id, cash, upgrades);
            const maxPreview = getMaxBuyPreview(def.id, cash, upgrades);
            const pct = Math.min(100, Math.round((level / def.maxLevel) * 100));

            return (
              <div
                key={def.id}
                className="flex flex-col justify-between rounded-xl bg-[#19354b] border border-white/10 p-3.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#10283a] flex items-center justify-center shrink-0">
                        {renderIcon(tab)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold text-[#fef3c7] truncate">
                          {def.name}
                        </div>
                        <div className="text-[11px] font-semibold text-[#fbbf24] tabular-nums">
                          Lv. {level}/{def.maxLevel} · {def.perLevelLabel}
                        </div>
                      </div>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-[#d3e4f2] leading-snug">{def.role}</p>

                  {/* Level Progress Bar */}
                  <div className="mt-2.5 h-2 rounded-full bg-black/40 overflow-hidden">
                    <div
                      className="h-full bg-[#f59e0b] transition-all duration-150"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!affordable}
                    onClick={() => onBuy(def.id)}
                    className={`flex-1 h-10 rounded-xl font-extrabold text-xs tabular-nums transition-colors ${
                      isMax
                        ? 'bg-white/8 text-[#9f8f7a] cursor-default'
                        : affordable
                          ? 'bg-[#10b981] hover:bg-[#34d399] text-[#052e16] cursor-pointer shadow-[0_2px_0_#047857]'
                          : 'bg-white/6 text-[#dbedfc] cursor-not-allowed'
                    }`}
                  >
                    {isMax ? 'MAXED' : `Buy · $${cost.toLocaleString()}`}
                  </button>
                  {!isMax && maxPreview.levels > 1 && (
                    <button
                      type="button"
                      onClick={() => onBuyMax(def.id)}
                      className="h-10 px-3 rounded-xl font-extrabold text-xs tabular-nums bg-[#f59e0b] hover:bg-[#fbbf24] text-[#1a140c] cursor-pointer whitespace-nowrap"
                    >
                      Max +{maxPreview.levels}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="station-footer shrink-0 mt-3 pt-2.5 border-t border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/18 text-[#fef3c7] text-sm font-bold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
