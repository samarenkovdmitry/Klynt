/**
 * X post image v3 — новая айдентика (planes palette + Switzer).
 *   node scripts/render-post-v3.mjs
 * Output: recordings/post-v3-dark.png + post-v3-light.png (1600x900)
 * Требует dev-сервер на :3001 (лого/аватары берутся с localhost).
 */
import { chromium } from 'playwright';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('recordings');
const HOST = 'http://localhost:3001';

const fontB64 = (name) =>
  `data:font/woff2;base64,${readFileSync(path.resolve('app/_fonts', name)).toString('base64')}`;

const FONTS = `
  @font-face { font-family:'Switzer'; src:url('${fontB64('switzer-400.woff2')}') format('woff2'); font-weight:400; }
  @font-face { font-family:'Switzer'; src:url('${fontB64('switzer-500.woff2')}') format('woff2'); font-weight:500; }
  @font-face { font-family:'Switzer'; src:url('${fontB64('switzer-600.woff2')}') format('woff2'); font-weight:600; }
  @font-face { font-family:'Switzer'; src:url('${fontB64('switzer-700.woff2')}') format('woff2'); font-weight:700; }
`;

const DARK = '#3B1523', ICE = '#A9C8DA', PINK = '#E09FB4', LIGHT = '#F0EAEC', INK = '#151A23';

/* Цельные полимино-массы по углам (серия 3 из /x-study) */
const planesTopRight = `
  <svg viewBox="0 0 200 200" preserveAspectRatio="none" style="position:absolute;top:0;right:0;width:340px;height:340px">
    <rect x="70" y="0" width="130" height="58" fill="${ICE}"/>
    <rect x="110" y="58" width="90" height="44" fill="${PINK}"/>
    <rect x="130" y="102" width="70" height="70" fill="${LIGHT}"/>
    <rect x="98" y="96" width="32" height="32" fill="${DARK}"/>
    <rect x="140" y="172" width="60" height="28" fill="${ICE}"/>
  </svg>`;
const planesBottomLeft = `
  <svg viewBox="0 0 200 200" preserveAspectRatio="none" style="position:absolute;bottom:0;left:0;width:300px;height:300px">
    <rect x="0" y="100" width="120" height="100" fill="${LIGHT}"/>
    <rect x="40" y="60" width="60" height="60" fill="${ICE}"/>
    <rect x="100" y="140" width="70" height="60" fill="${DARK}"/>
    <rect x="0" y="52" width="40" height="48" fill="${PINK}"/>
  </svg>`;

/* Мокап дашборда в текущем стиле продукта */
const dashboard = `
  <div class="card">
    <div class="card-head">
      <img src="${HOST}/klynt-mark.png" class="mark">
      <span class="proj">Lunar mobile</span><span class="proj-note">Sample</span>
      <span class="attn"><span class="attn-dot"></span>2 need your attention</span>
    </div>
    <div class="seg">
      <span class="seg-i">All <b>16</b></span>
      <span class="seg-i"><i class="d" style="background:#34d399"></i>Approved <b>7</b></span>
      <span class="seg-i"><i class="d" style="background:#60a5fa"></i>In progress <b>3</b></span>
      <span class="seg-i"><i class="d" style="background:#fbbf24"></i>Needs decision <b>2</b></span>
      <span class="seg-i"><i class="d" style="background:#fb7185"></i>Disputed <b>2</b></span>
      <span class="seg-i"><i class="d" style="background:#d4d8d3"></i>Out of scope <b>1</b></span>
    </div>
    <div class="segbar">
      <i style="flex:7;background:#34d399"></i><i style="flex:3;background:#60a5fa"></i>
      <i style="flex:2;background:#fbbf24"></i><i style="flex:2;background:#fb7185"></i>
      <i style="flex:1;background:#d4d8d3"></i><i style="flex:1;background:#eeeee9"></i>
    </div>
    <div class="body">
      <div class="grid">
        ${[
          ['Dark mode', 'Disputed', 'pill-rose', 'Approved · Mobile → Removed...', 'Slack'],
          ['Avatar upload', 'Disputed', 'pill-rose', 'Out of scope · MVP → Addition...', 'Slack'],
          ['Notification permissions', 'Needs decision', 'pill-amber', 'Needs decision · First order', 'Slack'],
          ['Address entry', 'In progress', 'pill-blue', 'In progress · Mobile', 'Slack'],
          ['Delivery fee', 'Approved', 'pill-green', 'Approved · Plot retreats', 'Slack'],
          ['Checkout flow', 'Approved', 'pill-green', 'Approved · Mobile', 'Slack'],
        ].map(([t, s, c, m, src]) => `
          <div class="dc">
            <div class="dc-t">${t}<span class="pill ${c}">${s}</span></div>
            <div class="dc-m">${m}</div>
            <div class="dc-src"><svg viewBox="0 0 10 10" width="9" height="9"><rect width="10" height="10" rx="2.5" fill="#4A154B"/></svg>${src} · 14d ago</div>
          </div>`).join('')}
        <div class="since">NEW SINCE LAST VISIT</div>
        <div class="act"><span class="act-t">↩ Removal requested for mobile dark mode</span><span class="act-w">John · just now</span></div>
        <div class="act"><span class="act-t">＋ Photo upload added in Account v6</span><span class="act-w">Anna · 2d ago</span></div>
      </div>
      <div class="side">
        <div class="sc">
          <div class="sc-t">Dark mode<span class="pill pill-green">Approved</span></div>
          <div class="sc-d">Mobile dark mode was approved. John now proposes moving it to 1.1 — the two-card layout fixes still need a regression pass.</div>
          <div class="sc-b"><span class="btn-p">Exclude</span><span class="btn-g">Keep current</span></div>
        </div>
        <div class="sc">
          <div class="sc-t">Avatar upload<span class="pill pill-gray">Out of scope</span></div>
          <div class="sc-d">Account v6 introduces photo upload, but MVP explicitly uses initials. Moderation and photo deletion are still undecided.</div>
          <div class="sc-b"><span class="btn-p">Include</span><span class="btn-g">Keep current</span></div>
        </div>
      </div>
    </div>
  </div>`;

function page(bg, fg, sub, invert) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  ${FONTS}
  * { margin:0; box-sizing:border-box; font-family:'Switzer',sans-serif; }
  body { width:1600px; height:900px; background:${bg}; position:relative; overflow:hidden;
         display:flex; flex-direction:column; align-items:center; }
  .logo { margin-top:64px; height:44px; ${invert ? 'filter:brightness(0) invert(1);' : ''} }
  h1 { margin-top:26px; font-size:58px; font-weight:600; letter-spacing:-.025em; color:${fg}; text-align:center; line-height:1.08; }
  .card { margin-top:44px; width:1160px; background:#fff; border-radius:20px;
          box-shadow:0 40px 90px rgba(21,26,35,.18); padding:26px 30px 20px; }
  .card-head { display:flex; align-items:center; gap:10px; }
  .mark { width:24px; height:24px; }
  .proj { font-size:19px; font-weight:600; color:${INK}; }
  .proj-note { font-size:15px; color:#636a66; }
  .attn { margin-left:auto; display:flex; align-items:center; gap:8px; font-size:15px; font-weight:500;
          color:${INK}; background:#fdf1f4; border:1px solid #f5d3dc; padding:6px 14px; border-radius:999px; }
  .attn-dot { width:7px; height:7px; border-radius:50%; background:#e11d48; }
  .seg { margin-top:16px; display:flex; gap:18px; font-size:14.5px; color:#636a66; }
  .seg-i { display:flex; align-items:center; gap:6px; }
  .seg-i b { color:${INK}; font-weight:600; }
  .seg .d { width:8px; height:8px; border-radius:2px; display:inline-block; }
  .segbar { margin-top:8px; display:flex; height:6px; border-radius:99px; overflow:hidden; gap:2px; }
  .segbar i { border-radius:99px; }
  .body { margin-top:18px; display:flex; gap:22px; }
  .grid { flex:1.65; display:grid; grid-template-columns:repeat(3,1fr); gap:10px; align-content:start; }
  .dc { border:1px solid #e7e9e6; border-radius:12px; padding:11px 13px; }
  .dc-t { display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:14.5px; font-weight:600; color:${INK}; }
  .dc-m { margin-top:5px; font-size:12px; color:#636a66; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .dc-src { margin-top:6px; display:flex; align-items:center; gap:5px; font-size:11.5px; color:#9aa098; }
  .pill { border-radius:999px; padding:2.5px 9px; font-size:11px; font-weight:600; white-space:nowrap; flex-shrink:0; }
  .pill-green { background:#d1fae5; color:#065f46; }
  .pill-blue { background:#dbeafe; color:#1e40af; }
  .pill-amber { background:#fef3c7; color:#92400e; }
  .pill-rose { background:#ffe4e6; color:#9f1239; }
  .pill-gray { background:#f4f5f2; color:#4f5652; }
  .since { grid-column:1/-1; margin-top:8px; font-size:11px; letter-spacing:.08em; font-weight:600; color:#9aa098; }
  .act { grid-column:1/-1; display:flex; justify-content:space-between; font-size:12.5px; padding:2px 0; }
  .act-t { color:#4f5652; } .act-w { color:#9aa098; }
  .side { flex:1; display:flex; flex-direction:column; gap:10px; }
  .sc { border:1px solid #e7e9e6; border-radius:12px; padding:13px 15px; }
  .sc-t { display:flex; align-items:center; justify-content:space-between; font-size:14.5px; font-weight:600; color:${INK}; }
  .sc-d { margin-top:6px; font-size:11.5px; line-height:1.45; color:#636a66; }
  .sc-b { margin-top:10px; display:flex; gap:8px; }
  .btn-p { background:${INK}; color:#fff; border-radius:9px; padding:7px 14px; font-size:12.5px; font-weight:600; }
  .btn-g { border:1px solid #d4d8d3; color:#4f5652; border-radius:9px; padding:7px 14px; font-size:12.5px; font-weight:500; }
  .url { margin-top:26px; font-size:19px; font-weight:500; color:${sub}; }
  </style></head><body>
    ${planesTopRight}${planesBottomLeft}
    <img src="${HOST}/klynt-logo.png" class="logo">
    <h1>Know what&rsquo;s agreed.<br>See what&rsquo;s changed.</h1>
    ${dashboard}
    <div class="url">klynt.one</div>
  </body></html>`;
}

const browser = await chromium.launch({ channel: 'chrome' });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
const pg = await ctx.newPage();
mkdirSync(OUT_DIR, { recursive: true });

await pg.setContent(page(INK, '#fff', 'rgba(255,255,255,.55)', true), { waitUntil: 'networkidle' });
await pg.screenshot({ path: path.join(OUT_DIR, 'post-v3-dark.png') });

await pg.setContent(page('#FAFBF9', INK, '#636a66', false), { waitUntil: 'networkidle' });
await pg.screenshot({ path: path.join(OUT_DIR, 'post-v3-light.png') });

await browser.close();
console.log('recordings/post-v3-dark.png');
console.log('recordings/post-v3-light.png');
