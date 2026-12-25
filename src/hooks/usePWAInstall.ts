import { useSyncExternalStore } from 'react';

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// The browser may offer installation while the engine is still loading.
// Keep one prompt for the whole session, across menu changes.
let offer: InstallPrompt | undefined;
let installed = false;
let busy = false;
let initialized = false;
const changes = new Set<() => void>();
const notify = () => changes.forEach(listener => listener());
const subscribe = (listener: () => void) => {
  changes.add(listener);
  return () => { changes.delete(listener); };
};
const snapshot = () => installed ? 'installed' : busy ? 'pending' : offer ? 'ready' : 'idle';

export function watchInstallation() {
  if (initialized) return;
  initialized = true;
  installed = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  window.addEventListener('beforeinstallprompt', event => {
    if (installed) return;
    event.preventDefault();
    offer = event as InstallPrompt;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    offer = undefined;
    notify();
  });
}

async function installApp() {
  if (!offer || busy || installed) return;
  const request = offer;
  offer = undefined;
  busy = true;
  notify();
  try {
    await request.prompt();
    if ((await request.userChoice).outcome === 'accepted') installed = true;
  } catch {
    // A dismissed or expired event cannot be used twice. Wait for the next one.
  } finally {
    busy = false;
    notify();
  }
}

export function usePWAInstall() {
  const state = useSyncExternalStore(subscribe, snapshot);
  const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isIOS = apple && state === 'idle' && /Safari/.test(navigator.userAgent);
  return { canInstall: isIOS || state === 'ready' || state === 'pending',
    hasNativePrompt: state === 'ready', pending: state === 'pending', isIOS, installApp };
}
