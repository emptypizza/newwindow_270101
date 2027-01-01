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

// 2. Entity & financial accounting parity
const saechang = data.entities.find((e) => e.id === 'saechang_corp');
const recycle = data.entities.find((e) => e.id === 'recycle_company');
assert(saechang, 'Missing entity: saechang_corp');
assert(recycle, 'Missing entity: recycle_company');
const fin = saechang.financial2023;
assert.equal(fin.feesKrw + fin.outsourcingKrw, fin.targetLeverKrw, 'fees + outsourcing must equal targetLeverKrw');
assert.equal(fin.feesKrw + fin.outsourcingKrw, 601516997, 'Expected exact 601,516,997 KRW sum');
assert.equal(fin.inventory2023, 1222793000, 'Expected exact 2023 ending inventory');
assert.equal(fin.grossProfit - fin.sga, fin.operatingProfit, 'Operating profit must match grossProfit - sga');
assert.equal(fin.liabilities + fin.equity, fin.assets, 'Balance sheet must balance');

// 3. Synchronized literals in HTML and SVG
const expectedHtmlLiterals = [
  '2027.01.01',
  '77.64억',
  '18.57억',
  '3.14억',
  '2.88억',
  '12.23억',
  '1.5억',
  '239%',
  '2027.05.11',
  '2027.01.18',
  '01.13',
  '제57조의2',
  '7년 미만',
  '2.5%',
  '0.3%',
  'E38311',
  'E38312',
  'G46791',
  '5명 미만',
];
for (const lit of expectedHtmlLiterals) {
  assert(html.includes(lit), `Missing synchronized literal in HTML: ${lit}`);
}
for (const lit of ['3.14억', '2.88억', '12.23억', '1.5억', '제57조의2', '2027.01.18', '2027.05.11', '2.5%']) {
  assert(mapSvg.includes(lit), `Missing synchronized literal in growth-funding-map.svg: ${lit}`);
}

// 4. Stale / debunked claims regression guard across public documents
// Note: Allow explicit negation/ban phrasing in bannedClaims/cutItems/methodology notes only by targeting positive erroneous forms.
const stalePatterns = [
  { name: 'Outdated KSIC 38301', re: /\b38301\b/ },
  { name: 'Wrong recycling threshold (10인 미만)', re: /재활용\s*10인\s*미만/ },
  { name: 'Unverified SEMAS youth-employment 70M', re: /청년고용연계\s*7,?000만|청년고용\s*7천만/ },
  { name: 'Stale meta/fallback count 5종 or 10종', re: /전체\s*5종|영업\s*5종|지원\s*10종|지원사업\s*·\s*저금리\s*10종/ },
];
const staleCheckText = [html, readme, mapSvg].join('\n');
for (const sp of stalePatterns) {
  assert(!sp.re.test(staleCheckText), `Stale/debunked claim detected (${sp.name}) in HTML/README/SVG`);
}
assert(!/\b38301\b|재활용\s*10인\s*미만|청년고용연계\s*7,?000만|청년고용\s*7천만/.test(rawJson), 'Stale/debunked claim detected in playbook-data.json');

// 5. Schema counts & HTML data-* binding validity
assert.equal(data.marketingChannels.length, 5, 'Expected 5 marketingChannels');
assert(data.bannedClaims.length >= 5, 'Expected at least 5 bannedClaims');
assert.equal(data.salesPlaybooks.length, 6, 'Expected 6 salesPlaybooks');
assert.equal(data.fundingPrograms.length, 12, 'Expected 12 fundingPrograms');
assert.equal(data.goldenCalendar.length, 4, 'Expected 4 goldenCalendar phases');
assert.equal(data.checklists.requiredDocs.length, 10, 'Expected 10 requiredDocs');
assert.equal(data.checklists.redlineGates.length, 6, 'Expected 6 redlineGates');
assert.equal(data.round2Consensus.bandwidthPlan.length, 4, 'Expected 4 bandwidthPlan steps');
assert.equal(data.round2Consensus.meeting5Gates.length, 5, 'Expected 5 meeting5Gates');

const validChannels = new Set(data.marketingChannels.map((c) => c.id));
for (const m of html.matchAll(/\bdata-channel="([^"]+)"/g)) {
  assert(validChannels.has(m[1]), `Invalid data-channel in HTML: ${m[1]}`);
}

// 6. Hardened Legal Separation & Compliance Validator (자동차관리법 제57조의2 / 시행규칙 제138·144조)
function validateCompliance(dataset, htmlText) {
  const forbiddenChannelRe = /타사\s*유치|리싸이클\s*컴퍼니[^.\n]{0,25}(?:폐차|조기폐차)/;
  const forbiddenGlobalScriptRe = /200%\s*배상|전손[^\n]{0,25}연결해|폐차[^\n]{0,25}연결해|소개비\s*지급|소개료\s*지급|알선료\s*지급|차명\s*입찰|대리\s*입찰|전손차\s*연결\s*수당/;
  const forbiddenRecycleRe = /폐차|조기폐차|차량\s*말소|차령초과|사고차|전손차|수거\s*차량번호|건별\s*수거\s*약속/;

  for (const ch of dataset.marketingChannels) {
    assert.equal(ch.ownerEntity, 'saechang_corp', `Marketing channel must be owned by saechang_corp: ${ch.id}`);
    const chBlob = [ch.title, ch.summary, ch.conversionHook, ch.guardrail, ...ch.keywords, ...ch.setupSteps].join('\n');
    // Allow explicit prohibition mentions like "타사 유치... 금지" while blocking positive solicitation.
    const chStripped = chBlob.replace(/타사\s*유치[^.\n]*금지/g, '').replace(/리싸이클\s*컴퍼니[^.\n]*금지/g, '');
    assert(!forbiddenChannelRe.test(chStripped), `Channel solicitation leak in ${ch.id}`);
  }

  for (const pb of dataset.salesPlaybooks) {
    assert(typeof pb.stopGate === 'string' && pb.stopGate.trim().length > 0, `Missing stopGate in playbook: ${pb.id}`);
    assert(typeof pb.channelHint === 'string' && pb.channelHint.trim().length > 0, `Missing channelHint in playbook: ${pb.id}`);
    assert(!/※\s*내부/.test(pb.scriptBody), `Internal memo leaked into copyable scriptBody: ${pb.id}`);
    const pbCopyableBlob = [pb.targetTitle, pb.channelHint, ...pb.painPoints, ...pb.firstTouchGuide, pb.scriptBody].join('\n');
    assert(!forbiddenGlobalScriptRe.test(pbCopyableBlob), `Prohibited solicitation/claim in playbook: ${pb.id}`);

    if (pb.entity === 'recycle_company') {
      const allPb = [pbCopyableBlob, pb.stopGate].join('\n');
      assert(!forbiddenRecycleRe.test(allPb), `제57조의2/제46조 violation in recycle_company playbook: ${pb.id}`);
    }
  }

  // Static HTML copy guard (ensure fallback doesn't carry banned active solicitation)
  assert(!/전손[^\n]{0,20}연결해|차명\s*입찰|전손차\s*연결\s*수당/.test(htmlText), 'Prohibited wording leaked in static HTML');
}

validateCompliance(data, html);

// Self-test 6 virtual violation cases to guarantee validateCompliance catches regressions
{
  // (1) Channel third-party solicitation
  const m1 = structuredClone(data);
  m1.marketingChannels[0].summary += ' 타사 유치 대행 가능.';
  assert.throws(() => validateCompliance(m1, html), 'Self-test 1 failed: channel third-party solicitation');

  // (2) Repair-shop referral rebate in Playbook ④
  const m2 = structuredClone(data);
  m2.salesPlaybooks.find((p) => p.id === 'b2b_repair_shop').scriptBody += '\n소개비 지급합니다.';
  assert.throws(() => validateCompliance(m2, html), 'Self-test 2 failed: repair-shop rebate');

  // (3) Proxy bidding in Playbook ⑤
  const m3 = structuredClone(data);
  m3.salesPlaybooks.find((p) => p.id === 'b2g_onbid_insurance').scriptBody += '\n차명 입찰 진행';
  assert.throws(() => validateCompliance(m3, html), 'Self-test 3 failed: proxy bidding');

  // (4) Total-loss referral commission in Playbook ⑥
  const m4 = structuredClone(data);
  m4.salesPlaybooks.find((p) => p.id === 'b2b_industrial_scrap').scriptBody += '\n전손차 연결 수당 제공';
  assert.throws(() => validateCompliance(m4, html), 'Self-test 4 failed: recycle_company total-loss commission');

  // (5) Car-scrapping term leaked into channelHint on recycle_company
  const m5 = structuredClone(data);
  m5.salesPlaybooks.find((p) => p.id === 'b2b_industrial_scrap').channelHint += ' (폐차 문의 포함)';
  assert.throws(() => validateCompliance(m5, html), 'Self-test 5 failed: channelHint leak');

  // (6) Missing stopGate or internal memo leaked in copyable scriptBody
  const m6a = structuredClone(data);
  m6a.salesPlaybooks[0].stopGate = '';
  assert.throws(() => validateCompliance(m6a, html), 'Self-test 6a failed: missing stopGate');
  const m6b = structuredClone(data);
  m6b.salesPlaybooks[0].scriptBody += '\n※ 내부 주의 메모';
  assert.throws(() => validateCompliance(m6b, html), 'Self-test 6b failed: internal memo in scriptBody');
}

// 7. Sources integrity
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

// 8. Strict 8-rule PII / redaction guard across ALL 7 public files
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
  `Verified ${ids.length} unique HTML IDs, ${data.marketingChannels.length} channels, ${data.salesPlaybooks.length} playbooks (6 regression self-tests passed), ${data.fundingPrograms.length} funding programs, ${data.sources.length} sources, 0 stale claims, and 0 redaction leaks across 7 files.`
);
