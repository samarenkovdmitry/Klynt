/**
 * Render the "Dark mode" evidence-drawer card for the X post.
 *   node scripts/render-post-image.mjs
 * Output: recordings/klynt-post-card.png (2400x2400)
 * Run with playwright@1.49 (/tmp/pw-recorder) on macOS 12.
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('recordings');

const SLACK = `<svg width="13" height="13" viewBox="0 0 122.8 122.8" xmlns="http://www.w3.org/2000/svg"><path d="M25.8 77.6c0 7.1-5.8 12.9-12.9 12.9S0 84.7 0 77.6s5.8-12.9 12.9-12.9h12.9v12.9zm6.5 0c0-7.1 5.8-12.9 12.9-12.9s12.9 5.8 12.9 12.9v32.3c0 7.1-5.8 12.9-12.9 12.9s-12.9-5.8-12.9-12.9V77.6z" fill="#E01E5A"/><path d="M45.2 25.8c-7.1 0-12.9-5.8-12.9-12.9S38.1 0 45.2 0s12.9 5.8 12.9 12.9v12.9H45.2zm0 6.5c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9H12.9C5.8 58.1 0 52.3 0 45.2s5.8-12.9 12.9-12.9h32.3z" fill="#36C5F0"/><path d="M97 45.2c0-7.1 5.8-12.9 12.9-12.9s12.9 5.8 12.9 12.9-5.8 12.9-12.9 12.9H97V45.2zm-6.5 0c0 7.1-5.8 12.9-12.9 12.9s-12.9-5.8-12.9-12.9V12.9C64.7 5.8 70.5 0 77.6 0s12.9 5.8 12.9 12.9v32.3z" fill="#2EB67D"/><path d="M77.6 97c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9-12.9-5.8-12.9-12.9V97h12.9zm0-6.5c-7.1 0-12.9-5.8-12.9-12.9s5.8-12.9 12.9-12.9h32.3c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9H77.6z" fill="#ECB22E"/></svg>`;

const HTML = `<!doctype html><html><head><meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
  * { margin:0; box-sizing:border-box; font-family:'Instrument Sans',-apple-system,sans-serif; }
  body { width:1200px; height:1200px; background:#17452f; display:flex; align-items:center; justify-content:center; }
  .drawer { width:660px; background:#fff; border-radius:20px; padding:34px 36px 30px;
    box-shadow:0 44px 100px rgba(0,0,0,.42); transform:scale(1.32); }
  .head { display:flex; align-items:flex-start; }
  h1 { font-size:26px; font-weight:700; letter-spacing:-.01em; color:#111318; }
  .x { margin-left:auto; color:#b7baa9; font-size:22px; line-height:1; font-weight:400; }
  .pills { margin-top:10px; display:flex; gap:8px; }
  .pill { border-radius:999px; padding:4px 11px; font-size:13px; font-weight:600;
    background:#fbdee4; color:#b3315a; }
  .changes { margin-top:10px; font-size:14px; color:#9a9d90; }
  .rule { margin:20px -36px 0; border-top:1px solid #eeeee7; }

  .ev { position:relative; padding:18px 0 0 22px; }
  .ev::before { content:''; position:absolute; left:5px; top:30px; bottom:-8px; width:1px; background:#e3e3db; }
  .ev .dot { position:absolute; left:0; top:25px; width:11px; height:11px; border-radius:50%;
    background:#fff; border:2px solid #c9cabc; }
  .ev .when { font-size:13.5px; color:#9a9d90; }
  .ev .what { margin-top:5px; font-size:16.5px; line-height:1.4; color:#25272d; font-weight:500; }
  .ev .src { margin-top:7px; display:flex; align-items:center; gap:6px; font-size:13.5px; color:#9a9d90; }

  .q { margin-top:16px; background:#f6f6f2; border:1px solid #e9e9e1; border-radius:14px; padding:18px 20px; }
  .q .lbl { font-size:12.5px; font-weight:700; letter-spacing:.06em; color:#9a9d90; }
  .q .move { margin-top:8px; font-size:15px; color:#7c7f72; }
  .q .move b { color:#111318; font-weight:600; }
  .q p { margin-top:10px; font-size:17.5px; line-height:1.45; color:#25272d; font-weight:500; }
  .q .src { margin-top:12px; font-size:13.5px; color:#9a9d90; }
  .q .btns { margin-top:14px; display:flex; gap:10px; }
  .btn { border-radius:10px; padding:11px 20px; font-size:15px; font-weight:600; }
  .btn.primary { background:#1d5c42; color:#fff; }
  .btn.ghost { border:1px solid #dcdcd4; color:#4b4e44; background:#fff; }
  .q .clar { margin-top:13px; font-size:14px; color:#9a9d90; }

  .rev { margin-top:18px; border:1px solid #ecd9a8; border-left:4px solid #e0b45a; border-radius:14px;
    background:#fffdf7; padding:16px 18px; }
  .rev .t { display:flex; align-items:center; gap:8px; font-size:16px; font-weight:700; color:#111318; }
  .rev .t .n { background:#fbebc8; color:#8a5f10; font-size:12.5px; font-weight:700;
    border-radius:999px; min-width:22px; height:22px; display:inline-flex; align-items:center; justify-content:center; }
  .rev .d { margin-top:4px; font-size:14px; color:#7c7f72; }
  .rev .item { margin-top:12px; background:#fff; border:1px solid #eee6cf; border-radius:12px; padding:14px 16px; }
  .rev .item .name { font-size:15.5px; font-weight:600; color:#1d5c42; }
  .rev .item .k { margin-top:10px; font-size:12.5px; font-weight:700; letter-spacing:.05em; color:#9a9d90; }
  .rev .item .v { margin-top:4px; font-size:14.5px; line-height:1.4; color:#25272d; }
</style></head><body>
<div class="drawer">
  <div class="head"><h1>Dark mode</h1><span class="x">×</span></div>
  <div class="pills"><span class="pill">Disputed</span><span class="pill">Mobile</span></div>
  <div class="changes">1 change</div>
  <div class="rule"></div>

  <div class="ev">
    <span class="dot"></span>
    <div class="when">Nov 3, 09:09 AM</div>
    <div class="what">System-driven dark mode approved for mobile only.</div>
    <div class="src">${SLACK} Slack · Sara</div>
  </div>

  <div class="q">
    <div class="lbl">OPEN QUESTION</div>
    <div class="move">Approved · Mobile → <b>Removal requested</b></div>
    <p>“Can we remove dark mode from the launch build and ship it in 1.1? The two contrast fixes still need a regression pass. Sara, this would change your earlier mobile sign-off.”</p>
    <div class="src">Slack · John</div>
    <div class="btns"><span class="btn primary">Exclude</span><span class="btn ghost">Keep current</span></div>
    <div class="clar">Needs clarification ⓘ</div>
  </div>

  <div class="rev">
    <div class="t">Decisions to revisit <span class="n">1</span></div>
    <div class="d">A recent change may affect earlier agreements in other areas.</div>
    <div class="item">
      <div class="name">Dark mode ↗</div>
      <div class="k">EARLIER DECISION</div>
      <div class="v">Dark mode is approved for the mobile launch only.</div>
    </div>
  </div>
</div>
</body></html>`;

const browser = await chromium.launch({ headless: true });
const page = await (await browser.newContext({
  viewport: { width: 1200, height: 1200 },
  deviceScaleFactor: 2,
})).newPage();
await page.setContent(HTML, { waitUntil: 'networkidle' });
await page.waitForTimeout(600);
mkdirSync(OUT_DIR, { recursive: true });
const out = path.join(OUT_DIR, 'klynt-post-card.png');
await page.screenshot({ path: out });
await browser.close();
console.log(`Done: ${out}`);
