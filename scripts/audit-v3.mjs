import fs from 'node:fs';
import path from 'node:path';

const articlesDir = path.resolve('src/content/articles');
const beforeCsvPath = path.resolve('reports/content-after-v2.csv');
const outCsv = path.resolve('reports/article-progress-v3.csv');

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
    const m = line.match(/^(\d+),([^,]+),("(?:[^"]|"")*"|[^,]*),([^,]+),(\d+),(\d+),/);
    if (m) {
      beforeMap.set(m[2], Number(m[6]) || 0);
    }
  }
}

const TARGETS = {
  'airport-buying-guide-2026': 8500,
  'monthly-vs-yearly': 8000,
  'kuaili-review': 6000,
  'jilianyun-review': 4500,
  'guangnianti-review': 4500,
  'dalaoyun-review': 4000,
  'guangsuyun-review': 4000,
  'twilight-review': 4000,
  'how-to-read-routes': 4500,
  'unlimited-time-plans-guide': 4500,
  'streaming-and-ai-routing': 4500,
  'router-multi-device-setup': 4500,
  'price-tier-10-20-50-comparison': 4500,
  'ai-vs-streaming-network-differences': 4000,
};

const BRAND_NEEDS_EVIDENCE = new Set([
  'twilight-review',
  'xingdaomeng-review',
  'v2yun-review',
  'feimao-review',
  'zhuguangyun-review',
  'u1s1-review',
  'lingmao-review',
  'liulianyun-review',
  'sujie-review',
  'shanyue-review',
  'shandianshu-review',
  'dalaoyun-review',
  'guangsuyun-review',
  'guangnianti-review',
]);

const BRAND_NEEDS_REVIEW = new Set(['kuaili-review', 'jilianyun-review']);

const files = fs.readdirSync(articlesDir).filter((f) => f.endsWith('.md')).sort();
const rows = [
  'id,slug,title,url,category,before_v3_hanzi,after_v3_hanzi,delta_v3,v3_target,status,evidence_source,notes',
];

const catStats = {};
let totalAfter = 0;
const statusCounts = { PASS: 0, NEEDS_EXPANSION: 0, NEEDS_EVIDENCE: 0, NEEDS_REVIEW: 0 };

files.forEach((file, idx) => {
  const slug = file.replace(/\.md$/, '');
  const raw = fs.readFileSync(path.join(articlesDir, file), 'utf8');
  const titleMatch = raw.match(/^title:\s*"(.*)"/m);
  const catMatch = raw.match(/^category:\s*"(.*)"/m);
  const title = titleMatch ? titleMatch[1] : slug;
  const cat = catMatch ? catMatch[1] : 'unknown';

  const afterHanzi = countHanzi(cleanText(raw));
  const beforeHanzi = beforeMap.get(slug) ?? afterHanzi;
  const delta = afterHanzi - beforeHanzi;
  totalAfter += afterHanzi;

  const target = TARGETS[slug] ?? 3000;

  let status = 'PASS';
  let notes = '达到V3目标且结构完整';
  let evidence = '官方技术文档 / 网络标准 / 00机场品牌信息31.txt';

  if (afterHanzi < target) {
    if (BRAND_NEEDS_EVIDENCE.has(slug)) {
      status = 'NEEDS_EVIDENCE';
      notes = `原始品牌资料仅提供入门价格/链接/优惠码，未虚构测速与节点详情（差${target - afterHanzi}字）`;
      evidence = '00机场品牌信息31.txt（待站长补充测速与完整节点/设备规则）';
    } else if (BRAND_NEEDS_REVIEW.has(slug)) {
      status = 'NEEDS_REVIEW';
      notes = `存在待确认计费周期描述冲突且需更多节点/测速证据（差${target - afterHanzi}字）`;
      evidence = '00机场品牌信息31.txt（含待确认周期字段）';
    } else {
      status = 'NEEDS_EXPANSION';
      notes = `可继续结合官方文档与技术原理深化（当前${afterHanzi}字，目标${target}字）`;
    }
  } else if (BRAND_NEEDS_REVIEW.has(slug)) {
    status = 'NEEDS_REVIEW';
    notes = '已达字数目标，正文已标注原始资料中的计费周期冲突供用户结算页核对';
  }

  statusCounts[status]++;
  if (!catStats[cat]) catStats[cat] = [];
  catStats[cat].push(afterHanzi);

  const esc = (s) => `"${String(s).replace(/"/g, '""')}"`;
  rows.push(
    [
      idx + 1,
      slug,
      esc(title),
      `/wenzhang/${slug}/`,
      cat,
      beforeHanzi,
      afterHanzi,
      delta,
      target,
      status,
      esc(evidence),
      esc(notes),
    ].join(',')
  );
});

fs.writeFileSync(outCsv, rows.join('\n') + '\n', 'utf8');

const summary = {};
for (const [cat, arr] of Object.entries(catStats)) {
  summary[cat] = {
    count: arr.length,
    min: Math.min(...arr),
    avg: Math.round(arr.reduce((a, b) => a + b, 0) / arr.length),
    max: Math.max(...arr),
  };
}

console.log(JSON.stringify({ totalArticles: files.length, totalAfterHanzi: totalAfter, statusCounts, categoryStats: summary }, null, 2));
