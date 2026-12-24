interface LoadingScreenProps {
  progress: number;
  label: string;
}

export function LoadingScreen({ progress, label }: LoadingScreenProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-[#fdf8f0]"
      style={{
        background: 'linear-gradient(160deg, #16202a 0%, #213244 55%, #16202a 100%)',
      }}
      role="status"
      aria-label="Loading Timberpeak Plow"
    >
      <div className="w-full max-w-sm flex flex-col items-center text-center">
        {/* Compact alpine crest */}
        <svg viewBox="0 0 120 120" className="w-20 h-20 drop-shadow-[0_10px_24px_rgba(0,0,0,0.45)]" aria-hidden="true">
          <rect x="6" y="6" width="108" height="108" rx="26" fill="#1b2632" stroke="#f5b027" strokeWidth="4" />
          <circle cx="84" cy="30" r="5" fill="#fff7dc" />
          <path d="M22 82 L44 42 L64 68 L78 48 L98 82 Z" fill="#cde1f2" />
          <path d="M44 42 L53 57 L44 54 L36 58 Z" fill="#ffffff" />
          <path d="M20 90 Q60 76 100 90 L95 99 Q60 88 25 99 Z" fill="#f5b027" />
        </svg>

        <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#fffaf0]">
          Timberpeak <span className="text-[#f5b027]">PLOW</span>
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm font-semibold text-[#9ec5e6]">
          {label || 'Preparing alpine valley...'}
        </p>

        <div className="mt-6 w-full h-3 rounded-full bg-[#101820] border border-white/10 overflow-hidden shadow-inner">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#f59e0b] via-[#fbbf24] to-[#fde047] transition-all duration-300 ease-out"
            style={{ width: `${clamped}%` }}
          />
        </div>
        <div className="mt-2 text-xs font-extrabold text-[#fde68a] tabular-nums">
          {clamped}%
        </div>
      </div>
    </div>
  );
}
