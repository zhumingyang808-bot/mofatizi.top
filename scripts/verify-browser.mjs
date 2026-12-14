import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { chromium } from 'playwright-core';

const distDir = path.resolve('dist-prod');
const shotDir = path.resolve('reports/screenshots-v31');
fs.mkdirSync(shotDir, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.pagefind': 'application/octet-stream',
  '.pf_meta': 'application/octet-stream',
  '.pf_fragment': 'application/octet-stream',
  '.pf_index': 'application/octet-stream',
  '.wasm': 'application/wasm',
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  let filePath = path.join(distDir, urlPath === '/' ? 'index.html' : urlPath);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }
  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fs.readFileSync(path.join(distDir, '404.html')));
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}`;

const browser = await chromium.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  args: ['--no-sandbox', '--disable-gpu'],
});

const report = {
  viewports: [],
  interactions: {},
  consoleErrors: [],
  failedRequests: [],
};

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  page.on('console', (msg) => {
    if (msg.type() === 'error') report.consoleErrors.push(msg.text());
  });
  page.on('requestfailed', (req) => {
    report.failedRequests.push(`${req.url()} (${req.failure()?.errorText})`);
  });

  // 12 Viewports on Homepage
  const widths = [320, 360, 375, 390, 414, 430, 768, 1024, 1280, 1366, 1440, 1920];
  for (const w of widths) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    const metrics = await page.evaluate(() => {
      const brokenImgs = Array.from(document.querySelectorAll('img')).filter((i) => !i.complete || i.naturalWidth === 0).length;
      const h1 = document.querySelector('h1');
      const h1Rect = h1 ? h1.getBoundingClientRect() : null;
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        brokenImgs,
        h1Height: h1Rect ? Math.round(h1Rect.height) : 0,
        h1Text: h1?.textContent?.replace(/\s+/g, ' ').trim() || '',
      };
    });
    report.viewports.push({ width: w, ...metrics });
  }

  // Desktop 1440x900 Screenshots
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(shotDir, '01-home-desktop-top.png') });
  await page.screenshot({ path: path.join(shotDir, '02-home-desktop-full.png'), fullPage: true });
  await page.locator('.focus-brand-card').screenshot({ path: path.join(shotDir, '05-focus-brand-kuaili.png') });
  await page.locator('.brand-grid').screenshot({ path: path.join(shotDir, '06-top6-airports.png') });
  await page.locator('.featured-grid').screenshot({ path: path.join(shotDir, '07-featured-cards.png') });
  await page.locator('.tools-v3-grid').screenshot({ path: path.join(shotDir, '08-three-tools.png') });
  await page.locator('.outlook-banner').screenshot({ path: path.join(shotDir, '09-2027-outlook.png') });
  await page.locator('.site-footer').screenshot({ path: path.join(shotDir, '10-footer.png') });

  // Interactive checks
  await page.locator('.focus-brand-card .copy-promo-btn').click();
  report.interactions.homePromoCopy = await page.locator('.focus-brand-card .copy-promo-btn').textContent();

  await page.goto(`${baseUrl}/gongju/feiyong/`, { waitUntil: 'networkidle' });
  await page.locator('.preset-btn').nth(1).click();
  report.interactions.feeCalcYearly = await page.locator('#res-monthly').textContent();

  await page.goto(`${baseUrl}/search/`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.getElementById('search-status')?.textContent?.includes('就绪'));
  await page.fill('#site-search-input', '快狸');
  await page.waitForTimeout(250);
  report.interactions.searchFirstTitle = await page.locator('.search-result-item h3').first().textContent();

  // Mobile 390px top & 375px full
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(shotDir, '03-home-390-mobile-top.png') });
  await page.locator('#mobile-menu-open').click();
  await page.waitForTimeout(150);
  report.interactions.mobileDrawerVisible = await page.locator('#mobile-drawer').isVisible();

  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(shotDir, '04-home-375-mobile-full.png'), fullPage: true });
} finally {
  await browser.close();
  server.close();
}

fs.writeFileSync(path.resolve('reports/browser-verification-v31.json'), JSON.stringify(report, null, 2), 'utf8');
console.log(JSON.stringify({
  overflowCount: report.viewports.filter((v) => v.overflow).length,
  brokenImgCount: report.viewports.reduce((s, v) => s + v.brokenImgs, 0),
  consoleErrorsCount: report.consoleErrors.length,
  failedRequestsCount: report.failedRequests.length,
  interactions: report.interactions,
  screenshotsSaved: fs.readdirSync(shotDir).length,
}, null, 2));
