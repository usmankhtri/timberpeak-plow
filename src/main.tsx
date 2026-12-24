import { createRoot } from 'react-dom/client';
import App from './App.tsx';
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

const root = createRoot(document.getElementById('root')!);
root.render(<main role="status" className="grid h-dvh place-items-center text-white">Loading Timberpeak Plow…</main>);
void initializePlatform().then(() => root.render(<App />));
