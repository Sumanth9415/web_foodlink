import React from 'react';
import ReactDOM from 'react-dom/client';
// Import the generated Tailwind CSS output (built by the build:css script)
import './tailwind.css';
// Import Leaflet CSS for map components
import 'leaflet/dist/leaflet.css';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { BrowserRouter } from 'react-router-dom';
// Workaround: wrap ResizeObserver to catch exceptions inside callbacks that can trigger
// the "ResizeObserver loop completed with undelivered notifications" warning.
// This prevents hard-to-debug console errors coming from third-party libs (e.g., chart.js)
// while preserving native ResizeObserver behavior.
if (typeof window !== 'undefined' && window.ResizeObserver) {
  const OriginalResizeObserver = window.ResizeObserver;
  // Only wrap once
  if (!OriginalResizeObserver._isWrapped) {
    class SafeResizeObserver {
      constructor(callback) {
        // Wrap callback to swallow errors and avoid uncaught exceptions
        this._ro = new OriginalResizeObserver((entries) => {
          try {
            callback(entries);
          } catch (err) {
            // Log for diagnostics but don't let it bubble into the ResizeObserver loop
            // which some browsers report as "loop completed with undelivered notifications".
            // Keep message small to avoid spamming the console in dev.
            // eslint-disable-next-line no-console
            console.warn('ResizeObserver callback error (suppressed):', err && err.message ? err.message : err);
          }
        });
      }
      observe(target, options) { return this._ro.observe(target, options); }
      unobserve(target) { return this._ro.unobserve(target); }
      disconnect() { return this._ro.disconnect(); }
    }
    // Mark wrapper to avoid double-wrapping
    SafeResizeObserver._isWrapped = true;
    window.ResizeObserver = SafeResizeObserver;
    // Preserve access to original if needed elsewhere
    window.ResizeObserver.__Original = OriginalResizeObserver;
  }
}
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);