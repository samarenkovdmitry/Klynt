/**
 * X post image — ticket vs recorded decision conflict, в стиле админки Klynt.
 *   node scripts/render-post-decision.mjs
 * Output: recordings/post-decision-conflict.png (1600x900) — превью.
 * Требует dev-сервер на :3001 (лого берётся с localhost).
 */
import { chromium } from 'playwright';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const HOST = 'http://localhost:3001';

const fontB64 = (name) =>
  `data:font/woff2;base64,${readFileSync(path.resolve('app/_fonts', name)).toString('base64')}`;

const DARK = '#3B1523', ICE = '#A9C8DA', PINK = '#E09FB4', LIGHT = '#F0EAEC';

/* Плоскости по углам — как в og-v2 */
const planes = `
  <svg viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;top:0;right:0;width:340px;height:340px">
    <rect x="40" y="0" width="60" height="30" fill="${LIGHT}"/>
    <rect x="12" y="20" width="88" height="24" fill="${ICE}"/>
    <rect x="16" y="40" width="12" height="12" fill="${PINK}"/>
    <rect x="36" y="44" width="64" height="20" fill="${DARK}"/>
    <rect x="50" y="64" width="50" height="14" fill="${ICE}"/>
    <rect x="30" y="78" width="70" height="22" fill="${LIGHT}"/>
  </svg>
  <svg viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;bottom:0;left:0;width:300px;height:300px">
    <rect x="0" y="55" width="62" height="45" fill="${LIGHT}"/>
    <rect x="0" y="30" width="40" height="25" fill="${ICE}"/>
    <rect x="62" y="70" width="38" height="30" fill="${DARK}"/>
    <rect x="40" y="44" width="14" height="14" fill="${PINK}"/>
  </svg>`;

const linearIcon = `<svg width="13" height="13" viewBox="0 0 100 100"><path fill="#5E6AD2" d="M2.7 57.4a50 50 0 0 1 3-5.5l39.9 39.9a50 50 0 0 1-5.5 3L2.7 57.4zm-1.3-8a50.2 50.2 0 0 1 .6-6.8l49 49a50.2 50.2 0 0 1-6.8.6l-42.8-42.8zM4.3 39.6a50 50 0 0 1 8.6-13.3l47.8 47.8a50 50 0 0 1-13.3 8.6L4.3 39.6zm14-17.7A50 50 0 0 1 50 8.4v7.2l-2.8-1.5-22 37.4-6.9-6.9a49.8 49.8 0 0 1 0-22.7zM50 0a50 50 0 1 0 0 100A50 50 0 0 0 50 0z"/></svg>`;
const slackIcon = `<svg width="13" height="13" viewBox="0 0 122.8 122.8"><path d="M25.8 77.6c0 7.1-5.8 12.9-12.9 12.9S0 84.7 0 77.6s5.8-12.9 12.9-12.9h12.9v12.9zm6.5 0c0-7.1 5.8-12.9 12.9-12.9s12.9 5.8 12.9 12.9v32.3c0 7.1-5.8 12.9-12.9 12.9s-12.9-5.8-12.9-12.9V77.6z" fill="#E01E5A"/><path d="M45.2 25.8c-7.1 0-12.9-5.8-12.9-12.9S38.1 0 45.2 0s12.9 5.8 12.9 12.9v12.9H45.2zm0 6.5c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9H12.9C5.8 58.1 0 52.3 0 45.2s5.8-12.9 12.9-12.9h32.3z" fill="#36C5F0"/><path d="M97 45.2c0-7.1 5.8-12.9 12.9-12.9s12.9 5.8 12.9 12.9-5.8 12.9-12.9 12.9H97V45.2zm-6.5 0c0 7.1-5.8 12.9-12.9 12.9s-12.9-12.9-12.9-12.9V12.9C64.7 5.8 70.5 0 77.6 0s12.9 5.8 12.9 12.9v32.3z" fill="#2EB67D"/><path d="M77.6 97c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9v-32.3H77.6v32.3zm0-6.5c0-7.1 5.8-12.9 12.9-12.9s12.9 5.8 12.9 12.9h32.3c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9H77.6z" fill="#ECB22E"/></svg>`;
const warnIcon = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#b91c1c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`;

const HTML = `<!doctype html><html><head><meta charset="utf-8"><style>
  @font-face { font-family:'Switzer'; src:url('${fontB64('switzer-400.woff2')}') format('woff2'); font-weight:400; }
  @font-face { font-family:'Switzer'; src:url('${fontB64('switzer-500.woff2')}') format('woff2'); font-weight:500; }
  @font-face { font-family:'Switzer'; src:url('${fontB64('switzer-600.woff2')}') format('woff2'); font-weight:600; }
  @font-face { font-family:'Switzer'; src:url('${fontB64('switzer-700.woff2')}') format('woff2'); font-weight:700; }
  * { margin:0; box-sizing:border-box; font-family:'Switzer',sans-serif; }
  body { width:1600px; height:900px; background:#FAFBF9; position:relative; overflow:hidden;
         display:flex; flex-direction:column; align-items:center; justify-content:center; }

  .card { position:relative; z-index:2; width:1040px; background:#fff; border:1px solid #e7e9e6;
          border-radius:20px; box-shadow:0 24px 60px rgba(21,26,35,.10); padding:36px 40px 0; }
  .row { display:flex; align-items:stretch; }
  .pane { flex:1; padding:8px 4px 30px; }
  .pane.right { padding-left:44px; }
  .divider { width:1px; background:#edefec; position:relative; }
  .node { position:absolute; left:50%; top:44%; transform:translate(-50%,-50%);
          width:52px; height:52px; border-radius:50%; background:#fff; border:1px solid #f3c9d1;
          display:flex; align-items:center; justify-content:center;
          box-shadow:0 6px 18px rgba(185,28,28,.14); z-index:3; }

  .eyebrow { font-size:13.5px; font-weight:600; letter-spacing:.09em; color:#9aa098; text-transform:uppercase;
             display:flex; align-items:center; gap:7px; }
  h2 { margin-top:14px; font-size:30px; font-weight:600; letter-spacing:-.02em; color:#151a23; }
  .sub { margin-top:6px; font-size:16px; color:#636a66; }
  .meta { margin-top:14px; display:flex; align-items:center; gap:7px; font-size:13.5px; color:#9aa098; }

  .pill { display:inline-flex; align-items:center; gap:5px; border-radius:999px; padding:4px 11px;
          font-size:12.5px; font-weight:600; }
  .pill-rose { background:#ffe4e6; color:#9f1239; }
  .pill-green { background:#d1fae5; color:#065f46; }
  .title-row { display:flex; align-items:center; justify-content:space-between; gap:10px; }

  .card-foot { margin:0 -40px; border-top:1px solid #edefec; padding:20px 40px;
               display:flex; align-items:center; justify-content:space-between; }
  .foot-l { font-size:15px; font-weight:600; color:#9f1239; display:flex; align-items:center; gap:8px; }
  .foot-r { font-size:13.5px; color:#9aa098; }

  .punch { margin-top:34px; font-size:30px; font-weight:600; letter-spacing:-.02em; color:#151a23; }
  .brand { margin-top:16px; display:flex; align-items:center; gap:10px; }
  .brand img { height:26px; }
</style></head><body>
  ${planes}
  <div class="card">
    <div class="row">
      <div class="pane">
        <div class="eyebrow">${linearIcon} Task · Ticket #248</div>
        <h2>Add avatar upload</h2>
        <p class="sub">Implement profile image upload for user accounts</p>
        <div class="meta">Linear · assigned 3d ago</div>
      </div>
      <div class="divider"><div class="node">${warnIcon}</div></div>
      <div class="pane right">
        <div class="eyebrow">${slackIcon} Team decision · recorded</div>
        <div class="title-row"><h2>Initials only</h2><span class="pill pill-green">Approved</span></div>
        <p class="sub">MVP — no avatar uploads, initials for now</p>
        <div class="meta">Slack · decided 2 weeks ago</div>
      </div>
    </div>
    <div class="card-foot">
      <span class="foot-l">${warnIcon} Decision conflict — task contradicts a recorded decision</span>
      <span class="pill pill-rose">Disputed</span>
    </div>
  </div>
  <div class="punch">Check the decision before writing the code.</div>
  <div class="brand"><img src="${HOST}/klynt-logo.png" alt="Klynt"><span class="foot-r">klynt.one</span></div>
</body></html>`;

const browser = await chromium.launch({ channel: 'chrome' });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
const pg = await ctx.newPage();
mkdirSync('recordings', { recursive: true });
await pg.setContent(HTML, { waitUntil: 'networkidle' });
await pg.screenshot({ path: 'recordings/post-decision-conflict.png' });
await browser.close();
console.log('recordings/post-decision-conflict.png');
