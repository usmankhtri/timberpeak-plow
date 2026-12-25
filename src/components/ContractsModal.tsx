import { CheckCircle2, CloudSnow, Lock, Map, Moon, Play, Sun, Sunrise, Wind, X } from 'lucide-react';
import { CONTRACTS, isContractUnlocked } from '../game/contracts';

interface ContractsModalProps {
  activeContractId: string;
  completedContracts: string[];
  level: number;
  lifetimeCash: number;
  onSelectContract: (id: string) => void;
  onClose: () => void;
}

export function ContractsModal({
  activeContractId,
  completedContracts,
  level,
  lifetimeCash,
  onSelectContract,
  onClose,
}: ContractsModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4"
      style={{ backgroundColor: 'rgba(14, 21, 29, 0.8)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Timberpeak Valley Contracts"
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border-2 border-[#38bdf8]/40 p-4 sm:p-5 text-[#f7f2e8] shadow-2xl"
        style={{ backgroundColor: '#1f2a36' }}
      >
        <div className="jobs-header flex items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0284c7]/25 flex items-center justify-center text-[#38bdf8]">
              <Map className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-[#fdf8f0]">
                Valley Contracts
              </h2>
              <p className="text-xs text-[#9ec5e6]">
                Plow the gold dots inside the ring. Starting a job replaces this drive.
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close Contracts"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[#2d3b4b] hover:bg-[#3a4b5f] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-3.5 space-y-2.5">
          {CONTRACTS.map((c) => {
            const unlocked = isContractUnlocked(c, level, lifetimeCash);
            const active = c.id === activeContractId;
            const completed = completedContracts.includes(c.id);
            const MoodIcon = c.mood === 'noon' ? Sun : c.mood === 'dusk' ? Moon : Sunrise;
            const WeatherIcon = c.weather === 'sunny' ? Sun : c.weather === 'blizzard' ? Wind : CloudSnow;

            return (
              <div
                key={c.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl px-4 py-3 border transition-colors ${
                  active
                    ? 'bg-[#213a4d] border-[#38bdf8]/70'
                    : unlocked
                      ? 'bg-[#283545] border-white/5'
                      : 'bg-[#17212b] border-white/5 opacity-75'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: c.accentHex }}
                    />
                    <span className="font-extrabold text-sm sm:text-base text-[#fdf8f0]">
                      {c.name}
                    </span>
                    <span className="text-[11px] font-extrabold text-[#4ade80] tabular-nums">
                      ×{c.cashMult} Cash
                    </span>
                    {completed && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#34d399]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Cleared
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#adc2d6] mt-0.5">{c.desc}</div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-bold text-[#9ec5e6] tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <MoodIcon className="w-3 h-3 text-[#fde047]" />
                      {c.mood.toUpperCase()}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <WeatherIcon className="w-3 h-3 text-[#7dd3fc]" />
                      {c.weather.replace('_', ' ').toUpperCase()}
                    </span>
                    <span>Depth ×{c.snowDepthMult.toFixed(2)}</span>
                    <span>
                      {c.durationSec > 0 ? `${c.durationSec}s · Target ${c.clearTargetPct}%` : 'Endless · No Timer'}
                    </span>
                  </div>
                </div>

                {unlocked ? (
                  <button
                    type="button"
                    onClick={() => onSelectContract(c.id)}
                    className={`shrink-0 flex items-center justify-center gap-1.5 min-w-28 px-4 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#10b981] hover:bg-[#34d399] text-[#052e16] shadow-[0_3px_0_#047857]'
                        : 'bg-[#f59e0b] hover:bg-[#fbbf24] text-[#1a222c] shadow-[0_3px_0_#b45309]'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{active ? 'Restart job' : c.durationSec ? 'Start job' : 'Free drive'}</span>
                  </button>
                ) : (
                  <div className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#111821] text-[#7c93aa] text-[11px] font-bold tabular-nums">
                    <Lock className="w-3.5 h-3.5" />
                    <span>
                      Lv.{c.minLevel} or ${c.minLifetimeCash.toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#b8372b] hover:bg-[#a02c22] text-sm font-bold cursor-pointer"
          >
            Back
          </button>
        </div>
      </div>
    </div>
  );
}
