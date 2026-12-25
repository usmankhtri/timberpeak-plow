import { ArrowRight, Archive, DollarSign, TrendingDown, TrendingUp, X } from 'lucide-react';
import { MarketState } from '../game/types';

interface SellModalProps {
  cash: number;
  snowLoad: number;
  hopperCapacity: number;
  pendingSaleBonus: number;
  siloStored: number;
  siloCapacity: number;
  marketPrice: number;
  marketLabel: MarketState['demandLabel'];
  marketTrend: MarketState['trend'];
  weatherCashMult: number;
  rebirthMult: number;
  onSellHopper: () => void;
  onStoreSilo: () => void;
  onSellSilo: () => void;
  onClose: () => void;
}

export function SellModal({
  cash,
  snowLoad,
  hopperCapacity,
  pendingSaleBonus,
  siloStored,
  siloCapacity,
  marketPrice,
  marketLabel,
  marketTrend,
  weatherCashMult,
  rebirthMult,
  onSellHopper,
  onStoreSilo,
  onSellSilo,
  onClose,
}: SellModalProps) {
  const hopperPct = Math.min(100, Math.round((snowLoad / Math.max(1, hopperCapacity)) * 100));
  const siloPct = Math.min(100, Math.round((siloStored / Math.max(1, siloCapacity)) * 100));
  const canSellHopper = snowLoad >= 1;
  const canStoreSilo = snowLoad >= 1 && siloStored < siloCapacity;
  const canSellSilo = siloStored >= 1;

  const estHopperCash = Math.round(
    Math.round(snowLoad) * marketPrice * weatherCashMult * rebirthMult + pendingSaleBonus,
  );
  const estSiloCash = Math.round(Math.round(siloStored) * marketPrice * 1.12 * rebirthMult);

  const trendClass =
    marketTrend === 'up'
      ? 'text-[#4ade80]'
      : marketTrend === 'down'
        ? 'text-[#f87171]'
        : 'text-[#cbd5e1]';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5"
      style={{ backgroundColor: 'rgba(6, 20, 15, 0.78)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Sell Station"
    >
      <div
        className="station w-full max-w-md max-h-[90vh] flex flex-col rounded-2xl border border-[#34d399]/35 p-4 sm:p-5 text-[#f7f2e8] shadow-2xl overflow-hidden"
        style={{ backgroundColor: '#11221e' }}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#10b981] text-[#052e16] flex items-center justify-center shrink-0">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-[#ecfdf5] leading-tight">
                Sell Station
              </h2>
              <p className="text-xs text-[#86efac] tabular-nums">
                Balance: ${cash.toLocaleString()}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close Sell Station"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-white/8 hover:bg-white/15 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Market Rate Strip */}
        <div className="shrink-0 mt-3 rounded-xl bg-[#0b1714] px-3.5 py-2.5 flex items-center justify-between text-xs tabular-nums">
          <div>
            <span className="text-[#94a3b8]">Snow Rate · </span>
            <span className="font-bold text-[#ecfdf5]">{marketLabel}</span>
          </div>
          <div className={`flex items-center gap-1 font-extrabold ${trendClass}`}>
            {marketTrend === 'up' && <TrendingUp className="w-3.5 h-3.5" />}
            {marketTrend === 'down' && <TrendingDown className="w-3.5 h-3.5" />}
            <span>${marketPrice.toFixed(2)}/m³</span>
          </div>
        </div>

        {/* Scrollable Cards */}
        <div className="flex-1 min-h-0 overflow-y-auto mt-3 space-y-3 pr-0.5">
          {/* Truck Hopper Card */}
          <div className="rounded-xl bg-[#18312b] border border-[#34d399]/25 p-4 tabular-nums">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-bold text-[#ecfdf5]">Truck Snow Load</span>
              <span className="text-base font-extrabold text-[#6ee7b7]">
                {Math.round(snowLoad)} / {hopperCapacity} m³
              </span>
            </div>
            <div className="mt-2 h-2.5 rounded-full bg-black/40 overflow-hidden">
              <div
                className={`h-full transition-all duration-150 ${
                  hopperPct >= 99 ? 'bg-[#fb923c]' : 'bg-[#10b981]'
                }`}
                style={{ width: `${Math.max(0, hopperPct)}%` }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-[#a7f3d0]">
              <span>Order &amp; drift bonus</span>
              <span className="font-bold text-[#fde047]">
                +${Math.round(pendingSaleBonus).toLocaleString()}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between text-xs text-[#a7f3d0]">
              <span>Estimated payout</span>
              <span className="text-sm font-extrabold text-[#4ade80]">
                {canSellHopper ? `+$${estHopperCash.toLocaleString()}` : '$0'}
              </span>
            </div>

            <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
              <button
                type="button"
                disabled={!canSellHopper}
                onClick={onSellHopper}
                className={`h-11 px-4 rounded-xl text-sm font-extrabold flex items-center justify-center gap-1.5 transition-colors ${
                  canSellHopper
                    ? 'bg-[#10b981] hover:bg-[#34d399] text-[#052e16] cursor-pointer shadow-[0_3px_0_#047857]'
                    : 'bg-white/8 text-[#647b74] cursor-not-allowed'
                }`}
              >
                <span>Sell Load</span>
                {canSellHopper && <ArrowRight className="w-4 h-4" />}
              </button>
              <button
                type="button"
                disabled={!canStoreSilo}
                onClick={onStoreSilo}
                className={`h-11 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  canStoreSilo
                    ? 'bg-[#f59e0b] hover:bg-[#fbbf24] text-[#1a222c] cursor-pointer'
                    : 'bg-white/8 text-[#647b74] cursor-not-allowed'
                }`}
              >
                <Archive className="w-3.5 h-3.5" />
                <span>Store</span>
              </button>
            </div>
          </div>

          {/* Bulk Silo Card */}
          <div className="rounded-xl bg-[#18312b] border border-white/10 p-4 tabular-nums">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-bold text-[#fef3c7]">Bulk Snow Silo</span>
              <span className="text-base font-extrabold text-[#fbbf24]">
                {Math.round(siloStored)} / {siloCapacity} m³
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#94a3b8]">
              Hold snow for Blizzard Booms to earn +12% extra cash
            </p>
            <div className="mt-2 h-2 rounded-full bg-black/40 overflow-hidden">
              <div
                className="h-full bg-[#f59e0b] transition-all duration-150"
                style={{ width: `${Math.max(0, siloPct)}%` }}
              />
            </div>

            <button
              type="button"
              disabled={!canSellSilo}
              onClick={onSellSilo}
              className={`mt-3 w-full h-10 rounded-xl text-xs font-extrabold transition-colors ${
                canSellSilo
                  ? 'bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#082f49] cursor-pointer'
                  : 'bg-white/8 text-[#647b74] cursor-not-allowed'
              }`}
            >
              {canSellSilo ? `Sell Silo (+$${estSiloCash.toLocaleString()})` : 'Silo Empty'}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="station-footer shrink-0 mt-3 pt-2.5 border-t border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/18 text-[#ecfdf5] text-sm font-bold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
