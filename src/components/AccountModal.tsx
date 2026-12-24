import { useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { CheckCircle2, Cloud, LogIn, LogOut, RefreshCw, ShieldCheck, X } from 'lucide-react';
import {
  claimUsernameAndSyncProfile,
  CloudPlayerProfile,
  isUsernameAvailable,
  signInPlayerWithGoogle,
  signOutPlayer,
  validateUsernameFormat,
} from '../firebase/players';
import { HudSnapshot } from '../game/types';

interface AccountModalProps {
  snap: HudSnapshot;
  user: FirebaseUser | null;
  onProfileSynced: (profile: CloudPlayerProfile) => void;
  onClose: () => void;
}

export function AccountModal({ snap, user, onProfileSynced, onClose }: AccountModalProps) {
  const [inputName, setInputName] = useState(snap.username || '');
  const [statusMsg, setStatusMsg] = useState('');
  const [statusKind, setStatusKind] = useState<'idle' | 'ok' | 'err' | 'info'>('idle');
  const [busy, setBusy] = useState(false);

  const checkFormat = validateUsernameFormat(inputName);

  const handleSignIn = async () => {
    setBusy(true);
    setStatusKind('info');
    setStatusMsg('Opening Google Sign-In...');
    try {
      await signInPlayerWithGoogle();
      setStatusKind('ok');
      setStatusMsg('Signed in! Claim your unique driver username below.');
    } catch {
      setStatusKind('err');
      setStatusMsg('Sign-in cancelled or blocked.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOutPlayer();
      setStatusKind('info');
      setStatusMsg('Signed out. Local progress remains saved.');
    } catch {
      setStatusKind('err');
      setStatusMsg('Sign-out failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleCheckAvailability = async () => {
    if (!checkFormat.ok) {
      setStatusKind('err');
      setStatusMsg(checkFormat.reason);
      return;
    }
    setBusy(true);
    setStatusKind('info');
    setStatusMsg('Checking availability...');
    try {
      const free = await isUsernameAvailable(checkFormat.clean, user?.uid);
      if (free) {
        setStatusKind('ok');
        setStatusMsg(`"${checkFormat.clean}" is available!`);
      } else {
        setStatusKind('err');
        setStatusMsg(`"${checkFormat.clean}" is already taken.`);
      }
    } catch {
      setStatusKind('err');
      setStatusMsg('Could not check right now. Sign in or retry when online.');
    } finally {
      setBusy(false);
    }
  };

  const handleClaimAndSync = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setStatusKind('err');
      setStatusMsg('Please sign in with Google first.');
      return;
    }
    if (!checkFormat.ok) {
      setStatusKind('err');
      setStatusMsg(checkFormat.reason);
      return;
    }
    setBusy(true);
    setStatusKind('info');
    setStatusMsg('Claiming unique username & syncing stats...');
    try {
      const res = await claimUsernameAndSyncProfile(checkFormat.clean, {
        cash: snap.cash,
        lifetimeCash: snap.lifetimeCash,
        rebirths: snap.rebirths,
        level: snap.level,
        xp: snap.xp,
        stormLevel: snap.stormLevel,
        bestScore: snap.bestScore,
        totalSnowCleared: snap.totalSnowCleared,
      });
      if (res.ok && res.profile) {
        onProfileSynced(res.profile);
        setInputName(res.profile.username);
        setStatusKind('ok');
        setStatusMsg(`Saved as @${res.profile.username} & synced to global leaderboard!`);
      } else {
        setStatusKind('err');
        setStatusMsg(res.error || 'Could not claim username.');
      }
    } catch {
      setStatusKind('err');
      setStatusMsg('Sync failed. Please check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4"
      style={{ backgroundColor: 'rgba(14, 21, 29, 0.78)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Driver Account & Unique Username"
    >
      <div
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl border-2 border-[#f5b027]/40 p-5 sm:p-6 text-[#f7f2e8] shadow-2xl"
        style={{ backgroundColor: '#1f2a36' }}
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-[#fdf8f0]">
              Driver Profile
            </h2>
            <p className="text-xs text-[#9ec5e6] mt-0.5">
              Unique global username · Zero personal info shared publicly
            </p>
          </div>
          <button
            type="button"
            aria-label="Close Profile"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[#2d3b4b] hover:bg-[#3a4b5f] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Career Snapshot */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center tabular-nums">
          <div className="rounded-xl bg-[#16202a] p-2.5">
            <div className="text-[10px] font-bold uppercase text-[#9ec5e6]">Rebirths</div>
            <div className="text-lg font-extrabold text-[#fde68a]">R{snap.rebirths}</div>
          </div>
          <div className="rounded-xl bg-[#16202a] p-2.5">
            <div className="text-[10px] font-bold uppercase text-[#9ec5e6]">Level</div>
            <div className="text-lg font-extrabold">Lv.{snap.level}</div>
          </div>
          <div className="rounded-xl bg-[#16202a] p-2.5">
            <div className="text-[10px] font-bold uppercase text-[#4ade80]">Lifetime</div>
            <div className="text-sm sm:text-base font-extrabold text-[#4ade80] leading-tight pt-0.5">
              ${snap.lifetimeCash.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl bg-[#16202a] p-2.5">
            <div className="text-[10px] font-bold uppercase text-[#38bdf8]">Snow</div>
            <div className="text-sm sm:text-base font-extrabold leading-tight pt-0.5">
              {snap.totalSnowCleared.toLocaleString()} m³
            </div>
          </div>
        </div>

        {/* Auth Status */}
        <div className="mt-4 rounded-xl bg-[#283545] p-4">
          {!user ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 font-bold text-sm text-[#fdf8f0]">
                  <Cloud className="w-4 h-4 text-[#38bdf8]" />
                  <span>Cloud Save & Leaderboards</span>
                </div>
                <p className="text-xs text-[#adc2d6] mt-0.5">
                  Sign in with Google to reserve a unique username and appear on global boards.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleSignIn}
                className="shrink-0 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#b8372b] hover:bg-[#a02c22] text-sm font-bold text-[#fdf8f0] shadow-[0_3px_0_#721c15] cursor-pointer disabled:opacity-50"
              >
                <LogIn className="w-4 h-4" />
                Sign In
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-sm font-bold text-[#4ade80]">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    Connected {snap.username ? `as @${snap.username}` : '— pick a username'}
                  </span>
                </div>
                <div className="text-[11px] text-[#9ec5e6] mt-0.5">
                  Only your chosen driver name and game scores are public.
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleSignOut}
                className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#16202a] hover:bg-[#1f2e3d] text-xs font-bold text-[#fca5a5] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>

        {/* Unique Username Form */}
        <form onSubmit={handleClaimAndSync} className="mt-4 space-y-2.5">
          <label htmlFor="driver-username-input" className="block text-xs font-bold uppercase tracking-wider text-[#fde68a]">
            Unique Driver Username
          </label>
          <div className="flex gap-2">
            <input
              id="driver-username-input"
              type="text"
              maxLength={16}
              value={inputName}
              onChange={(e) => setInputName(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
              placeholder="e.g. RidgeRunner_99"
              className="flex-1 min-w-0 rounded-xl bg-[#131b24] border border-white/15 focus:border-[#f5b027] focus:outline-none px-3.5 py-2.5 text-sm font-bold text-[#fdf8f0] placeholder:text-[#60748a]"
            />
            <button
              type="button"
              disabled={busy || !user || !checkFormat.ok}
              onClick={handleCheckAvailability}
              className="px-3.5 py-2.5 rounded-xl bg-[#2d3b4b] hover:bg-[#3a4b5f] text-xs font-bold text-[#9ec5e6] cursor-pointer disabled:opacity-45"
            >
              Check
            </button>
          </div>
          <div className="text-[11px] text-[#9ec5e6]">
            3–16 characters · letters, numbers, and underscores · globally unique (case-insensitive)
          </div>

          {statusMsg && (
            <div
              className={`rounded-xl px-3 py-2 text-xs font-bold flex items-center gap-2 ${
                statusKind === 'ok'
                  ? 'bg-[#064e3b]/70 text-[#6ee7b7]'
                  : statusKind === 'err'
                    ? 'bg-[#7f1d1d]/70 text-[#fca5a5]'
                    : 'bg-[#16202a] text-[#9ec5e6]'
              }`}
              role="status"
            >
              {statusKind === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
              <span>{statusMsg}</span>
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-[#2d3b4b] hover:bg-[#3a4b5f] text-xs sm:text-sm font-bold cursor-pointer"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={busy || !user || !checkFormat.ok}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#f59e0b] hover:bg-[#fbbf24] text-[#1a222c] text-xs sm:text-sm font-extrabold shadow-[0_3px_0_#b45309] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
              {snap.username ? 'Update & Sync' : 'Claim & Sync'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
