import { createRoot } from 'react-dom/client';
import App from './App.tsx';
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

createRoot(document.getElementById('root')!).render(<App />);
