import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    registerSW({
      immediate: true,
      onRegisterError: () => undefined,
    });
  } else {
    // Clean up any stale dev-sw.js registered before devOptions was disabled
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => {
        regs.forEach((reg) => {
          const scriptUrl =
            reg.active?.scriptURL ||
            reg.waiting?.scriptURL ||
            reg.installing?.scriptURL ||
            '';
          if (scriptUrl.includes('dev-sw.js')) {
            void reg.unregister();
          }
        });
      })
      .catch(() => undefined);
  }
}

createRoot(document.getElementById('root')!).render(<App />);
