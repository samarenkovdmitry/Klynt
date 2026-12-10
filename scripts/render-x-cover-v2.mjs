/**
 * X cover v2 — серия вариантов 1500x500.
 *   node scripts/render-x-cover-v2.mjs
 * Output: recordings/x-covers/<id>.png + recordings/x-covers/_contact.png
 * Аватар занимает нижний левый угол (~67% высоты, круг ~335px у x<420,y>280) —
 * там держим однородное поле.
 */
import { chromium } from 'playwright';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const HOST = 'http://localhost:3001';
const OUT = 'recordings/x-covers';

const fontB64 = (name) =>
  `data:font/woff2;base64,${readFileSync(path.resolve('app/_fonts', name)).toString('base64')}`;

const FONTS = `
  @font-face { font-family:'Switzer'; src:url('${fontB64('switzer-400.woff2')}') format('woff2'); font-weight:400; }
  @font-face { font-family:'Switzer'; src:url('${fontB64('switzer-500.woff2')}') format('woff2'); font-weight:500; }
  @font-face { font-family:'Switzer'; src:url('${fontB64('switzer-600.woff2')}') format('woff2'); font-weight:600; }
  @font-face { font-family:'Switzer'; src:url('${fontB64('switzer-700.woff2')}') format('woff2'); font-weight:700; }
`;

const DARK = '#3B1523', ICE = '#A9C8DA', PINK = '#E09FB4', LIGHT = '#F0EAEC', INK = '#151A23';
const HEADLINE = 'Know what&rsquo;s agreed.<br>See what&rsquo;s changed.';
const SLOGAN = 'Different perspectives.<br>Common ground.';

function doc(body, bg = LIGHT) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    ${FONTS}
    * { margin:0; box-sizing:border-box; font-family:'Switzer',sans-serif; }
    body { width:1500px; height:500px; background:${bg}; position:relative; overflow:hidden; }
    .logo { position:absolute; height:46px; }
    h1 { font-size:52px; font-weight:600; letter-spacing:-.025em; line-height:1.1; color:${INK}; }
    .url { font-size:24px; font-weight:500; color:rgba(21,26,35,.55); }
  </style></head><body>${body}</body></html>`;
}

const logoImg = (style) =>
  `<img class="logo" src="${HOST}/klynt-logo.png" style="${style}">`;

/* Массы как в текущей обложке: левый кластер (айс+пинк+бордо), правый (айс+бордо) */
const clusterLeft = `<svg viewBox="0 0 520 500" preserveAspectRatio="none" style="position:absolute;top:0;left:0;width:520px;height:500px">
    <rect x="0" y="135" width="510" height="365" fill="${DARK}"/>
    <rect x="130" y="85" width="380" height="110" fill="${PINK}"/>
    <rect x="0" y="0" width="130" height="135" fill="${ICE}"/>
  </svg>`;

const clusterRight = `<svg viewBox="0 0 480 500" preserveAspectRatio="none" style="position:absolute;top:0;right:0;width:480px;height:500px">
    <rect x="0" y="60" width="480" height="225" fill="${ICE}"/>
    <rect x="270" y="135" width="210" height="365" fill="${DARK}"/>
  </svg>`;

/* Лого на левом айс-блоке, url на правой айс-плите — как сейчас */
const logoOnIce = logoImg('left:44px;top:44px');
const urlOnIce = `<div class="url" style="position:absolute;right:64px;top:88px">klynt.one</div>`;

/* Продуктовая пилюля из текущей обложки */
const pill = (style, label = 'Guest checkout', status = '✓ Ships with release', statusBg = '#DDF3E4', statusColor = '#0C6B3E') =>
  `<div style="position:absolute;${style};height:64px;background:#fff;border-radius:999px;box-shadow:0 10px 30px rgba(21,26,35,.14);display:flex;align-items:center;padding:0 12px 0 8px;gap:16px">
    <span style="display:flex;margin-left:4px">
      <img src="${HOST}/avatars/anna.jpg" style="width:48px;height:48px;border-radius:50%;border:3px solid #fff;object-fit:cover">
      <img src="${HOST}/avatars/user2.jpg" style="width:48px;height:48px;border-radius:50%;border:3px solid #fff;object-fit:cover;margin-left:-16px">
    </span>
    <span style="font-size:22px;font-weight:500;color:${INK};white-space:nowrap">${label}</span>
    <span style="font-size:19px;font-weight:600;color:${statusColor};background:${statusBg};border-radius:999px;padding:8px 16px;white-space:nowrap">${status}</span>
  </div>`;

const VARIANTS = [
  // h — базовая: те же массы, пилюля по центру (реплика текущей для сравнения)
  ['h-pill-center', doc(`
    ${clusterLeft}${clusterRight}
    ${logoOnIce}${urlOnIce}
    ${pill('left:50%;top:150px;transform:translateX(-50%)')}
  `)],
  // i — пилюля вверху по центру, под ней слоган
  ['i-pill-slogan', doc(`
    ${clusterLeft}${clusterRight}
    ${logoOnIce}${urlOnIce}
    ${pill('left:50%;top:88px;transform:translateX(-50%)')}
    <h1 style="position:absolute;left:0;right:0;top:230px;text-align:center;font-size:44px">${SLOGAN.replace('<br>', ' ')}</h1>
  `)],
  // j — без пилюли: заголовок по центру
  ['j-headline-only', doc(`
    ${clusterLeft}${clusterRight}
    ${logoOnIce}${urlOnIce}
    <h1 style="position:absolute;left:0;right:0;top:180px;text-align:center">Know what&rsquo;s agreed.<br>See what&rsquo;s changed.</h1>
  `)],
  // k — пилюля смещена влево от центра
  ['k-pill-left', doc(`
    ${clusterLeft}${clusterRight}
    ${logoOnIce}${urlOnIce}
    ${pill('left:400px;top:150px')}
  `)],
  // l — минимум: только массы + лого + url, центр пустой
  ['l-empty-center', doc(`
    ${clusterLeft}${clusterRight}
    ${logoOnIce}${urlOnIce}
  `)],
  // m — две пилюли: решение + конфликт под ним
  ['m-two-pills', doc(`
    ${clusterLeft}${clusterRight}
    ${logoOnIce}${urlOnIce}
    ${pill('left:50%;top:96px;transform:translateX(-50%)')}
    ${pill('left:50%;top:200px;transform:translateX(-50%)', 'Add avatar upload', '⚠ Needs decision', '#F6E3E7', '#9E2B46')}
  `)],
  // n — асимметрия: правый кластер выше и шире, пилюля правее центра
  ['n-shifted-masses', doc(`
    <svg viewBox="0 0 520 500" preserveAspectRatio="none" style="position:absolute;top:0;left:0;width:420px;height:500px">
      <rect x="0" y="200" width="420" height="300" fill="${DARK}"/>
      <rect x="130" y="85" width="290" height="115" fill="${PINK}"/>
      <rect x="0" y="0" width="130" height="135" fill="${ICE}"/>
    </svg>
    <svg viewBox="0 0 560 500" preserveAspectRatio="none" style="position:absolute;top:0;right:0;width:560px;height:500px">
      <rect x="0" y="0" width="560" height="290" fill="${ICE}"/>
      <rect x="200" y="290" width="360" height="210" fill="${DARK}"/>
      <rect x="140" y="210" width="120" height="80" fill="${PINK}"/>
    </svg>
    ${logoOnIce}${urlOnIce}
    ${pill('left:590px;top:330px')}
  `)],
];

const browser = await chromium.launch({ channel: 'chrome' });
const ctx = await browser.newContext({ viewport: { width: 1500, height: 500 }, deviceScaleFactor: 1 });
const pg = await ctx.newPage();
mkdirSync(OUT, { recursive: true });

for (const [name, html] of VARIANTS) {
  await pg.setContent(html, { waitUntil: 'networkidle' });
  await pg.screenshot({ path: path.join(OUT, `${name}.png`) });
  console.log(`${name}.png`);
}

// Contact sheet — все варианты сеткой + зона аватара пунктиром
const cells = VARIANTS.map(([name, html], i) => `
  <div style="margin:28px 0">
    <div style="font:600 20px 'Switzer';color:#6e746f;margin-bottom:8px">${name}</div>
    <div style="position:relative;width:1500px;height:500px;overflow:hidden;border:1px solid #e7e9e6;border-radius:8px">
      <iframe srcdoc="${html.replace(/"/g, '&quot;')}" style="width:1500px;height:500px;border:0" scrolling="no"></iframe>
      <div style="position:absolute;left:40px;bottom:-160px;width:335px;height:335px;border:2px dashed rgba(21,26,35,.35);border-radius:50%;background:rgba(255,255,255,.5);pointer-events:none"></div>
    </div>
  </div>`).join('');

const sheetDoc = `<!doctype html><html><head><meta charset="utf-8"><style>
  ${FONTS}
  body { margin:0; background:#fafbf9; padding:40px; }
  h1 { font-family:'Switzer'; font-size:26px; font-weight:600; color:#151a23; }
</style></head><body><h1>X cover — вариации текущей (серия 3)</h1>${cells}</body></html>`;

const pg2 = await browser.newPage({ viewport: { width: 1620, height: 1000 }, deviceScaleFactor: 0.55 });
await pg2.setContent(sheetDoc, { waitUntil: 'networkidle' });
await pg2.screenshot({ path: path.join(OUT, '_contact.png'), fullPage: true });
await browser.close();
console.log('_contact.png');
