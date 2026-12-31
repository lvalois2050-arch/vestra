/* Guion de la prueba en Safari. Solo lo sirve e2e/ios.mjs; no forma parte de la aplicación publicada. */
(async () => {
  const W = ms => new Promise(r => setTimeout(r, ms)), t0 = Date.now(), rep = async (step, info, ok) => { for (let i = 0; ; i++) try { return await fetch('./reporte', { method: 'POST', body: JSON.stringify({ step, info, ok, ms: Date.now() - t0 }) }); } catch (e) { if (i > 8) throw e; await W(1000); } };
  const until = async (f, n) => { for (let i = 0; i < 450; i++) { const x = f(); if (x) return x; await W(100); } throw Error('tiempo agotado: ' + n); };
  const T = x => [...document.querySelectorAll('main button')].find(e => e.textContent.trim() === x), tap = async x => { (await until(() => T(x), x)).click(); await W(150); }, go = async h => { location.hash = '#/x'; await W(80); location.hash = '#/' + h; await W(500); };
  const fits = async n => { for (const e of [document.documentElement, ...document.querySelectorAll('.scroll')]) if (e.scrollWidth > innerWidth + 1) throw Error(`${n} se desborda: ${e.scrollWidth} > ${innerWidth}`); };
  const photos = async n => { await until(() => document.querySelectorAll('.gi img').length === 4, n); const l = [...document.querySelectorAll('.gi img')]; await Promise.all(l.map(i => i.decode())); return l.filter(i => i.naturalWidth > 0).length; };
  const phase = sessionStorage.getItem('fase') ?? '1';
  try {
    await until(() => document.querySelector('main h1'), 'inicio');
    if (phase === '1') {
      await rep('abre', navigator.userAgent + ` ${innerWidth}×${innerHeight}`);
      for (const [g, c, t, col] of [['Superior', 'Camisas', 'Oxford', '#a9cbe8'], ['Inferior', 'Jeans', 'Oscuros', '#2f3f5c'], ['Calzado', 'Mocasines', 'Penny', '#6b4429'], ['Superior', 'Abrigos', 'De lana', '#b5834a']]) {
        await go('registro'); const k = document.createElement('canvas'); k.width = 1500; k.height = 2000; const q = k.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, 1500, 2000); q.fillStyle = col; q.fillRect(400, 300, 700, 1400);
        const b = await new Promise(r => k.toBlob(r, 'image/jpeg', 0.9)), d = new DataTransfer(); d.items.add(new File([b], 'f.jpg', { type: 'image/jpeg' })); const i = await until(() => document.querySelector('input[type=file]'), 'selector'); i.files = d.files; i.dispatchEvent(new Event('change', { bubbles: true }));
        await tap(g); await tap(c); await tap(t); await fits('registro'); await tap('Guardar'); await until(() => location.hash === '#/armario', 'guardar ' + c);
      }
      await go('registro'); { const d = new DataTransfer(); for (const [n, w, h, c] of [['a', 500, 1500, '#1f3a8a'], ['b', 1100, 420, '#6b4429']]) { const k = document.createElement('canvas'); k.width = 1500; k.height = 2000; const q = k.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, 1500, 2000); q.fillStyle = c; q.fillRect(750 - w / 2, 1000 - h / 2, w, h); if (n === 'a') { q.fillStyle = '#fff'; q.fillRect(720, 800, 60, 1000); } d.items.add(new File([await new Promise(r => k.toBlob(r, 'image/jpeg', 0.9))], n + '.jpg', { type: 'image/jpeg' })); }
        const i = await until(() => document.querySelector('input[type=file]'), 'selector'); i.files = d.files; i.dispatchEvent(new Event('change', { bubbles: true })); await until(() => document.querySelectorAll('.rev .gi').length === 2 && !document.querySelector('.prog'), 'importar varias'); await fits('revisar');
        await rep('importa varias', [...document.querySelectorAll('.sec h2')].map(x => x.textContent).join(', ')); for (const b of document.querySelectorAll('.rev .gi > button[aria-pressed]')) { b.click(); await W(120); } document.querySelector('[aria-label="Descartar elegidas"]').click(); await W(300); [...document.querySelectorAll('dialog button')].find(b => b.textContent === 'Descartar').click(); await W(500); location.hash = '#/armario'; await W(400); }
      await rep('registra', (await photos('fotos')) + ' prendas con foto'); await navigator.serviceWorker.ready; sessionStorage.setItem('fase', '2'); location.reload(); return;
    }
    if (phase === '2') {
      await go('armario'); await rep('persiste tras recargar', (await photos('fotos tras recargar')) + ' fotos'); await fits('armario');
      await go('outfit'); await fits('generador'); await tap('Salidas'); await tap('Cita romántica'); await tap('Frío'); await tap('Generar outfits'); await until(() => document.querySelector('.card .look img'), 'resultados'); await W(500); await rep('genera', document.querySelector('.card .names').textContent); await fits('resultados');
      document.querySelector('.card button').click(); await until(() => document.querySelector('.pieces .row'), 'editor'); await W(400); await fits('editor'); await rep('editor', document.querySelectorAll('.pieces .row').length + ' piezas');
      await go('respaldo'); await tap('Preparar respaldo'); await until(() => T('Guardar en Archivos'), 'respaldo'); await rep('respaldo', document.querySelector('.note').textContent);
      const zip = new File(['x'], 'a.zip', { type: 'application/zip' }); await rep('capacidades', JSON.stringify({ compartirZip: !!navigator.canShare?.({ files: [zip] }), persistente: await navigator.storage?.persisted?.(), dialogo: !!HTMLDialogElement, controlada: !!navigator.serviceWorker.controller }));
      await until(() => navigator.serviceWorker.controller, 'service worker'); await rep('apagar'); sessionStorage.setItem('fase', '3'); location.reload(); return;
    }
    await go('armario'); await rep('sin servidor', (await photos('fotos sin servidor')) + ' fotos'); await go('outfit'); await tap('Salidas'); await tap('Cita romántica'); await tap('Frío'); await tap('Generar outfits'); await until(() => document.querySelector('.card .look img'), 'generar sin servidor'); await W(400); await rep('fin', 'genera sin servidor');
  } catch (e) { await rep('error en fase ' + phase, String(e && e.message || e) + ' | ' + location.hash + ' | aviso: ' + (document.querySelector('.toast')?.textContent ?? 'ninguno') + ' | ' + [...document.querySelectorAll('.foot button')].map(b => b.textContent + (b.disabled ? ' (inactivo)' : '')).join(', '), false); }
})();
