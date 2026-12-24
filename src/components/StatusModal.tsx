import { ShiftSummary } from '../game/types';

interface PauseModalProps {
  clearedPct: number;
  shiftCash: number;
  onResume: () => void;
  onOpenShop: () => void;
  onOpenSettings: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function PauseModal({
  clearedPct,
  shiftCash,
  onResume,
  onOpenShop,
  onOpenSettings,
  onRestart,
  onTitle,
}: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(18, 25, 34, 0.72)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Game Paused"
    >
      <div
        className="w-full max-w-sm rounded-2xl border-2 border-white/15 p-6 text-center text-[#f7f2e8] shadow-2xl"
        style={{ backgroundColor: '#1f2a36' }}
      >
        <h2 className="text-2xl font-extrabold text-[#fdf8f0]">Paused</h2>

        <div className="mt-4 grid grid-cols-2 gap-3 tabular-nums">
          <div className="rounded-xl bg-[#283545] py-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#9ec5e6]">
              Cleared
            </div>
            <div className="text-2xl font-extrabold">{clearedPct}%</div>
          </div>
          <div className="rounded-xl bg-[#283545] py-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#fcd34d]">
              Shift Cash
            </div>
            <div className="text-2xl font-extrabold text-[#fde68a]">${shiftCash.toLocaleString()}</div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 rounded-xl bg-[#b8372b] hover:bg-[#a02c22] font-bold text-[#fdf8f0] shadow-[0_4px_0_#761e17] cursor-pointer"
          >
            Resume
          </button>
          <button
            type="button"
            onClick={onOpenShop}
            className="w-full py-2.5 rounded-xl bg-[#f59e0b] hover:bg-[#fbbf24] font-bold text-[#1a222c] cursor-pointer"
          >
            Shop & Rebirth
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full py-2.5 rounded-xl bg-[#283545] hover:bg-[#344559] font-semibold text-[#9ec5e6] cursor-pointer"
          >
            Settings
          </button>
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onRestart}
              className="py-2.5 rounded-xl bg-[#2d3b4b] hover:bg-[#3a4b5f] text-sm font-semibold cursor-pointer"
            >
              Restart Shift
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="py-2.5 rounded-xl bg-[#2d3b4b] hover:bg-[#3a4b5f] text-sm font-semibold cursor-pointer"
            >
              Main Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface SummaryModalProps {
  summary: ShiftSummary;
  onNext: () => void;
  onRetry: () => void;
  onOpenShop: () => void;
}

export function SummaryModal({ summary, onNext, onRetry, onOpenShop }: SummaryModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(18, 25, 34, 0.74)' }}
      role="dialog"
      aria-modal="true"
      aria-label={summary.victory ? 'Shift Complete' : 'Shift Ended'}
    >
      <div
        className="w-full max-w-md rounded-2xl border-2 border-[#f5b027]/50 p-6 text-center text-[#f7f2e8] shadow-2xl"
        style={{ backgroundColor: '#1f2a36' }}
      >
        <div className="text-xs font-bold uppercase tracking-widest text-[#fcd34d]">
          Storm {summary.stormLevel} {summary.rebirths > 0 ? `· Rebirth ${summary.rebirths}` : ''}
        </div>
        <h2 className="mt-1 text-3xl font-extrabold text-[#fdf8f0]">
          {summary.victory ? 'Roads Cleared!' : 'Shift Complete'}
        </h2>

        <div className="mt-5 grid grid-cols-3 gap-2.5 tabular-nums">
          <div className="rounded-xl bg-[#283545] py-3 px-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#9ec5e6]">
              Cleared
            </div>
            <div className="text-2xl font-extrabold">{summary.clearedPct}%</div>
          </div>
          <div className="rounded-xl bg-[#283545] py-3 px-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#fcd34d]">
              Earned
            </div>
            <div className="text-2xl font-extrabold text-[#fde68a]">${summary.shiftCash.toLocaleString()}</div>
          </div>
          <div className="rounded-xl bg-[#283545] py-3 px-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#f8a5a5]">
              Best Combo
            </div>
            <div className="text-2xl font-extrabold">×{summary.bestCombo}</div>
          </div>
        </div>

        <div className="mt-3 text-xs text-[#adc2d6] tabular-nums">
          Sold {summary.snowSold} m³ · +{summary.xpGained} XP · Lv.{summary.level}
        </div>
        <div className="mt-1 text-xs text-[#9ec5e6] tabular-nums">
          Bonus +${summary.bonusCash.toLocaleString()} · Bank ${summary.totalCash.toLocaleString()} · Best ${summary.bestScore.toLocaleString()}
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          {summary.victory ? (
            <button
              type="button"
              data-start="true"
              onClick={onNext}
              className="w-full py-3.5 rounded-xl bg-[#b8372b] hover:bg-[#a02c22] font-bold text-[#fdf8f0] text-base shadow-[0_4px_0_#761e17] cursor-pointer"
            >
              Next Storm
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onRetry}
              className="w-full py-3.5 rounded-xl bg-[#b8372b] hover:bg-[#a02c22] font-bold text-[#fdf8f0] text-base shadow-[0_4px_0_#761e17] cursor-pointer"
            >
              Try Again
            </button>
          )}
          <button
            type="button"
            onClick={onOpenShop}
            className="w-full py-2.5 rounded-xl bg-[#f59e0b] hover:bg-[#fbbf24] font-bold text-[#1a222c] cursor-pointer"
          >
            Shop & Rebirth
          </button>
        </div>
      </div>
    </div>
  );
}
