import { Check, Lock, Truck, X } from 'lucide-react';
import { FLEET_RIGS, canUnlockRig } from '../game/fleet';
import { RigId } from '../game/types';

interface FleetShopModalProps {
  cash: number;
  rebirths: number;
  unlockedRigs: RigId[];
  activeRig: RigId;
  onSelectRig: (id: RigId) => void;
  onClose: () => void;
}

function StatBar({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <div className="flex items-center gap-2 text-[11px] tabular-nums">
      <span className="w-12 text-[#93c5fd] shrink-0">{label}</span>
      <div className="flex-1 h-1.5 rounded-full bg-black/40 overflow-hidden">
        <div className="h-full bg-[#38bdf8] rounded-full" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function FleetShopModal({
  cash,
  rebirths,
  unlockedRigs,
  activeRig,
  onSelectRig,
  onClose,
}: FleetShopModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5"
      style={{ backgroundColor: 'rgba(8, 16, 28, 0.80)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Truck Shop"
    >
      <div
        className="station w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-[#38bdf8]/40 p-4 sm:p-5 text-[#f7f2e8] shadow-2xl overflow-hidden"
        style={{ backgroundColor: '#132030' }}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0ea5e9] text-[#082f49] flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-[#e0f2fe] leading-tight">
                Truck Shop
              </h2>
              <p className="text-xs font-bold text-[#7dd3fc] tabular-nums">
                Balance: ${cash.toLocaleString()} · Rebirth {rebirths}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close Truck Shop"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-white/8 hover:bg-white/15 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Vehicle Cards */}
        <div className="flex-1 min-h-0 overflow-y-auto mt-3 pr-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {FLEET_RIGS.map((rig) => {
            const owned = unlockedRigs.includes(rig.id);
            const equipped = activeRig === rig.id;
            const buyable = canUnlockRig(rig, cash, rebirths, unlockedRigs);
            const lockedByRebirth = !owned && rig.minRebirths > rebirths && cash < rig.cost * 1.15;
            const swatch = `#${rig.bodyHex.toString(16).padStart(6, '0')}`;
            const trimSwatch = `#${rig.trimHex.toString(16).padStart(6, '0')}`;

            return (
              <div
                key={rig.id}
                className={`flex flex-col justify-between rounded-xl p-4 border transition-colors ${
                  equipped
                    ? 'bg-[#17324a] border-[#38bdf8]/70'
                    : 'bg-[#1a2b3f] border-white/10'
                }`}
              >
                <div>
                  {/* Stylized Rig Preview Card */}
                  <div
                    className="h-16 rounded-xl flex items-center justify-between px-4 border border-white/15"
                    style={{
                      background: `linear-gradient(135deg, ${swatch} 0%, #0f172a 100%)`,
                    }}
                  >
                    <Truck className="w-9 h-9 drop-shadow-md" style={{ color: trimSwatch }} />
                    {equipped ? (
                      <span className="flex items-center gap-1 text-xs font-extrabold text-[#e0f2fe]">
                        <Check className="w-4 h-4 text-[#38bdf8]" /> Equipped
                      </span>
                    ) : lockedByRebirth ? (
                      <span className="flex items-center gap-1 text-xs font-bold text-[#fde68a]">
                        <Lock className="w-3.5 h-3.5" /> R{rig.minRebirths}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-3">
                    <h3 className="text-base font-extrabold text-[#f0f9ff]">{rig.name}</h3>
                    <p className="text-xs text-[#93c5fd] mt-0.5">{rig.tagline}</p>
                  </div>

                  <div className="mt-3 space-y-1.5">
                    <StatBar label="Speed" value={rig.speedMult} max={1.3} />
                    <StatBar label="Blade" value={rig.bladeScaleX} max={1.45} />
                    <StatBar label="Hopper" value={rig.hopperMult} max={1.9} />
                    <StatBar label="Boost" value={rig.boostMult} max={1.45} />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={equipped || (!owned && !buyable)}
                  onClick={() => onSelectRig(rig.id)}
                  className={`mt-4 w-full h-11 rounded-xl font-extrabold text-sm tabular-nums transition-colors ${
                    equipped
                      ? 'bg-[#0284c7] text-white cursor-default'
                      : owned
                        ? 'bg-[#10b981] hover:bg-[#34d399] text-[#052e16] cursor-pointer shadow-[0_3px_0_#047857]'
                        : buyable
                          ? 'bg-[#f59e0b] hover:bg-[#fbbf24] text-[#1a140c] cursor-pointer shadow-[0_3px_0_#b45309]'
                          : 'bg-white/6 text-[#647b91] cursor-not-allowed'
                  }`}
                >
                  {equipped
                    ? 'Active Truck'
                    : owned
                      ? 'Equip Truck'
                      : lockedByRebirth
                        ? `Requires Rebirth ${rig.minRebirths}`
                        : `Buy · $${rig.cost.toLocaleString()}`}
                </button>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="station-footer shrink-0 mt-3 pt-2.5 border-t border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/18 text-[#e0f2fe] text-sm font-bold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
