import { useEffect, useState } from 'react';
import { Download, Share, WifiOff } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { canInstall, hasNativePrompt, pending, isIOS, installApp } = usePWAInstall();
  const [help, setHelp] = useState(false);
  if (!canInstall) return null;
  return (
    <div className={compact ? 'install-slot compact' : 'install-slot'}>
      <button type="button" className="install-game" disabled={pending}
        aria-expanded={isIOS ? help : undefined}
        onClick={() => hasNativePrompt ? void installApp() : setHelp(!help)}>
        <Download size={17} aria-hidden />{pending ? 'Installing…' : 'Install game'}
      </button>
      {isIOS && help && (
        <div className="install-help" role="status">
          <strong><Share size={17} aria-hidden/> Save to Home Screen</strong>
          In Safari, tap Share, choose <b>Add to Home Screen</b> and tap <b>Add</b>.
          <button type="button" onClick={() => setHelp(false)}>Got it</button>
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
      className="fixed bottom-3 left-1/2 whitespace-nowrap -translate-x-1/2 z-50 flex items-center gap-2 rounded-xl border border-[#f59e0b]/40 px-3.5 py-2 text-xs font-bold text-[#fde68a] shadow-xl pointer-events-none"
      style={{ backgroundColor: 'rgba(22, 30, 39, 0.94)' }}
      role="status"
      aria-live="polite"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#f59e0b]" />
      <span>Offline · Play locally</span>
    </div>
  );
}
