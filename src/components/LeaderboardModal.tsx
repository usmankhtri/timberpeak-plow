import { useCallback, useEffect, useState } from 'react';
import { CalendarClock, RefreshCw, Trophy, UserCircle2, X } from 'lucide-react';
import { fetchLeaderboard, LeaderboardRow, LeaderboardSort } from '../firebase/players';
import { getLeaderboardTierBadge, getWeeklySeasonInfo } from '../game/missions';

interface LeaderboardModalProps {
  currentUid: string | null;
  currentUsername: string;
  onOpenAccount: () => void;
  onClose: () => void;
}

const SORT_TABS: Array<{ id: LeaderboardSort; label: string }> = [
  { id: 'lifetimeCash', label: 'Lifetime $' },
  { id: 'rebirths', label: 'Rebirths' },
  { id: 'bestScore', label: 'Best Shift' },
  { id: 'totalSnowCleared', label: 'Snow m³' },
];

export function LeaderboardModal({
  currentUid,
  currentUsername,
  onOpenAccount,
  onClose,
}: LeaderboardModalProps) {
  const [sortBy, setSortBy] = useState<LeaderboardSort>('lifetimeCash');
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (sort: LeaderboardSort) => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchLeaderboard(sort);
      setRows(data);
    } catch {
      setError('Unable to reach global leaderboard right now. Check connection and retry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(sortBy);
  }, [sortBy, load]);

  const formatMetric = (row: LeaderboardRow) => {
    if (sortBy === 'lifetimeCash') return `$${row.lifetimeCash.toLocaleString()}`;
    if (sortBy === 'rebirths') return `R${row.rebirths}`;
    if (sortBy === 'bestScore') return `$${row.bestScore.toLocaleString()}`;
    return `${row.totalSnowCleared.toLocaleString()} m³`;
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4"
      style={{ backgroundColor: 'rgba(14, 21, 29, 0.78)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Global Leaderboard"
    >
      <div
        className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl border-2 border-[#f5b027]/40 p-4 sm:p-6 text-[#f7f2e8] shadow-2xl"
        style={{ backgroundColor: '#1f2a36' }}
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#f59e0b]/20 flex items-center justify-center text-[#fbbf24]">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-[#fdf8f0]">
                Global Leaderboard
              </h2>
              <p className="text-xs text-[#9ec5e6]">
                Top Timberpeak drivers worldwide
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Refresh Leaderboard"
              onClick={() => void load(sortBy)}
              className="w-9 h-9 rounded-xl bg-[#2d3b4b] hover:bg-[#3a4b5f] flex items-center justify-center cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              aria-label="Close Leaderboard"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-[#2d3b4b] hover:bg-[#3a4b5f] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Weekly Season Banner */}
        <div className="mt-3 rounded-xl bg-gradient-to-r from-[#1e3a5f] to-[#1e293b] border border-[#38bdf8]/35 px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-extrabold text-[#e0f2fe]">
            <CalendarClock className="w-4 h-4 text-[#38bdf8]" />
            <span>{getWeeklySeasonInfo().label} · Weekly Ladder</span>
          </div>
          <span className="font-bold text-[#fde68a] tabular-nums">
            {getWeeklySeasonInfo().timeLeftLabel}
          </span>
        </div>

        {/* Sort Tabs */}
        <div className="mt-3.5 grid grid-cols-4 gap-1 rounded-xl bg-[#16202a] p-1">
          {SORT_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSortBy(t.id)}
              className={`py-1.5 rounded-lg text-[11px] sm:text-xs font-bold cursor-pointer transition-colors ${
                sortBy === t.id ? 'bg-[#b8372b] text-[#fdf8f0]' : 'text-[#9ec5e6] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* List Body */}
        <div className="mt-3 flex-1 overflow-y-auto space-y-1.5 min-h-48 pr-0.5">
          {loading ? (
            <div className="py-12 text-center text-sm font-semibold text-[#9ec5e6]">
              Loading rankings...
            </div>
          ) : error ? (
            <div className="rounded-xl bg-[#7f1d1d]/50 border border-[#f87171]/30 p-4 text-center text-xs font-semibold text-[#fca5a5]">
              {error}
            </div>
          ) : rows.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <div className="text-sm font-bold text-[#fde68a]">No drivers ranked yet!</div>
              <p className="text-xs text-[#9ec5e6]">
                Claim a unique username in your profile to become #1 in Timberpeak.
              </p>
            </div>
          ) : (
            rows.map((row, idx) => {
              const isMe = (currentUid && row.uid === currentUid) || (currentUsername && row.username.toLowerCase() === currentUsername.toLowerCase());
              const rankBadge = idx === 0 ? 'bg-[#f5b027] text-[#1a222c]' : idx === 1 ? 'bg-[#cbd5e1] text-[#1e293b]' : idx === 2 ? 'bg-[#d97706] text-white' : 'bg-[#16202a] text-[#9ec5e6]';
              const tier = getLeaderboardTierBadge(row.rebirths, row.lifetimeCash);
              return (
                <div
                  key={row.uid}
                  className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 tabular-nums ${
                    isMe ? 'bg-[#2f4558] border border-[#f5b027]/60' : 'bg-[#283545]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`w-7 h-7 shrink-0 rounded-lg text-xs font-extrabold flex items-center justify-center ${rankBadge}`}>
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap text-sm font-extrabold text-[#fdf8f0]">
                        <span className="truncate">@{row.username}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wide ${tier.colorClass}`}>
                          {tier.label}
                        </span>
                        {isMe && <span className="text-[10px] text-[#fde68a]">(YOU)</span>}
                      </div>
                      <div className="text-[11px] font-semibold text-[#9ec5e6]">
                        Lv.{row.level} · R{row.rebirths} · {row.totalSnowCleared.toLocaleString()} m³
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 text-sm sm:text-base font-extrabold text-[#fde68a]">
                    {formatMetric(row)}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2 flex-wrap">
          <button
            type="button"
            onClick={onOpenAccount}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#283545] hover:bg-[#344559] text-xs font-bold text-[#fde68a] cursor-pointer"
          >
            <UserCircle2 className="w-4 h-4" />
            <span>{currentUsername ? `Profile (@${currentUsername})` : 'Claim Username'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#b8372b] hover:bg-[#a02c22] text-xs sm:text-sm font-bold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
