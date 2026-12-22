import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './AppSupabase.tsx';
import './index.css';

// Silences benign Vite dev-server HMR websocket connection failures in sandboxed containers
if (typeof window !== 'undefined') {
  const isWebsocketError = (err: any): boolean => {
    if (!err) return false;
    const errStr = String(err).toLowerCase();
    const msg = (err.message || '').toLowerCase();
    const stack = (err.stack || '').toLowerCase();
    
    return (
      errStr.includes('websocket') ||
      errStr.includes('vite') ||
      errStr.includes('hmr') ||
      errStr.includes('closed without opened') ||
      errStr.includes('closed without opening') ||
      msg.includes('websocket') ||
      msg.includes('vite') ||
      msg.includes('hmr') ||
      msg.includes('closed without opened') ||
      msg.includes('closed without opening') ||
      stack.includes('websocket') ||
      stack.includes('vite') ||
      stack.includes('hmr') ||
      stack.includes('closed without opened') ||
      stack.includes('closed without opening')
    );
  };

  window.addEventListener('unhandledrejection', (event) => {
    if (isWebsocketError(event.reason)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  window.addEventListener('error', (event) => {
    const errorMsg = event.message || '';
    if (isWebsocketError(errorMsg) || isWebsocketError(event.error)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

