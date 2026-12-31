// Genera los íconos a partir de un SVG propio (solapas de un saco que forman una V).
import { chromium } from '@playwright/test';
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#161817"/><path d="M150 128 256 392 362 128z" fill="#7a1f35"/><path d="M112 128h76l68 176v88L196 330l-30-10 14-30z" fill="#eff0ee"/><path d="M400 128h-76l-68 176v88l60-62 30-10-14-30z" fill="#cfd3ce"/></svg>`;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }), p = await b.newPage();
for (const s of [180, 192, 512]) { await p.setViewportSize({ width: s, height: s }); await p.setContent(`<style>*{margin:0}svg{display:block;width:${s}px;height:${s}px}</style>${svg}`); await p.screenshot({ path: `public/icons/icon-${s}.png` }); }
await b.close();
