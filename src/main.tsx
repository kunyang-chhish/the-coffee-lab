import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Release any inherited portrait orientation lock on mobile browsers/PWAs
if (
  typeof screen !== 'undefined' &&
  screen.orientation &&
  typeof screen.orientation.unlock === 'function'
) {
  try {
    screen.orientation.unlock();
  } catch {
    // Ignore when orientation is not locked or unsupported
  }
}

// Register offline-capable Vite PWA Service Worker with automatic background updates
registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (!registration || typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        registration.update().catch(() => {});
      }
    });
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
