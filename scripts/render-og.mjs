/**
 * OG image — новая айдентика (ice field + light mass, вариант S из /x-study).
 *   node scripts/render-og.mjs
 * Output: app/opengraph-image.png + app/twitter-image.png (1200x630)
 * Требует dev-сервер на :3001 (лого берётся с localhost).
 */
import { chromium } from 'playwright';
import { copyFileSync, readFileSync } from 'node:fs';
import path from 'node:path';

const HOST = 'http://localhost:3001';

const fontB64 = (name) =>
  `data:font/woff2;base64,${readFileSync(path.resolve('app/_fonts', name)).toString('base64')}`;

const DARK = '#3B1523', ICE = '#A9C8DA', PINK = '#E09FB4', LIGHT = '#F0EAEC';

const HTML = `<!doctype html><html><head><meta charset="utf-8"><style>
  @font-face { font-family:'Switzer'; src:url('${fontB64('switzer-400.woff2')}') format('woff2'); font-weight:400; }
  @font-face { font-family:'Switzer'; src:url('${fontB64('switzer-500.woff2')}') format('woff2'); font-weight:500; }
  @font-face { font-family:'Switzer'; src:url('${fontB64('switzer-600.woff2')}') format('woff2'); font-weight:600; }
  @font-face { font-family:'Switzer'; src:url('${fontB64('switzer-700.woff2')}') format('woff2'); font-weight:700; }
  * { margin:0; box-sizing:border-box; font-family:'Switzer',sans-serif; }
  body { width:1200px; height:630px; background:${ICE}; position:relative; overflow:hidden; }
  .art { position:absolute; bottom:0; right:0; width:480px; height:390px; }
  .logo { position:absolute; left:84px; top:74px; height:52px; }
  h1 { position:absolute; left:84px; top:196px; font-size:76px; font-weight:600;
       letter-spacing:-.025em; line-height:1.06; color:#151A23; }
  .url { position:absolute; left:84px; top:472px; font-size:30px; font-weight:500; color:rgba(21,26,35,.45); }
</style></head><body>
  <svg class="art" viewBox="0 0 120 100" preserveAspectRatio="none" aria-hidden="true">
    <rect x="18" y="0" width="102" height="100" fill="${LIGHT}"/>
    <rect x="0" y="45" width="48" height="55" fill="${DARK}"/>
    <rect x="48" y="75" width="22" height="25" fill="${PINK}"/>
  </svg>
  <img class="logo" src="${HOST}/klynt-logo.png" alt="Klynt">
  <h1>Know what&rsquo;s agreed.<br>See what&rsquo;s changed.</h1>
  <div class="url">klynt.one</div>
</body></html>`;

const browser = await chromium.launch({ channel: 'chrome' });
const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
const pg = await ctx.newPage();
await pg.setContent(HTML, { waitUntil: 'networkidle' });
await pg.screenshot({ path: path.resolve('app/opengraph-image.png') });
await browser.close();
copyFileSync('app/opengraph-image.png', 'app/twitter-image.png');
console.log('app/opengraph-image.png + app/twitter-image.png');
