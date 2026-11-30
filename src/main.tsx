import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// A link ending in #demo (e.g. for competition judges) opens straight into the demo week
if (window.location.hash === '#demo') {
  try {
    const key = 'lightline_agent_settings_v1';
    const saved = JSON.parse(localStorage.getItem(key) || '{}');
    localStorage.setItem(key, JSON.stringify({ ...saved, demoMode: true }));
  } catch {
    // Storage blocked: the app still opens, just not in demo mode
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Offline support for the web version. The Android app doesn't need it (its files are on the phone).
const isNativeApp = !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
if ('serviceWorker' in navigator && import.meta.env.PROD && !isNativeApp) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
}
