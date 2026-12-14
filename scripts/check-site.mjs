import fs from 'node:fs';
import path from 'node:path';

const targetDir = path.resolve(process.argv[2] || 'dist-prod');
const FORBIDDEN_PHRASES = [
  '未核实',
  '未测试',
  '商业指定顺序',
  '非实测排名',
  '本站尚未独立实测',
  '尚未实测',
  '规则待核实',
  '榜单顺序为商业合作排序',
];

if (!fs.existsSync(targetDir)) {
  console.error(`Build directory not found: ${targetDir}`);
  process.exit(1);
}

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else files.push(full);
  }
  return files;
}

const allFiles = walk(targetDir);
const htmlFiles = allFiles.filter((f) => f.endsWith('.html'));

let forbiddenHits = [];
let missingCanonical = [];
let internalBroken = [];
let noindexInProd = [];

for (const file of htmlFiles) {
  const rel = '/' + path.relative(targetDir, file).replace(/\\/g, '/').replace(/index\.html$/, '');
  const html = fs.readFileSync(file, 'utf8');

  for (const phrase of FORBIDDEN_PHRASES) {
    if (html.includes(phrase)) {
      forbiddenHits.push(`${rel}: ${phrase}`);
    }
  }

  if (!html.includes('<link rel="canonical"')) {
    missingCanonical.push(rel);
  }

  if (targetDir.endsWith('dist-prod') && rel !== '/search/' && rel !== '/404.html') {
    if (html.includes('content="noindex')) {
      noindexInProd.push(rel);
    }
  }

  const htmlWithoutScripts = html.replace(/<script[\s\S]*?<\/script>/gi, '');
  const hrefMatches = [...htmlWithoutScripts.matchAll(/href="(\/[^"#?]*)"/g)].map((m) => m[1]);
  for (const href of hrefMatches) {
    if (href.startsWith('/pagefind/')) continue;
    const candidate1 = path.join(targetDir, href.replace(/^\//, ''), 'index.html');
    const candidate2 = path.join(targetDir, href.replace(/^\//, ''));
    if (!fs.existsSync(candidate1) && !fs.existsSync(candidate2)) {
      internalBroken.push(`${rel} -> ${href}`);
    }
  }
}

const sitemapPath = path.join(targetDir, 'sitemap-0.xml');
let sitemapUrls = [];
if (fs.existsSync(sitemapPath)) {
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  sitemapUrls = [...xml.matchAll(/<loc>(https:\/\/mofatizi\.top[^<]*)<\/loc>/g)].map((m) =>
    m[1].replace('https://mofatizi.top', '')
  );
}

const pagefindExists = fs.existsSync(path.join(targetDir, 'pagefind', 'pagefind.js'));
const rssExists = fs.existsSync(path.join(targetDir, 'rss.xml'));
const robotsExists = fs.existsSync(path.join(targetDir, 'robots.txt'));

console.log(JSON.stringify({
  targetDir,
  htmlCount: htmlFiles.length,
  sitemapUrlCount: sitemapUrls.length,
  pagefindExists,
  rssExists,
  robotsExists,
  forbiddenHitsCount: forbiddenHits.length,
  missingCanonicalCount: missingCanonical.length,
  noindexInProdCount: noindexInProd.length,
  internalBrokenCount: internalBroken.length,
  internalBrokenSample: internalBroken.slice(0, 10),
  forbiddenHits: forbiddenHits.slice(0, 10),
}, null, 2));

if (forbiddenHits.length > 0 || missingCanonical.length > 0 || internalBroken.length > 0 || noindexInProd.length > 0) {
  process.exit(1);
}
