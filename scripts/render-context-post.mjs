// Run from any directory: node scripts/render-context-post.mjs
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const root = fileURLToPath(new URL('../', import.meta.url));
const asset = (file, mime) => `data:${mime};base64,${readFileSync(path.join(root, file)).toString('base64')}`;
const logo = readFileSync(path.join(root, 'public/Klynt_logo.svg'), 'utf8').replaceAll('#151A23', '#F5F3E9');
const logoUrl = `data:image/svg+xml;base64,${Buffer.from(logo).toString('base64')}`;
const font = asset('.next/static/media/26d0ba92e140f0dc-s.p.woff2', 'font/woff2');
const pattern = asset('public/klynt-footer-lines.svg', 'image/svg+xml');
const html = `<!doctype html>
<html lang="en"><meta charset="utf-8"><title>Klynt — Project context</title>
<style>
@font-face{font-family:Instrument;src:url("${font}") format("woff2");font-weight:100 900}
*{box-sizing:border-box}
body{margin:0;background:#103e2e;font-family:Instrument,sans-serif;color:#f5f3e9}
.art{width:1200px;height:1200px;position:relative;overflow:hidden;background:radial-gradient(ellipse at 85% 70%,#1b503b 0%,#103e2e 65%)}
.logo{position:absolute;left:94px;top:88px;width:170px;height:auto}
.pattern{position:absolute;bottom:-15px;left:0;width:1600px;opacity:.5}
.routes{position:absolute;inset:0;width:100%;height:100%}
h1{position:absolute;left:90px;top:330px;margin:0;font-size:101px;line-height:1.25;letter-spacing:-4.8px;font-weight:500}
h1 span{display:block}
h1 .open{color:#d8df96}
.sub{position:absolute;left:96px;top:767px;margin:0;font-size:32px;letter-spacing:-.5px;color:#c0d0c3}
.url{position:absolute;left:96px;bottom:82px;margin:0;font-size:23px;color:#b8c9bc}
</style>
<main class="art">
<img class="pattern" src="${pattern}" alt="">
<svg class="routes" viewBox="0 0 1200 1200" fill="none" aria-hidden="true">
 <g stroke="#70977a" stroke-opacity=".25" stroke-width="1.5">
  <path d="M825 -20V112Q825 148 861 148H1024Q1060 148 1060 184V395Q1060 431 1096 431H1220"/>
  <path d="M893 -20V64Q893 100 929 100H1088Q1124 100 1124 136V331Q1124 367 1160 367H1220"/>
  <path d="M957 -20V16Q957 52 993 52H1152Q1188 52 1188 88V267Q1188 303 1224 303"/>
  <path d="M1220 495H1032Q996 495 996 459V248Q996 212 960 212H797Q761 212 761 176V-20"/>
 </g>
 <rect x="1053" y="252" width="14" height="14" rx="2" fill="#bfcf88" opacity=".7"/>
 <rect x="1119" y="183" width="10" height="10" rx="1" fill="#70977a" opacity=".55"/>
 <circle cx="996" cy="387" r="5" fill="#7ea486" opacity=".6"/>
</svg>
<img class="logo" src="${logoUrl}" alt="Klynt">
<h1><span>What changed?</span><span>What’s agreed?</span><span class="open">What’s still open?</span></h1>
<p class="sub">Spend less time catching up.</p>
<p class="url">klynt.one</p>
</main></html>`;

const out = path.join(root, 'recordings/klynt-context-post');
writeFileSync(`${out}.html`, html);
const cached = path.join(os.homedir(), 'Library/Caches/ms-playwright/chromium-1148/chrome-mac/Chromium.app/Contents/MacOS/Chromium');
const browser = await chromium.launch({
  headless: true,
  ...(existsSync(cached) ? { executablePath: cached } : {}),
});
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1200 }, deviceScaleFactor: 2 });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${out}.png` });
  console.log(`Exported: ${out}.png`);
} finally {
  await browser.close();
}
