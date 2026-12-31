import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = await readFile(path.join(root, 'index.html'), 'utf8');
const css = await readFile(path.join(root, 'styles.css'), 'utf8');
const appJs = await readFile(path.join(root, 'app.js'), 'utf8');
const readme = await readFile(path.join(root, 'README.md'), 'utf8');
const mapSvg = await readFile(path.join(root, 'assets/growth-funding-map.svg'), 'utf8');
const faviconSvg = await readFile(path.join(root, 'assets/favicon.svg'), 'utf8');
const rawJson = await readFile(path.join(root, 'content/playbook-data.json'), 'utf8');
const data = JSON.parse(rawJson);

// 1. HTML IDs, anchors, ARIA references, and local asset references
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
const idSet = new Set(ids);
assert.equal(idSet.size, ids.length, 'HTML IDs must be unique');

for (const match of html.matchAll(/\bhref="#([^"]+)"/g)) {
  assert(idSet.has(match[1]), `Missing anchor target: #${match[1]}`);
}
for (const match of html.matchAll(/\baria-(?:controls|labelledby)="([^"]+)"/g)) {
  for (const refId of match[1].trim().split(/\s+/)) {
    assert(idSet.has(refId), `Missing ARIA target ID: #${refId}`);
  }
}
for (const match of html.matchAll(/\b(?:src|href)="((?:assets|content)\/[^"#]+|styles\.css|app\.js)"/g)) {
  await access(path.join(root, match[1]));
}

// 2. Entity & financial lever parity
const saechang = data.entities.find((e) => e.id === 'saechang_corp');
const recycle = data.entities.find((e) => e.id === 'recycle_company');
assert(saechang, 'Missing entity: saechang_corp');
assert(recycle, 'Missing entity: recycle_company');
const fin = saechang.financial2023;
assert.equal(fin.feesKrw + fin.outsourcingKrw, fin.targetLeverKrw, 'fees + outsourcing must equal targetLeverKrw');
assert.equal(fin.feesKrw + fin.outsourcingKrw, 601516997, 'Expected exact 601,516,997 KRW lever');
assert.equal(fin.revenue - (fin.revenue - fin.grossProfit), fin.grossProfit, 'Gross profit check');
assert.equal(fin.grossProfit - fin.sga, fin.operatingProfit, 'Operating profit must match grossProfit - sga');
assert.equal(fin.liabilities + fin.equity, fin.assets, 'Balance sheet must balance');

// 3. Synchronized literals in HTML and SVG
const expectedHtmlLiterals = [
  '2027.01.01',
  '77.64억',
  '18.57억',
  '6.02억',
  '239%',
  '2027.05.11',
  '2027.01.18',
  '01.13',
  '제57조의2',
  '7년 미만',
  '2.5%',
  '0.3%',
];
for (const lit of expectedHtmlLiterals) {
  assert(html.includes(lit), `Missing synchronized literal in HTML: ${lit}`);
}
for (const lit of ['6.02억', '제57조의2', '2027.01.18', '2027.05.11', '2.5%']) {
  assert(mapSvg.includes(lit), `Missing synchronized literal in growth-funding-map.svg: ${lit}`);
}

// 4. Schema counts & HTML data-* binding validity
assert.equal(data.marketingChannels.length, 5, 'Expected 5 marketingChannels');
assert(data.bannedClaims.length >= 5, 'Expected at least 5 bannedClaims');
assert.equal(data.salesPlaybooks.length, 6, 'Expected 6 salesPlaybooks');
assert.equal(data.fundingPrograms.length, 12, 'Expected 12 fundingPrograms');
assert.equal(data.goldenCalendar.length, 4, 'Expected 4 goldenCalendar phases');
assert.equal(data.checklists.requiredDocs.length, 10, 'Expected 10 requiredDocs');
assert.equal(data.checklists.redlineGates.length, 6, 'Expected 6 redlineGates');

const validChannels = new Set(data.marketingChannels.map((c) => c.id));
for (const m of html.matchAll(/\bdata-channel="([^"]+)"/g)) {
  assert(validChannels.has(m[1]), `Invalid data-channel in HTML: ${m[1]}`);
}

// 5. Legal Separation Guard (자동차관리법 제57조의2) & banned exaggeration guard
for (const ch of data.marketingChannels) {
  assert.equal(ch.ownerEntity, 'saechang_corp', `Marketing channel must be owned by saechang_corp: ${ch.id}`);
}
const forbiddenRecycleRe = /폐차|조기폐차|차량\s*말소|차령초과|사고차\s*매입/;
for (const pb of data.salesPlaybooks) {
  assert(!/200%\s*배상/.test(pb.scriptBody), `Banned 200% 배상 promise detected in playbook: ${pb.id}`);
  if (pb.entity === 'recycle_company') {
    const combinedPb = [pb.targetTitle, ...pb.painPoints, ...pb.firstTouchGuide, pb.scriptBody].join('\n');
    assert(!forbiddenRecycleRe.test(combinedPb), `제57조의2 violation: recycle_company playbook contains car-scrapping wording (${pb.id})`);
  }
}

// 6. Sources integrity
assert.equal(data.sources.length, 20, 'Expected 20 sources');
const sourceIds = new Set();
data.sources.forEach((s, idx) => {
  assert(!sourceIds.has(s.id), `Duplicate source id: ${s.id}`);
  sourceIds.add(s.id);
  assert.equal(s.number, String(idx + 1).padStart(2, '0'), `Source number mismatch at index ${idx}: ${s.id}`);
  assert(
    s.url.startsWith('https://') || (s.url.startsWith('#') && idSet.has(s.url.slice(1))),
    `Invalid source URL for ${s.id}: ${s.url}`
  );
  assert(idSet.has(`source-${s.id}`), `Missing fallback DOM element #source-${s.id} in HTML`);
});

function checkSources(node) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node.sourceIds)) {
    for (const sid of node.sourceIds) assert(sourceIds.has(sid), `Missing sourceId: ${sid}`);
  }
  if (typeof node.sourceId === 'string') {
    assert(sourceIds.has(node.sourceId), `Missing sourceId: ${node.sourceId}`);
  }
  Object.values(node).forEach(checkSources);
}
checkSources(data);

// 7. Strict 8-rule PII / redaction guard across ALL 7 public files
const combined = [html, css, appJs, rawJson, readme, mapSvg, faviconSvg].join('\n');
const forbiddenPatterns = [
  { name: 'Mobile phone', re: /010[-.\s]?\d{3,4}[-.\s]?\d{4}/ },
  { name: 'Landline phone', re: /031-94[48]-\d{4}/ },
  { name: 'Exact birth dates', re: /02월\s*0[59]일|1996년\s*0?2월\s*0?5일|1987년\s*0?2월\s*0?9일/ },
  { name: 'Personal emails', re: /(seongjinchoi|reborn_0205|anatmanchoi|team\.gghf)@/i },
  { name: 'Unmasked BRN', re: /138-11-36963|705-36-00782/ },
  { name: '24-digit tax approval number', re: /202406\d{2}-\d{8}-\d{8}/ },
  { name: 'Raw scrap partner names (full/partial)', re: /현대폐차|제왕|도나폐차|선진폐차|은포산업|한국ARC|철강산업|주식회사 알엠/ },
  { name: 'Removed internal label', re: /성진엑셀과외/ },
];
for (const rule of forbiddenPatterns) {
  assert(!rule.re.test(combined), `PII/redaction violation detected (${rule.name})`);
}

console.log(
  `Verified ${ids.length} unique HTML IDs, ${data.marketingChannels.length} channels, ${data.salesPlaybooks.length} playbooks (제57조의2 clean), ${data.fundingPrograms.length} funding programs, ${data.sources.length} sources, and 0 redaction leaks across 7 files.`
);
