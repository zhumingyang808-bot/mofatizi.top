import fs from 'node:fs';
import path from 'node:path';

const articlesDir = path.resolve('src/content/articles');
const csvPath = path.resolve('reports/article-progress.csv');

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

function stripFrontmatterAndCode(raw) {
  let text = raw.replace(/^---[\s\S]*?---\s*/, '');
  text = text.replace(/```[\s\S]*?```/g, '');
  text = text.replace(/`[^`]*`/g, '');
  text = text.replace(/https?:\/\/\S+/g, '');
  text = text.replace(/!\[[^\]]*\]\([^)]*\)/g, '');
  text = text.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
  return text;
}

function countHanzi(text) {
  const matches = text.match(/[\u4e00-\u9fff]/g);
  return matches ? matches.length : 0;
}

if (!fs.existsSync(csvPath)) {
  console.error('Missing reports/article-progress.csv');
  process.exit(1);
}

const csvLines = fs.readFileSync(csvPath, 'utf8').trim().split(/\r?\n/);
const header = csvLines[0];
const rows = csvLines.slice(1).map((line) => {
  const [id, slug, title, category, min_hanzi, source_hanzi, rendered_hanzi, status] = line.split(',');
  return { id, slug, title, category, min_hanzi: Number(min_hanzi), source_hanzi: Number(source_hanzi), rendered_hanzi: Number(rendered_hanzi), status };
});

let readyCount = 0;
let failed = [];

for (const row of rows) {
  const filePath = path.join(articlesDir, `${row.slug}.md`);
  if (!fs.existsSync(filePath)) {
    row.source_hanzi = 0;
    row.rendered_hanzi = 0;
    row.status = 'pending';
    continue;
  }
  const raw = fs.readFileSync(filePath, 'utf8');
  const clean = stripFrontmatterAndCode(raw);
  const hanzi = countHanzi(clean);
  row.source_hanzi = hanzi;
  row.rendered_hanzi = hanzi;

  const hits = FORBIDDEN_PHRASES.filter((p) => raw.includes(p));
  if (hits.length > 0) {
    row.status = 'failed_forbidden';
    failed.push(`${row.slug}: forbidden phrases [${hits.join(', ')}]`);
  } else if (hanzi < row.min_hanzi || hanzi < 1200) {
    row.status = 'pending_short';
    failed.push(`${row.slug}: ${hanzi} < min ${row.min_hanzi}`);
  } else {
    row.status = 'ready';
    readyCount++;
  }
}

const outCsv = [
  header,
  ...rows.map((r) => `${r.id},${r.slug},${r.title},${r.category},${r.min_hanzi},${r.source_hanzi},${r.rendered_hanzi},${r.status}`),
].join('\n');

fs.writeFileSync(csvPath, outCsv + '\n', 'utf8');

console.log(`Articles ready: ${readyCount} / ${rows.length}`);
if (failed.length > 0) {
  console.log('Issues:', failed);
}
