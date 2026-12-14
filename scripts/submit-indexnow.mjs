import fs from 'node:fs';
import path from 'node:path';

const HOST = 'mofatizi.top';
const KEY = 'bd48c1977f0bd781b01cb8cee0a22dbe';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const sitemapPath = path.resolve('dist-prod/sitemap-0.xml');

if (!fs.existsSync(sitemapPath)) {
  console.error('Missing dist-prod/sitemap-0.xml. Run `npm run build:prod` first.');
  process.exit(1);
}

const xml = fs.readFileSync(sitemapPath, 'utf8');
const urlList = [...xml.matchAll(/<loc>(https:\/\/[^<]+)<\/loc>/g)].map((m) => m[1]);

const payload = {
  host: HOST,
  key: KEY,
  keyLocation: KEY_LOCATION,
  urlList,
};

console.log(`Prepared IndexNow payload for ${urlList.length} URLs (keyLocation: ${KEY_LOCATION}).`);

if (process.argv.includes('--submit')) {
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });
  console.log(`IndexNow response: HTTP ${res.status} ${res.statusText}`);
} else {
  console.log('Dry run only. Deploy the site first so keyLocation is live, then run: node scripts/submit-indexnow.mjs --submit');
}
