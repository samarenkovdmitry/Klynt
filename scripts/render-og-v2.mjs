/**
 * OG v2 preview — белое поле + террасы у правого края (по референсу).
 *   node scripts/render-og-v2.mjs
 * Output: recordings/og-v2.png (1200x630) — превью на утверждение.
 */
import { chromium } from 'playwright';
import { mkdirSync, readFileSync } from 'node:fs';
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
  body { width:1200px; height:630px; background:#fff; position:relative; overflow:hidden; }
  .art { position:absolute; inset-y:0; right:0; height:630px; width:480px; }
  .logo { position:absolute; left:78px; top:66px; height:50px; }
  h1 { position:absolute; left:78px; top:196px; font-size:62px; font-weight:600;
       letter-spacing:-.025em; line-height:1.14; color:#151A23; }
  .url { position:absolute; left:78px; bottom:60px; font-size:27px; font-weight:500; color:#6e746f; }
</style></head><body>
  <svg class="art" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <rect x="13" y="0"  width="87" height="25" fill="${LIGHT}"/>
    <rect x="0"  y="16" width="65" height="31" fill="${ICE}"/>
    <rect x="6"  y="38" width="13" height="13" fill="${PINK}"/>
    <rect x="15" y="42" width="85" height="22" fill="${DARK}"/>
    <rect x="11" y="64" width="41" height="14" fill="${ICE}"/>
    <rect x="0"  y="78" width="100" height="22" fill="${LIGHT}"/>
  </svg>
  <img class="logo" src="${HOST}/klynt-logo.png" alt="Klynt">
  <h1>Know what&rsquo;s agreed.<br>See what&rsquo;s changed.</h1>
  <div class="url">klynt.one</div>
</body></html>`;

const browser = await chromium.launch({ channel: 'chrome' });
const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
const pg = await ctx.newPage();
mkdirSync('recordings', { recursive: true });
await pg.setContent(HTML, { waitUntil: 'networkidle' });
await pg.screenshot({ path: 'recordings/og-v2.png' });
await browser.close();
console.log('recordings/og-v2.png');
