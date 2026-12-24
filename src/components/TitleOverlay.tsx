import { Play, Settings, Trophy, UserCircle2 } from 'lucide-react';
import { getFooterControlsHint } from '../game/device';
import { InputDeviceKind } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleOverlayProps {
  accountsEnabled: boolean;
  cash: number;
  level: number;
  rebirths: number;
  rankTitle: string;
  username: string;
  inputDevice: InputDeviceKind;
  tvSafeMargin: boolean;
  onStart: () => void;
  onFreeRoam: () => void;
  onOpenLeaderboard: () => void;
  onOpenSettings: () => void;
  onOpenAccount: () => void;
}

export function TitleOverlay({
  accountsEnabled,
  cash,
  level,
  rebirths,
  rankTitle,
  username,
  inputDevice,
  tvSafeMargin,
  onStart,
  onFreeRoam,
  onOpenLeaderboard,
  onOpenSettings,
  onOpenAccount,
}: TitleOverlayProps) {
  const footerHint = getFooterControlsHint(inputDevice);

  return (
    <div
      className={`fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 sm:p-8 lg:p-10 2xl:p-12 ${
        tvSafeMargin ? 'a11y-tv-safe' : ''
      }`}
      style={{
        background:
          'linear-gradient(125deg, rgba(10, 18, 28, 0.56) 0%, rgba(10, 18, 28, 0.14) 52%, rgba(10, 18, 28, 0.28) 100%)',
        ...(tvSafeMargin
          ? {}
          : {
              paddingTop: 'max(1rem, env(safe-area-inset-top))',
              paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
              paddingLeft: 'max(1rem, env(safe-area-inset-left))',
              paddingRight: 'max(1rem, env(safe-area-inset-right))',
            }),
      }}
    >
      {/* Top Bar: Clean Player Profile Only */}
      <div className="flex items-start justify-end">
        {accountsEnabled && <button
          type="button"
          onClick={onOpenAccount}
          className="pointer-events-auto flex items-center gap-2 rounded-xl px-3.5 py-2 2xl:px-5 2xl:py-2.5 text-[#fdf8f0] border border-white/15 shadow-lg hover:bg-[#243140] transition-colors cursor-pointer"
          style={{ backgroundColor: 'rgba(14, 22, 32, 0.84)' }}
        >
          <UserCircle2 className="w-5 h-5 2xl:w-6 2xl:h-6 text-[#fde68a]" />
          <span className="text-xs 2xl:text-sm font-bold tracking-wide">
            {username ? `@${username}` : 'Sign In'}
            {rebirths > 0 ? ` · R${rebirths}` : ''}
          </span>
        </button>}
      </div>

      {/* Hero Center-Left Title Lockup & Game Start */}
      <div className="max-w-lg 2xl:max-w-xl pointer-events-auto my-auto">
        <svg
          viewBox="0 0 360 118"
          className="w-56 sm:w-80 lg:w-[360px] 2xl:w-[440px] max-h-[26dvh] drop-shadow-[0_10px_24px_rgba(8,14,22,0.58)]"
          role="img"
          aria-label="Timberpeak Plow"
        >
          <g>
            <rect x="6" y="10" width="84" height="84" rx="18" fill="#182330" stroke="#f5b027" strokeWidth="4" />
            <path d="M18 68 L36 36 L52 58 L64 42 L78 68 Z" fill="#cde1f2" />
            <path d="M36 36 L44 50 L36 47 L29 51 Z" fill="#ffffff" />
            <path d="M18 76 Q48 64 78 76 L74 84 Q48 74 22 84 Z" fill="#f5b027" />
            <circle cx="66" cy="26" r="3" fill="#fff7dc" />
          </g>
          <text
            x="108"
            y="53"
            fill="#fffaf0"
            stroke="#141e2a"
            strokeWidth="6.5"
            paintOrder="stroke fill"
            fontSize="37"
            fontWeight="800"
            letterSpacing="-0.5"
            style={{ fontFamily: '"Avenir Next", "Trebuchet MS", ui-rounded, sans-serif' }}
          >
            Timberpeak
          </text>
          <text
            x="109"
            y="91"
            fill="#f5b027"
            stroke="#141e2a"
            strokeWidth="6.5"
            paintOrder="stroke fill"
            fontSize="32"
            fontWeight="800"
            letterSpacing="2.8"
            style={{ fontFamily: '"Avenir Next", "Trebuchet MS", ui-rounded, sans-serif' }}
          >
            PLOW
          </text>
        </svg>

        {cash > 0 && (
          <div className="mt-1.5 ml-1 text-xs 2xl:text-sm font-bold text-[#fde68a] drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] tabular-nums">
            ${cash.toLocaleString()} · Lv.{level} · {rankTitle}
          </div>
        )}

        {/* Primary Play Actions */}
        <div className="mt-4 sm:mt-6 flex flex-wrap items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="flex items-center gap-2.5 px-7 sm:px-9 2xl:px-11 py-3 sm:py-3.5 2xl:py-4 rounded-2xl bg-[#dc2626] hover:bg-[#ef4444] active:translate-y-0.5 text-[#fffaf0] text-base sm:text-lg 2xl:text-xl font-extrabold tracking-wide shadow-[0_5px_0_#7f1d1d,0_12px_28px_rgba(220,38,38,0.35)] transition-all cursor-pointer"
          >
            <Play className="w-5 h-5 2xl:w-6 2xl:h-6 fill-current" />
            <span>Play</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onFreeRoam();
            }}
            className="px-4 sm:px-5 2xl:px-6 py-3 sm:py-3.5 2xl:py-4 rounded-2xl bg-[#162230]/88 hover:bg-[#233447] active:translate-y-0.5 border border-white/15 text-sm 2xl:text-base font-extrabold text-[#e2e8f0] shadow-[0_4px_0_#0b1118] transition-all cursor-pointer"
          >
            Timed Shift
          </button>
        </div>

        {/* Quiet Utility Row Only */}
        <div className="mt-3 sm:mt-4 flex flex-wrap items-center gap-2">
          {accountsEnabled && <button
            type="button"
            onClick={onOpenLeaderboard}
            className="flex items-center gap-1.5 px-3.5 py-2 2xl:px-4 2xl:py-2.5 rounded-xl bg-[#14202e]/82 hover:bg-[#223447] border border-white/10 text-xs 2xl:text-sm font-bold text-[#f7f2e8] cursor-pointer transition-colors"
          >
            <Trophy className="w-3.5 h-3.5 2xl:w-4 2xl:h-4 text-[#fbbf24]" />
            <span>Leaderboard</span>
          </button>}
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 px-3.5 py-2 2xl:px-4 2xl:py-2.5 rounded-xl bg-[#14202e]/82 hover:bg-[#223447] border border-white/10 text-xs 2xl:text-sm font-bold text-[#f7f2e8] cursor-pointer transition-colors"
          >
            <Settings className="w-3.5 h-3.5 2xl:w-4 2xl:h-4 text-[#9ec5e6]" />
            <span>Settings</span>
          </button>
          {__PLATFORM__ === 'standalone' && <PWAInstallButton compact />}
        </div>
      </div>

      {/* Controls Footer Hint: Desktop/Keyboard & Controller only — hidden on touch mobile/tablet */}
      <div className="flex justify-center min-h-[1px]">
        {footerHint && (
          <div
            data-testid="controls-hint-bar"
            className="px-4 py-1.5 2xl:px-6 2xl:py-2 rounded-full text-[11px] 2xl:text-sm font-semibold tracking-wide text-[#f7f2e8]/95 border border-white/10 shadow-lg"
            style={{ backgroundColor: 'rgba(12, 18, 26, 0.72)' }}
          >
            {footerHint}
          </div>
        )}
      </div>
    </div>
  );
}
