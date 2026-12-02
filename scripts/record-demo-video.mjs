/**
 * Record a scripted walkthrough of the real Klynt dashboard.
 * Logs in as the seeded demo user, creates the demo project if needed,
 * then films the live app with an injected cursor, highlights, captions
 * and a motion-blur zoom.
 *
 *   npm run dev            # in another terminal
 *   node scripts/record-demo-video.mjs
 *
 * Requires playwright@1.49 (macOS 12-compatible). The copy in
 * /tmp/pw-recorder resolves that version — run the script from there.
 * Output: recordings/klynt-demo.webm (+ .mp4 if FFMPEG_PATH or ffmpeg on PATH)
 */
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync, renameSync, existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const BASE_URL = process.env.DEMO_URL || 'http://localhost:3000';
const EMAIL = process.env.DEMO_EMAIL || 'demo-video@klynt.one';
const PASSWORD = process.env.DEMO_PASSWORD || 'KlyntDemo2026!';
const OUT_DIR = path.resolve('recordings');
const W = 1280;
const H = 720;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const OVERLAY_CSS = `
  #demo-caption {
    position: fixed; left: 50%; bottom: 44px; transform: translateX(-50%);
    max-width: 720px; padding: 12px 22px; border-radius: 12px;
    background: rgba(17, 19, 24, 0.88); color: #fff;
    font-family: var(--font-instrument), 'Instrument Sans', -apple-system, sans-serif;
    font-size: 17px; font-weight: 500; line-height: 1.4; text-align: center;
    z-index: 99999; opacity: 0; transition: opacity .4s ease;
    pointer-events: none;
  }
  #demo-caption.show { opacity: 1; }
  #demo-cursor {
    position: fixed; width: 26px; height: 26px;
    z-index: 100000; pointer-events: none;
    transition: left .9s cubic-bezier(.4,.05,.2,1), top .9s cubic-bezier(.4,.05,.2,1), transform .16s ease;
    transform: scale(1);
    left: -60px; top: -60px;
    filter: drop-shadow(0 2px 4px rgba(0,0,0,.35));
  }
  #demo-cursor.press { transform: scale(.82); }
  #demo-ripple {
    position: fixed; width: 14px; height: 14px; border-radius: 50%;
    border: 2px solid rgba(17,19,24,.55);
    z-index: 99999; pointer-events: none;
    transform: translate(-50%,-50%) scale(1); opacity: 0;
  }
  #demo-ripple.ping { transition: transform .55s ease-out, opacity .55s ease-out; transform: translate(-50%,-50%) scale(3.4); opacity: 1; }
  #demo-highlight {
    position: fixed; border: 2.5px solid #f59e0b; border-radius: 10px;
    box-shadow: 0 0 0 4px rgba(245,158,11,.16);
    z-index: 99998; pointer-events: none;
    transition: left .45s cubic-bezier(.4,.05,.2,1), top .45s cubic-bezier(.4,.05,.2,1), width .45s cubic-bezier(.4,.05,.2,1), height .45s cubic-bezier(.4,.05,.2,1), opacity .3s ease;
    opacity: 0; left: 0; top: 0; width: 0; height: 0;
  }
  #demo-intro {
    position: fixed; inset: 0; display: flex; flex-direction: column;
    align-items: center; justify-content: center; gap: 18px;
    z-index: 99996;
    font-family: var(--font-instrument), 'Instrument Sans', -apple-system, sans-serif;
    opacity: 1; transition: opacity .7s ease; pointer-events: none;
  }
  #demo-intro .brand { font-size: 46px; font-weight: 700; color: #fff; letter-spacing: -.02em; display: flex; align-items: center; gap: 12px; }
  #demo-intro .brand svg { width: 40px; height: 40px; }
  #demo-intro .sub { font-size: 18px; color: rgba(255,255,255,.65); font-weight: 500; }
  #demo-endcard {
    position: fixed; inset: 0; display: flex; flex-direction: column;
    align-items: center; justify-content: center; gap: 14px;
    color: #fff; z-index: 99997;
    font-family: var(--font-instrument), 'Instrument Sans', -apple-system, sans-serif;
    opacity: 0; transition: opacity .7s ease; pointer-events: none;
  }
  #demo-endcard .tagline { font-size: 34px; font-weight: 700; letter-spacing: -.02em; }
  #demo-endcard .cta { font-size: 19px; color: rgba(255,255,255,.7); }
  #demo-endcard .cta b { color: #fff; font-weight: 600; }
`;

const CURSOR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 26 26">
  <path d="M5.15 3.15 L19.85 11.5 L13.3 12.6 L15.9 20.6 L13.2 21.5 L10.7 13.6 L4.5 16.9 Z"
    fill="#111318" stroke="#ffffff" stroke-width="1.5" stroke-linejoin="round"/>
</svg>`;
const CURSOR_TIP = { x: 5.15, y: 3.15 };

// In-page: find deepest visible element containing `text` (case-insensitive),
// climb to ancestor matching `climb` (class substring or tag name),
// optionally constrain the search to a container found via `within`.
const TARGET_FN = ({ text, climb, within, scroll }) => {
  const t = text.toLowerCase();
  const leaves = (root, txt) => [...root.querySelectorAll('*')].filter((e) => {
    const r = e.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return false;
    if (typeof e.className === 'string' && e.className.includes('sr-only')) return false;
    const c = (e.textContent || '').toLowerCase();
    if (!c.includes(txt)) return false;
    return ![...e.children].some((ch) => (ch.textContent || '').toLowerCase().includes(txt));
  });
  const matchesClimb = (el, c) => (el.className || '').includes(c) || el.tagName.toLowerCase() === c;
  let root = document;
  if (within) {
    let w = leaves(document, within.text.toLowerCase())[0];
    if (w && within.climb) {
      while (w && !matchesClimb(w, within.climb)) w = w.parentElement;
    }
    if (w) root = w;
  }
  let el = leaves(root, t)[0];
  if (!el) return null;
  if (climb) {
    while (el.parentElement && !matchesClimb(el, climb)) el = el.parentElement;
  }
  if (scroll) el.scrollIntoView({ block: 'center' });
  const r = el.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
};

async function injectOverlay(page) {
  await page.evaluate(({ css, svg }) => {
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    for (const id of ['demo-caption', 'demo-cursor', 'demo-ripple', 'demo-highlight', 'demo-intro', 'demo-endcard']) {
      const el = document.createElement('div');
      el.id = id;
      document.body.appendChild(el);
    }
    document.getElementById('demo-cursor').innerHTML = svg;
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#1d5c42';
    document.getElementById('demo-intro').style.background = accent;
    document.getElementById('demo-endcard').style.background = accent;
  }, { css: OVERLAY_CSS, svg: CURSOR_SVG });
}

async function caption(page, text) {
  await page.evaluate((t) => {
    const c = document.getElementById('demo-caption');
    c.textContent = t;
    c.classList.add('show');
  }, text);
}

async function hideCaption(page) {
  await page.evaluate(() => document.getElementById('demo-caption').classList.remove('show'));
}

async function focusOn(page, { text, climb, within, scroll = true, pad = 8, cursor = true }) {
  let box = await page.evaluate(TARGET_FN, { text, climb, within, scroll });
  if (!box) { console.warn(`target not found: ${text}`); return null; }
  await sleep(800);
  box = await page.evaluate(TARGET_FN, { text, climb, within, scroll: false });
  await page.evaluate(({ box, pad, cursor, tip }) => {
    const h = document.getElementById('demo-highlight');
    h.style.left = `${box.x - pad}px`;
    h.style.top = `${box.y - pad}px`;
    h.style.width = `${box.width + pad * 2}px`;
    h.style.height = `${box.height + pad * 2}px`;
    h.style.opacity = '1';
    if (cursor) {
      const c = document.getElementById('demo-cursor');
      c.style.left = `${box.x + box.width / 2 - tip.x}px`;
      c.style.top = `${box.y + box.height / 2 - tip.y}px`;
    }
  }, { box, pad, cursor, tip: CURSOR_TIP });
  await sleep(1100);
  return box;
}

async function clearHighlight(page) {
  await page.evaluate(() => { document.getElementById('demo-highlight').style.opacity = '0'; });
}

async function clickEffect(page) {
  await page.evaluate(() => {
    const cur = document.getElementById('demo-cursor');
    const rip = document.getElementById('demo-ripple');
    rip.style.transition = 'none';
    rip.style.left = `${parseFloat(cur.style.left) + 5}px`;
    rip.style.top = `${parseFloat(cur.style.top) + 3}px`;
    rip.style.transform = 'translate(-50%,-50%) scale(1)';
    rip.style.opacity = '1';
    cur.classList.add('press');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      rip.style.transition = '';
      rip.classList.add('ping');
    }));
  });
  await sleep(380);
  await page.evaluate(() => {
    document.getElementById('demo-cursor').classList.remove('press');
    const rip = document.getElementById('demo-ripple');
    rip.classList.remove('ping');
    rip.style.opacity = '0';
  });
  await sleep(350);
}

// Smooth scale on <main> around a viewport point, with a blur peak mid-move.
async function zoom(page, scale, cx, cy, dur = 900) {
  await page.evaluate(({ scale, cx, cy, dur }) => new Promise((res) => {
    const el = document.querySelector('main');
    if (!el) return res();
    const r = el.getBoundingClientRect();
    const ox = Math.min(Math.max(cx - r.left, 0), r.width);
    const oy = Math.min(Math.max(cy - r.top, 0), r.height);
    const s0 = el.__demoScale || 1;
    el.__demoScale = scale;
    el.style.transformOrigin = `${ox}px ${oy}px`;
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const start = performance.now();
    const frame = (now) => {
      const p = Math.min((now - start) / dur, 1);
      const s = s0 + (scale - s0) * ease(p);
      const blur = Math.abs(scale - s0) * Math.sin(Math.PI * p) * 2.4;
      el.style.transform = `scale(${s})`;
      el.style.filter = blur > 0.12 ? `blur(${blur}px)` : '';
      if (p < 1) requestAnimationFrame(frame);
      else { el.style.filter = ''; res(); }
    };
    requestAnimationFrame(frame);
  }), { scale, cx, cy, dur });
}

async function endCard(page) {
  await page.evaluate(() => {
    const e = document.getElementById('demo-endcard');
    e.innerHTML = `
      <div class="tagline">Know what's agreed. See what changed.</div>
      <div class="cta">Looking for one design team to pilot this — <b>klynt.one</b></div>`;
    e.style.opacity = '1';
    document.getElementById('demo-cursor').style.opacity = '0';
  });
  await sleep(4500);
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: W, height: H },
    recordVideo: { dir: OUT_DIR, size: { width: W, height: H } },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  const videoStart = Date.now();

  // --- auth: sign in via the token endpoint and inject the session cookie ---
  // (signInWithPassword in chrome-headless-shell hangs on the Web Locks API)
  const env = Object.fromEntries(
    readFileSync('.env.local', 'utf8').split('\n')
      .filter((l) => l.includes('='))
      .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, '')]; }),
  );
  const supaUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const tokenRes = await fetch(`${supaUrl}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  const session = await tokenRes.json();
  if (!session.access_token) {
    throw new Error(`Auth failed: ${session.error_description || session.error || 'no session'}`);
  }
  const ref = new URL(supaUrl).hostname.split('.')[0];
  const cookieName = `sb-${ref}-auth-token`;
  const encoded = `base64-${Buffer.from(JSON.stringify(session)).toString('base64url')}`;
  const chunks = encoded.match(/.{1,3000}/g) || [];
  const cookieHeader = chunks
    .map((c, i) => `${chunks.length > 1 ? `${cookieName}.${i}` : cookieName}=${encodeURIComponent(c)}`)
    .join('; ');
  await context.addCookies(chunks.map((c, i) => ({
    name: chunks.length > 1 ? `${cookieName}.${i}` : cookieName,
    value: encodeURIComponent(c),
    url: BASE_URL,
  })));

  // --- seed the sample project and reopen resolved conflicts (idempotent) ---
  // Done from Node so the browser can go straight to the dashboard.
  const authed = (url, opts = {}) =>
    fetch(`${BASE_URL}${url}`, { ...opts, headers: { Cookie: cookieHeader } }).then((r) => r.json());
  const seeded = await authed('/api/projects/demo', { method: 'POST' }).catch(() => null);
  const project = seeded?.project;
  if (project?.id) {
    const st = await authed(`/api/project/state?period=30d&projectId=${project.id}`).catch(() => null);
    for (const c of st?.conflicts || []) {
      if (c.status === 'resolved') {
        await authed(`/api/conflicts/${c.id}/unresolve`, { method: 'POST' }).catch(() => {});
      }
    }
  }
  const dashUrl = `${BASE_URL}/project/${project?.slug || ''}`;

  // Warm-up pass in a non-recording context: compiles the route and primes
  // the page so the recorded load takes seconds, not half a minute.
  const warm = await browser.newContext({ viewport: { width: W, height: H } });
  await warm.addCookies(chunks.map((c, i) => ({
    name: chunks.length > 1 ? `${cookieName}.${i}` : cookieName,
    value: encodeURIComponent(c),
    url: BASE_URL,
  })));
  const warmPage = await warm.newPage();
  await warmPage.goto(dashUrl, { waitUntil: 'domcontentloaded' });
  await warmPage.waitForSelector('text=Checkout flow', { timeout: 120000 }).catch(() => {});
  await warm.close();

  await page.goto(dashUrl, { waitUntil: 'domcontentloaded' });

  // Overlay + title card go up immediately — they cover the skeleton while data loads
  await injectOverlay(page);
  const introAt = Date.now();
  console.log(`intro at +${((introAt - videoStart) / 1000).toFixed(1)}s of video`);
  const introShownAt = Date.now();
  await page.evaluate(() => {
    document.getElementById('demo-intro').innerHTML = `
      <div class="brand">
        <svg viewBox="0 0 24 24" fill="none"><path d="M12 3l7.5 4.3v8.6L12 20.2l-7.5-4.3V7.3L12 3z" stroke="#fff" stroke-width="1.8"/><path d="M8 12l2.6 2.6L16.4 9" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
        Klynt
      </div>
      <div class="sub">Live demo</div>`;
  });
  await page.waitForSelector('text=Checkout flow', { timeout: 120000 });
  await sleep(Math.max(0, 3000 - (Date.now() - introShownAt)));
  await page.evaluate(() => { document.getElementById('demo-intro').style.opacity = '0'; });
  await sleep(800);

  // Scene 1 — an approved decision
  await caption(page, 'The client approved the homepage direction on Tuesday.');
  await focusOn(page, { text: 'Checkout flow', climb: 'rounded-xl' });
  await sleep(2200);

  // Scene 2 — decisions keep their source
  await caption(page, 'Every decision keeps its source.');
  const card = await page.evaluate(TARGET_FN, {
    text: 'checkout flow', climb: 'rounded-xl', scroll: false,
  });
  if (card) {
    await page.evaluate(({ box, tip }) => {
      const c = document.getElementById('demo-cursor');
      c.style.left = `${box.x + box.width / 2 - tip.x}px`;
      c.style.top = `${box.y + box.height - 18 - tip.y}px`;
    }, { box: card, tip: CURSOR_TIP });
    await sleep(1000);
  }
  await sleep(1600);

  // Scene 3 — new conflicting feedback in the feed
  await caption(page, 'Then new feedback lands in the same channel.');
  await focusOn(page, { text: 'deferring approved dark mode', climb: 'items-center', pad: 5 });
  await sleep(2400);

  // Scene 4 — the conflict is flagged (zoom in)
  await caption(page, 'Klynt flags approvals that newer feedback puts in doubt.');
  const attention = { text: 'need your attention', climb: 'section' };
  const conflict = await focusOn(page, { text: 'Dark mode', climb: 'rounded-xl', within: attention });
  if (conflict) {
    await zoom(page, 1.16, conflict.x + conflict.width / 2, conflict.y + conflict.height / 2);
    const zb = await page.evaluate(TARGET_FN, { text: 'Dark mode', climb: 'rounded-xl', within: attention, scroll: false });
    if (zb) await page.evaluate(({ box }) => {
      const h = document.getElementById('demo-highlight');
      h.style.left = `${box.x - 8}px`; h.style.top = `${box.y - 8}px`;
      h.style.width = `${box.width + 16}px`; h.style.height = `${box.height + 16}px`;
    }, { box: zb });
    await sleep(1800);
  }

  // Scene 5 — open the evidence drawer
  await caption(page, 'Every flag comes with the receipts.');
  await zoom(page, 1, W / 2, H / 2); // fixed-position drawer breaks inside a transformed main
  const evidence = await page.evaluate(TARGET_FN, { text: 'View evidence', climb: null, within: attention, scroll: false });
  if (evidence) {
    await page.evaluate(({ box, tip }) => {
      const c = document.getElementById('demo-cursor');
      c.style.left = `${box.x + box.width / 2 - tip.x}px`;
      c.style.top = `${box.y + box.height / 2 - tip.y}px`;
    }, { box: evidence, tip: CURSOR_TIP });
    await sleep(950);
    await clickEffect(page);
    await page.mouse.click(evidence.x + evidence.width / 2, evidence.y + evidence.height / 2).catch(() => {});
    await sleep(1400);
    const drawer = await page.evaluate(() => {
      const els = [...document.querySelectorAll('blockquote, [class*=drawer], [class*=Drawer]')]
        .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 200 && r.height > 80; });
      const el = els[0];
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    });
    if (drawer) {
      await page.evaluate(({ box }) => {
        const h = document.getElementById('demo-highlight');
        h.style.left = `${box.x - 8}px`; h.style.top = `${box.y - 8}px`;
        h.style.width = `${box.width + 16}px`; h.style.height = `${box.height + 16}px`;
      }, { box: drawer });
    }
    await sleep(2400);
    // close the drawer via its backdrop
    await page.mouse.click(80, 360).catch(() => {});
    await sleep(900);
    await clearHighlight(page);
  }

  // Scene 6 — resolve with a real click
  await caption(page, 'Resolve it where it surfaced — not in a meeting.');
  const btnTexts = ['Exclude', 'Remove', 'Accept change', 'Keep current'];
  let btn = null;
  for (const t of btnTexts) {
    btn = await page.evaluate(TARGET_FN, { text: t, climb: null, within: attention, scroll: false });
    if (btn) break;
  }
  if (btn) {
    await page.evaluate(({ box, tip }) => {
      const c = document.getElementById('demo-cursor');
      c.style.left = `${box.x + box.width / 2 - tip.x}px`;
      c.style.top = `${box.y + box.height / 2 - tip.y}px`;
    }, { box: btn, tip: CURSOR_TIP });
    await sleep(900);
    await clickEffect(page);
    await page.mouse.click(btn.x + btn.width / 2, btn.y + btn.height / 2).catch(() => {});
    await sleep(1600);
  }
  await zoom(page, 1, W / 2, H / 2);
  await clearHighlight(page);
  await hideCaption(page);
  await sleep(400);

  // --- end card ---
  await endCard(page);

  await context.close();
  const videoPath = await page.video().path();
  const finalWebm = path.join(OUT_DIR, 'klynt-demo.webm');
  if (existsSync(finalWebm)) renameSync(finalWebm, `${finalWebm}.old`);
  renameSync(videoPath, finalWebm);
  await browser.close();

  let out = finalWebm;
  try {
    const mp4 = path.join(OUT_DIR, 'klynt-demo.mp4');
    const ff = process.env.FFMPEG_PATH || 'ffmpeg';
    // trim the dead time before the intro card appeared
    const trim = Math.max(0, (introAt - videoStart) / 1000 - 0.8);
    execFileSync(ff, ['-y', '-ss', trim.toFixed(2), '-i', finalWebm, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', mp4], { stdio: 'pipe' });
    out = mp4;
  } catch {
    // no ffmpeg — keep webm
  }
  console.log(`Done: ${out}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
