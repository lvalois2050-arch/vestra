// Prueba en Safari real dentro del simulador de iPhone (macOS): registro con foto, guardado, recarga, generación, respaldo y reapertura.
import { spawn, execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { serve } from './server.mjs';
const app = await serve('dist'), port = 4567, drv = spawn('safaridriver', ['-p', String(port)], { stdio: 'inherit' }), sleep = ms => new Promise(r => setTimeout(r, ms));
const devs = Object.values(JSON.parse(execSync('xcrun simctl list devices available -j')).devices).flat().filter(d => /iPhone/.test(d.name)).map(d => d.name);
const name = devs.find(n => /18 Pro Max/.test(n)) ?? devs.filter(n => /Pro Max/.test(n)).pop() ?? devs.pop(); console.log('Dispositivo:', name);
const call = async (m, p, b) => { const r = await fetch(`http://localhost:${port}${p}`, { method: m, body: b ? JSON.stringify(b) : undefined, headers: { 'content-type': 'application/json' } }), j = await r.json(); if (j.value?.error) throw new Error(JSON.stringify(j.value).slice(0, 600)); return j.value; };
let sid, code = 0;
try {
  await sleep(1500);
  for (let i = 0; i < 4 && !sid; i++) try { sid = (await call('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'safari', platformName: 'iOS', 'safari:useSimulator': true, 'safari:deviceName': name } } })).sessionId; } catch (e) { console.log('Reintento de sesión:', e.message); await sleep(15000); }
  if (!sid) throw new Error('No se pudo abrir Safari en el simulador.');
  const S = `/session/${sid}`; await call('POST', S + '/timeouts', { script: 120000, pageLoad: 120000 });
  const js = f => call('POST', S + '/execute/async', { script: `const done=arguments[arguments.length-1];(${f})().then(v=>done({ok:v}),e=>done({err:String(e&&e.stack||e)}))`, args: [] }).then(r => { if (r.err) throw new Error(r.err); return r.ok; });
  const shot = async n => writeFileSync(`ios-${n}.png`, Buffer.from(await call('GET', S + '/screenshot'), 'base64')), nav = async h => { await call('POST', S + '/url', { url: app.url + '#/' + h }); await sleep(1200); };
  await nav('inicio'); console.log('Navegador:', await js('async()=>navigator.userAgent')); await shot('1-inicio');
  const ITEMS = [['Superior', 'Camisas', 'Oxford', '#a9cbe8'], ['Inferior', 'Jeans', 'Oscuros', '#2f3f5c'], ['Calzado', 'Mocasines', 'Penny', '#6b4429'], ['Superior', 'Abrigos', 'De lana', '#b5834a']];
  for (const [g, c, t, col] of ITEMS) { await nav('registro'); await js(`async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),until=async f=>{for(let i=0;i<100;i++){const x=f();if(x)return x;await W(100)}throw Error('tiempo agotado: '+f)};
    const k=document.createElement('canvas');k.width=1500;k.height=2000;const q=k.getContext('2d');q.fillStyle='#fff';q.fillRect(0,0,1500,2000);q.fillStyle='${col}';q.fillRect(400,300,700,1400);const b=await new Promise(r=>k.toBlob(r,'image/jpeg',.9)),d=new DataTransfer();d.items.add(new File([b],'f.jpg',{type:'image/jpeg'}));
    const i=await until(()=>document.querySelector('input[type=file]'));i.files=d.files;i.dispatchEvent(new Event('change',{bubbles:true}));const T=x=>[...document.querySelectorAll('main button')].find(e=>e.textContent.trim()===x);
    (await until(()=>T('${g}'))).click();await W(150);(await until(()=>T('${c}'))).click();await W(150);(await until(()=>T('${t}'))).click();await W(150);(await until(()=>T('Guardar'))).click();await until(()=>location.hash==='#/armario');}`); }
  await shot('2-armario'); await call('POST', S + '/refresh', {}); await sleep(1500);
  const n = await js(`async()=>{const im=[...document.querySelectorAll('.gi img')];await Promise.all(im.map(i=>i.decode()));return im.filter(i=>i.naturalWidth>0).length}`); if (n !== 4) throw new Error(`Tras recargar hay ${n} fotos, se esperaban 4`); console.log('Fotos tras recargar:', n);
  const store = await js(`async()=>({persisted:await navigator.storage?.persisted?.(),sw:!!(await navigator.serviceWorker.ready).active,share:!!navigator.canShare?.({files:[new File(['x'],'a.zip',{type:'application/zip'})]}),overflow:document.documentElement.scrollWidth-innerWidth})`); console.log(store); if (store.overflow > 1) throw new Error('La pantalla se desborda');
  await nav('outfit'); await js(`async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),T=x=>[...document.querySelectorAll('main button')].find(e=>e.textContent.trim()===x);T('Cita romántica').click();await W(200);T('Frío').click();await W(200);T('Generar outfits').click();for(let i=0;i<60&&!document.querySelector('.card');i++)await W(100);if(!document.querySelector('.card .look img'))throw Error('sin resultados')}`); await sleep(600); await shot('3-resultados');
  await js(`async()=>{document.querySelector('.card button').click();await new Promise(r=>setTimeout(r,900));if(!document.querySelector('.pieces .row'))throw Error('sin editor');document.querySelector('.look .it').click()}`); await sleep(500); await shot('4-editor');
  await nav('respaldo'); console.log('Respaldo:', await js(`async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),T=x=>[...document.querySelectorAll('main button')].find(e=>e.textContent.trim()===x);T('Preparar respaldo').click();for(let i=0;i<100&&!T('Guardar en Archivos');i++)await W(100);if(!T('Guardar en Archivos'))throw Error('sin respaldo');return document.querySelector('.note').textContent}`)); await shot('5-respaldo');
  await app.close(); await call('POST', S + '/refresh', {}); await sleep(1500); await js(`async()=>{location.hash='#/armario';await new Promise(r=>setTimeout(r,1200));const n=document.querySelectorAll('.gi img').length;if(n!==4)throw Error('sin conexión hay '+n+' fotos')}`); console.log('Sin servidor: el armario abre con sus 4 fotos'); await shot('6-sin-conexion');
} catch (e) { console.error('FALLO:', e.message); code = 1; } finally { if (sid) await call('DELETE', `/session/${sid}`).catch(() => {}); drv.kill(); process.exit(code); }
