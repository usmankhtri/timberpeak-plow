import { useEffect, useState } from 'react';
import { Download, Share, WifiOff } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { canInstall, hasNativePrompt, isIOS, isInstalled, installApp } = usePWAInstall();
  const [showIosGuide, setShowIosGuide] = useState(false);

  if (isInstalled || !canInstall) return null;

  const handleClick = async () => {
    if (hasNativePrompt) {
      await installApp();
    } else if (isIOS) {
      setShowIosGuide((v) => !v);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleClick}
        className={`flex items-center gap-1.5 rounded-xl font-bold cursor-pointer transition-colors ${
          compact
            ? 'px-3 py-2 text-xs bg-[#1b2632]/90 hover:bg-[#2a3948] text-[#fde68a] border border-[#f5b027]/35 shadow-md'
            : 'px-4 py-2 text-xs bg-[#f59e0b] hover:bg-[#fbbf24] text-[#1a222c]'
        }`}
      >
        <Download className="w-3.5 h-3.5" />
        <span>{compact ? 'Install App' : 'Install Timberpeak App'}</span>
      </button>

      {showIosGuide && (
        <div
          className="mt-2 rounded-xl border border-[#f5b027]/40 p-3 text-xs text-[#f7f2e8] shadow-xl max-w-60"
          style={{ backgroundColor: '#16202a' }}
        >
          <div className="flex items-center gap-1.5 font-bold text-[#fde68a]">
            <Share className="w-3.5 h-3.5" />
            <span>Install on iOS</span>
          </div>
          <p className="mt-1 text-[#adc2d6] leading-relaxed">
            Tap Share in Safari, then choose <span className="font-bold text-white">Add to Home Screen</span>.
          </p>
        </div>
      )}
    </div>
  );
}

export function OfflineIndicator() {
  const [offline, setOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));

  useEffect(() => {
    const goOnline = () => setOffline(false);
    const goOffline = () => setOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      className="fixed bottom-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-xl border border-[#f59e0b]/40 px-3.5 py-2 text-xs font-bold text-[#fde68a] shadow-xl pointer-events-none"
      style={{ backgroundColor: 'rgba(22, 30, 39, 0.94)' }}
      role="status"
      aria-live="polite"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#f59e0b]" />
      <span>Offline Mode — Local saves stay active</span>
    </div>
  );
}
