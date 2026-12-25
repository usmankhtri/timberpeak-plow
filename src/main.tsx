import { watchInstallation } from './hooks/usePWAInstall';
import { createRoot } from 'react-dom/client';
import { LoadingScreen } from './components/LoadingScreen';
import { initializePlatform } from './platform';
import './index.css';

if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    if (import.meta.env.DEV) {
      console.error('Unhandled window error:', event.error || event.message);
    }
  });
  window.addEventListener('unhandledrejection', (event) => {
    if (import.meta.env.DEV) {
      console.error('Unhandled promise rejection:', event.reason);
    }
  });
}

if (__PLATFORM__ === 'standalone') watchInstallation();

const root = createRoot(document.getElementById('root')!);
root.render(<main className="game-shell"><LoadingScreen progress={0} label="Opening Timberpeak Valley…"/></main>);
void Promise.all([initializePlatform(), import('./App.tsx')]).then(([, { default: App }]) =>
  requestAnimationFrame(() => root.render(<App />))
).catch(() => root.render(<main className="boot">Could not load the valley.<button className="primary" onClick={() => location.reload()}>Retry</button></main>));
import './alpine.css';
import './depot.css';
import './haul.css';
