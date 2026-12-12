import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
const b = await chromium.launch({ channel: 'chrome' });

// 1) Screenshot the Disputed card region (clip with padding — the Disputed
//    pill sits at -top-3 outside the card border box)
const pg = await (await b.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 })).newPage();
await pg.goto('http://localhost:3001/', { waitUntil: 'networkidle' });
const card = pg.locator('text=Release scope changed').locator('xpath=ancestor::div[contains(@class,"rounded-card") or contains(@class,"rounded-xl")][1]');
await card.scrollIntoViewIfNeeded();
await pg.waitForTimeout(1600);
const box = await card.boundingBox();
await pg.screenshot({
  path: 'recordings/ui-card.png',
  clip: { x: box.x - 24, y: box.y - 28, width: box.width + 48, height: box.height + 52 },
});

// 2) Compose onto brand field 1600x900
const pg2 = await (await b.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 })).newPage();
const imgB64 = 'data:image/png;base64,' + readFileSync('recordings/ui-card.png').toString('base64');
await pg2.setContent(`<!doctype html><style>
  *{margin:0;box-sizing:border-box}
  body{width:1600px;height:900px;background:#F0EAEC;display:flex;align-items:center;justify-content:center;position:relative}
  img{width:900px}
  .mass{position:absolute}
</style>
<img src="${imgB64}">
<svg class="mass" style="bottom:0;left:0" width="330" height="330" viewBox="0 0 100 100" preserveAspectRatio="none">
  <rect x="0" y="0" width="34" height="34" fill="#A9C8DA"/><rect x="0" y="34" width="100" height="66" fill="#3B1523"/>
</svg>
<svg class="mass" style="top:0;right:0" width="360" height="300" viewBox="0 0 100 100" preserveAspectRatio="none">
  <rect x="0" y="0" width="100" height="55" fill="#A9C8DA"/><rect x="55" y="55" width="45" height="45" fill="#3B1523"/><rect x="20" y="55" width="35" height="20" fill="#E09FB4"/>
</svg>`);
await pg2.screenshot({ path: 'recordings/post-ui-fragment.png' });
await b.close();
console.log('done');
