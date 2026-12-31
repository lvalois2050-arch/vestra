import { render } from 'preact';
import { App } from './ui/app';
import { load } from './data/store';
import './ui/style.css';

render(<App />, document.getElementById('app')!);
load();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  // Verdadero cuando esta ventana ya está controlada: desde ahí, un cambio de control significa versión nueva.
  let had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(reg => {
    const offer = (w: ServiceWorker | null) => { if (w && navigator.serviceWorker.controller) dispatchEvent(new CustomEvent('vestra-update', { detail: () => w.postMessage('actualizar') })); };
    offer(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); }); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => { /* sin conexión o no admitido: la app sigue funcionando */ });
  let once = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) { had = true; return; } if (!once) { once = true; location.reload(); } });
}
