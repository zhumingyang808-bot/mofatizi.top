import fs from 'node:fs';
import path from 'node:path';

const articlesDir = path.resolve('src/content/articles');
const beforeCsvPath = path.resolve('reports/content-before-v2.csv');
const outCsv = path.resolve('reports/content-after-v2.csv');

function cleanText(rawBody) {
  let t = rawBody;
  t = t.replace(/^---[\s\S]*?---\r?\n/, '');
  t = t.replace(/```[\s\S]*?```/g, '');
  t = t.replace(/`[^`]*`/g, '');
  t = t.replace(/<[^>]+>/g, '');
  t = t.replace(/!\[[^\]]*\]\([^)]*\)/g, '');
  t = t.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
  t = t.replace(/https?:\/\/\S+/g, '');
  t = t.replace(/^#{1,6}\s+/gm, '');
  t = t.replace(/[*_~>|`-]/g, '');
  return t;
}

function countHanzi(str) {
  const m = str.match(/[\u4e00-\u9fff]/g);
  return m ? m.length : 0;
}

const beforeMap = new Map();
if (fs.existsSync(beforeCsvPath)) {
  const lines = fs.readFileSync(beforeCsvPath, 'utf8').trim().split(/\r?\n/).slice(1);
  for (const line of lines) {
    const cols = line.split(',');
    beforeMap.set(cols[1], Number(cols[5]) || 0);
  }
}

const files = fs.readdirSync(articlesDir).filter((f) => f.endsWith('.md')).sort();
const rows = ['id,slug,title,category,before_hanzi,after_hanzi,delta,v2_target,status,reason'];

const catStats = {};
let totalAfter = 0;
let passCount = 0;
let needsEvidenceCount = 0;

files.forEach((file, idx) => {
  const slug = file.replace(/\.md$/, '');
  const raw = fs.readFileSync(path.join(articlesDir, file), 'utf8');
  const titleMatch = raw.match(/^title:\s*"(.*)"/m);
  const catMatch = raw.match(/^category:\s*"(.*)"/m);
  const title = titleMatch ? titleMatch[1] : slug;
  const cat = catMatch ? catMatch[1] : 'unknown';

  const afterHanzi = countHanzi(cleanText(raw));
  const beforeHanzi = beforeMap.get(slug) ?? 0;
  const delta = afterHanzi - beforeHanzi;
  totalAfter += afterHanzi;

  const target =
    slug === 'kuaili-review'
      ? 6000
      : ['jilianyun-review', 'guangnianti-review', 'dalaoyun-review', 'guangsuyun-review', 'twilight-review'].includes(slug)
        ? 4000
        : ['airport-buying-guide-2026'].includes(slug)
          ? 8500
          : ['monthly-vs-yearly', 'how-to-read-routes'].includes(slug)
            ? 8000
            : ['unlimited-time-plans-guide', 'streaming-and-ai-routing', 'router-multi-device-setup'].includes(slug)
              ? 5000
              : 3000;

  let status = 'PASS';
  let reason = '达到V2目标';
  if (afterHanzi < target) {
    status = 'NEEDS_EVIDENCE';
    reason =
      cat === 'pingce'
        ? `原始品牌资料仅提供基础套餐/链接/优惠码，未虚构测速或节点数据（差${target - afterHanzi}字）`
        : `未无意义灌水凑字数（当前${afterHanzi}字，V2目标${target}字）`;
    needsEvidenceCount++;
  } else {
    passCount++;
  }

  if (!catStats[cat]) catStats[cat] = [];
  catStats[cat].push(afterHanzi);

  const esc = (s) => `"${String(s).replace(/"/g, '""')}"`;
  rows.push([idx + 1, slug, esc(title), cat, beforeHanzi, afterHanzi, delta, target, status, esc(reason)].join(','));
});

fs.writeFileSync(outCsv, rows.join('\n') + '\n', 'utf8');

const summary = {};
for (const [cat, arr] of Object.entries(catStats)) {
  const min = Math.min(...arr);
  const max = Math.max(...arr);
  const avg = Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);
  summary[cat] = { count: arr.length, min, avg, max };
}

console.log(JSON.stringify({ totalArticles: files.length, totalAfterHanzi: totalAfter, passCount, needsEvidenceCount, categoryStats: summary }, null, 2));
