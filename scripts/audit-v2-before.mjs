import fs from 'node:fs';
import path from 'node:path';

const articlesDir = path.resolve('src/content/articles');
const outCsv = path.resolve('reports/content-before-v2.csv');

function parseFrontmatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!m) return { fm: {}, body: raw };
  const fmText = m[1];
  const body = m[2];
  const titleMatch = fmText.match(/^title:\s*"(.*)"/m);
  const catMatch = fmText.match(/^category:\s*"(.*)"/m);
  const descMatch = fmText.match(/^description:\s*"(.*)"/m);
  return {
    fm: {
      title: titleMatch ? titleMatch[1] : '',
      category: catMatch ? catMatch[1] : '',
      description: descMatch ? descMatch[1] : '',
    },
    body,
  };
}

function cleanText(rawBody) {
  let t = rawBody;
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

const files = fs.readdirSync(articlesDir).filter((f) => f.endsWith('.md')).sort();
const rows = [
  'id,slug,title,url,source_path,source_hanzi,rendered_hanzi,category,main_problem,content_gap,evidence_basis,needed_additions',
];

let totalHanzi = 0;
files.forEach((file, idx) => {
  const slug = file.replace(/\.md$/, '');
  const fullPath = path.join(articlesDir, file);
  const raw = fs.readFileSync(fullPath, 'utf8');
  const { fm, body } = parseFrontmatter(raw);
  const hanzi = countHanzi(cleanText(body));
  totalHanzi += hanzi;
  const esc = (s) => `"${String(s).replace(/"/g, '""')}"`;
  const url = `/wenzhang/${slug}/`;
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
  const gap = Math.max(0, target - hanzi);
  rows.push(
    [
      idx + 1,
      slug,
      esc(fm.title),
      url,
      `src/content/articles/${file}`,
      hanzi,
      hanzi,
      fm.category,
      esc(fm.description),
      esc(gap > 0 ? `距离V2目标(${target})差${gap}字` : '已达标'),
      esc('00机场品牌信息31.txt 与 V7.2 技术规范'),
      esc(gap > 0 ? '深化原理分析、费用算账、适用/不适用边界与决策流程' : '结构复核与内链优化'),
    ].join(',')
  );
});

fs.writeFileSync(outCsv, rows.join('\n') + '\n', 'utf8');
console.log(`Audited ${files.length} articles. Total Hanzi before V2: ${totalHanzi}`);
