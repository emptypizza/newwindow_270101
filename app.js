const numberFormat = new Intl.NumberFormat('ko-KR');
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

function formatWon(value) {
  return `${numberFormat.format(Math.round(value))}원`;
}

function formatSignedWon(value) {
  const rounded = Math.round(value);
  return `${rounded > 0 ? '+' : ''}${numberFormat.format(rounded)}원`;
}

function connectTabs(list, onChange) {
  if (!list) return null;
  const tabs = $$('[role="tab"]', list);
  const select = (tab, focus = false) => {
    tabs.forEach((item) => {
      const selected = item === tab;
      item.setAttribute('aria-selected', String(selected));
      item.tabIndex = selected ? 0 : -1;
    });
    onChange(tab);
    if (focus) tab.focus();
  };

  list.addEventListener('click', (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (tab && list.contains(tab) && !tab.disabled) select(tab);
  });

  list.addEventListener('keydown', (event) => {
    const index = tabs.indexOf(event.target);
    if (index < 0) return;
    let next;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % tabs.length;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + tabs.length) % tabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = tabs.length - 1;
    if (next !== undefined) {
      event.preventDefault();
      if (!tabs[next].disabled) select(tabs[next], true);
    }
  });

  return { select };
}

async function copyTextWithFeedback(text, button) {
  let copied = false;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      copied = false;
    }
  }
  if (!copied) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      copied = document.execCommand('copy');
      ta.remove();
    } catch {
      copied = false;
    }
  }
  if (copied) {
    button.textContent = '복사 완료';
    button.classList.add('is-copied');
    setTimeout(() => {
      button.textContent = '문구 복사';
      button.classList.remove('is-copied');
    }, 1800);
  } else {
    button.textContent = '직접 선택해 복사';
  }
}

function initMobileMenu() {
  const toggle = $('.menu-toggle');
  const menu = $('#mobile-menu');
  if (!toggle || !menu) return;

  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    menu.hidden = !open;
  };

  toggle.addEventListener('click', () => {
    const isOpen = toggle.getAttribute('aria-expanded') === 'true';
    setOpen(!isOpen);
  });

  menu.addEventListener('click', (event) => {
    if (event.target.closest('a')) setOpen(false);
  });
}

function initMarketingChannels(data) {
  const tabs = $('#channel-tabs');
  const panel = $('#channel-panel');
  const channelMap = new Map(data.marketingChannels.map((c) => [c.id, c]));

  const ownerBadgeEl = $('#ch-owner-badge');
  const priorityEl = $('#ch-priority-status');
  const costEl = $('#ch-cost-guide');
  const titleEl = $('#ch-title');
  const goalEl = $('#ch-goal');
  const summaryEl = $('#ch-summary');
  const keywordsEl = $('#ch-keywords');
  const stepsEl = $('#ch-steps');
  const hookEl = $('#ch-hook');
  const guardEl = $('#ch-guardrail');

  const renderChannel = (id, tabId) => {
    const ch = channelMap.get(id);
    if (!ch || !panel) return;
    if (tabId) panel.setAttribute('aria-labelledby', tabId);

    ownerBadgeEl.textContent = ch.ownerBadge;
    if (priorityEl && ch.priorityStatus) {
      priorityEl.textContent = ch.priorityStatus;
      priorityEl.classList.toggle('is-hold', ch.priorityStatus.startsWith('Hold'));
      priorityEl.classList.toggle('is-cut', ch.priorityStatus.startsWith('Cut'));
    }
    costEl.textContent = ch.costGuide;
    titleEl.textContent = ch.title;
    goalEl.textContent = ch.goal;
    summaryEl.textContent = ch.summary;
    hookEl.textContent = ch.conversionHook;
    guardEl.textContent = ch.guardrail;

    keywordsEl.replaceChildren(...ch.keywords.map((kw) => {
      const span = document.createElement('span');
      span.className = 'kw-chip';
      span.textContent = kw;
      return span;
    }));

    stepsEl.replaceChildren(...ch.setupSteps.map((step) => {
      const li = document.createElement('li');
      li.textContent = step;
      return li;
    }));
  };

  connectTabs(tabs, (tab) => renderChannel(tab.dataset.channel, tab.id));
  const initialTab = tabs ? $('[aria-selected="true"]', tabs) || $('[role="tab"]', tabs) : null;
  if (initialTab) renderChannel(initialTab.dataset.channel, initialTab.id);

  const bannedList = $('#banned-claims-list');
  if (bannedList && Array.isArray(data.bannedClaims)) {
    bannedList.replaceChildren(...data.bannedClaims.map((item) => {
      const row = document.createElement('div');
      row.className = 'banned-row';

      const bad = document.createElement('span');
      bad.className = 'banned-bad';
      bad.textContent = item.bad;

      const arrow = document.createElement('span');
      arrow.className = 'banned-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '→';

      const safe = document.createElement('span');
      safe.className = 'banned-safe';
      safe.textContent = item.safe;

      const reason = document.createElement('span');
      reason.className = 'banned-reason';
      reason.textContent = `근거: ${item.reason}`;

      row.append(bad, arrow, safe, reason);
      return row;
    }));
  }
}

function initCacCalculator() {
  const adEl = $('#cac-ad-spend');
  const hoursEl = $('#cac-hours');
  const wageEl = $('#cac-wage');
  const inqEl = $('#cac-inquiries');
  const convEl = $('#cac-conv');
  const feeEl = $('#cac-broker-fee');
  const offsetEl = $('#cac-direct-offset');
  if (!adEl || !hoursEl || !wageEl || !inqEl || !convEl || !feeEl || !offsetEl) return;

  const mainEl = $('#cac-result-main');
  const netGainEl = $('#cac-net-gain');
  const summaryLineEl = $('#cac-summary-line');
  const totalCostEl = $('#cac-total-cost');
  const adVatEl = $('#cac-ad-vat');
  const cashCacEl = $('#cac-cash-cac');
  const fullCacEl = $('#cac-full-cac');
  const bepEl = $('#cac-bep');
  const grossSavedEl = $('#cac-gross-saved');
  const warningEl = $('#cac-warning');
  const hintEl = $('#cac-hint');
  const defaultHint = hintEl.textContent;

  const presets = {
    organic_zero: {
      ad: 0, hours: 14, wage: 25000, inq: 25, conv: 24, fee: 150000, offset: 70000,
      hint: '오가닉 기본: 광고 실비 0원 · 4대보험/퇴직충당(×1.19) 반영 · 대당 브로커비 15만 가정(실측 원장 확인 후 교체 필수).',
    },
    daangn_pilot: {
      ad: 600000, hours: 16, wage: 25000, inq: 40, conv: 30, fee: 150000, offset: 70435,
      hint: '당근 60만 파일럿 (2라운드 검산): 광고 60만(VAT 6만 별도)+인력 47.6만=107.6만 원. 대당 수수료 15만·추가/반차 원가 70,435원 적용 시 12대도 적자(BEP 14대).',
    },
    redteam_downside: {
      ad: 1200000, hours: 36.8, wage: 25000, inq: 30, conv: 20, fee: 150000, offset: 70435,
      hint: '레드팀 하방: 광고 120만(VAT 12만 별도)+인력 109.48만=229.48만 원. 신규 6대 입고 시 대당 순절감으로는 회수 불가 구간입니다.',
    },
  };

  const presetBtns = $$('[data-cac-preset]');
  const clearPresets = () => {
    presetBtns.forEach((b) => {
      b.classList.remove('is-active');
      b.setAttribute('aria-pressed', 'false');
    });
    hintEl.textContent = defaultHint;
  };

  const compute = () => {
    const adSpend = Math.max(0, Number(adEl.value) || 0);
    const hours = Math.max(0, Number(hoursEl.value) || 0);
    const wage = Math.max(0, Number(wageEl.value) || 0);
    const inquiries = Math.max(0, Number(inqEl.value) || 0);
    const convPct = Math.min(100, Math.max(0, Number(convEl.value) || 0));
    const brokerFee = Math.max(0, Number(feeEl.value) || 0);
    const directOffset = Math.max(0, Number(offsetEl.value) || 0);

    const expectedCars = inquiries * (convPct / 100);
    const cars = Math.floor(expectedCars);
    const laborCost = Math.round(hours * wage * 1.19);
    const fixedCost = adSpend + laborCost;
    const adVatCash = Math.round(adSpend * 0.10);

    const netUnitSaving = brokerFee - directOffset;
    const cashCac = cars > 0 ? Math.round(adSpend / cars) : 0;
    const fullCac = cars > 0 ? Math.round(fixedCost / cars) : 0;
    const totalNetSaved = cars * netUnitSaving;
    const netGain = totalNetSaved - fixedCost;
    const bepCars = netUnitSaving > 0 ? Math.ceil(fixedCost / netUnitSaving) : null;

    netGainEl.textContent = formatSignedWon(netGain);
    summaryLineEl.textContent = `정산 기준 ${cars}대 (예상 ${expectedCars.toFixed(1)}대) · 대당 순절감 ${formatWon(netUnitSaving)} · BEP ${bepCars === null ? '산출불가' : `${bepCars}대`}`;
    totalCostEl.textContent = formatWon(fixedCost);
    adVatEl.textContent = formatWon(adVatCash);
    cashCacEl.textContent = cars > 0 ? `${formatWon(cashCac)}/대` : '-';
    fullCacEl.textContent = cars > 0 ? `${formatWon(fullCac)}/대` : '-';
    bepEl.textContent = bepCars === null ? '불가' : `${bepCars}대`;
    grossSavedEl.textContent = formatWon(totalNetSaved);

    const isLoss = netUnitSaving <= 0 || (fixedCost > 0 && netGain < 0) || (cars === 0 && fixedCost > 0);
    mainEl.classList.toggle('is-loss', isLoss);
    if (netUnitSaving <= 0) {
      warningEl.hidden = false;
      warningEl.textContent = `경고: 대당 회피 수수료(${formatWon(brokerFee)})가 직영 추가·반차 기대원가(${formatWon(directOffset)}) 이하라 입고를 늘릴수록 손실입니다. 수수료 원장부터 재확인하세요.`;
    } else if (cars === 0 && fixedCost > 0) {
      warningEl.hidden = false;
      warningEl.textContent = `예상 정산 대수가 0대입니다(예상 ${expectedCars.toFixed(1)}대). 유료 광고 집행을 중단하고 전환율·문의 경로를 점검하세요.`;
    } else if (netGain < 0) {
      warningEl.hidden = false;
      warningEl.textContent = `적자 경고: 월 ${formatWon(Math.abs(netGain))} 손실 구간입니다(보정 Full CAC ${formatWon(fullCac)}/대 > 대당 순절감 ${formatWon(netUnitSaving)}). 손익분기(${bepCars}대) 미달 시 유료 광고를 보류하세요.`;
    } else {
      warningEl.hidden = true;
      warningEl.textContent = '';
    }
  };

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = presets[btn.dataset.cacPreset];
      if (!p) return;
      presetBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      adEl.value = String(p.ad);
      hoursEl.value = String(p.hours);
      wageEl.value = String(p.wage);
      inqEl.value = String(p.inq);
      convEl.value = String(p.conv);
      feeEl.value = String(p.fee);
      offsetEl.value = String(p.offset);
      hintEl.textContent = p.hint;
      compute();
    });
  });

  [adEl, hoursEl, wageEl, inqEl, convEl, feeEl, offsetEl].forEach((el) => {
    el.addEventListener('input', () => {
      clearPresets();
      compute();
    });
  });

  compute();
}

function initSalesPlaybooks(data) {
  const tabs = $('#sales-filter-tabs');
  const grid = $('#sales-playbook-grid');
  if (!grid || !Array.isArray(data.salesPlaybooks)) return;

  const renderPlaybooks = (filterKey, tabId) => {
    if (tabId) grid.setAttribute('aria-labelledby', tabId);
    const items = filterKey === 'all'
      ? data.salesPlaybooks
      : data.salesPlaybooks.filter((p) => p.entity === filterKey);

    grid.replaceChildren(...items.map((pb) => {
      const card = document.createElement('article');
      card.className = `playbook-card${pb.entity === 'recycle_company' ? ' is-recycle' : ''}`;

      const top = document.createElement('div');
      top.className = 'playbook-top';
      const entityBadge = document.createElement('span');
      entityBadge.className = `entity-badge ${pb.entity === 'recycle_company' ? 'badge-recycle' : 'badge-saechang'}`;
      entityBadge.textContent = pb.entityLabel;
      const legalTag = document.createElement('span');
      legalTag.className = 'legal-tag';
      legalTag.textContent = pb.legalTag;
      top.append(entityBadge, legalTag);

      const title = document.createElement('h3');
      title.textContent = pb.targetTitle;
      const channelHint = document.createElement('p');
      channelHint.className = 'channel-hint';
      channelHint.textContent = `채널: ${pb.channelHint}`;

      const metaGrid = document.createElement('div');
      metaGrid.className = 'playbook-meta-grid';

      const painBox = document.createElement('div');
      painBox.className = 'mini-box';
      const painTitle = document.createElement('strong');
      painTitle.textContent = '고객 핵심 페인포인트';
      const painUl = document.createElement('ul');
      painUl.append(...pb.painPoints.map((txt) => {
        const li = document.createElement('li');
        li.textContent = txt;
        return li;
      }));
      painBox.append(painTitle, painUl);

      const touchBox = document.createElement('div');
      touchBox.className = 'mini-box';
      const touchTitle = document.createElement('strong');
      touchTitle.textContent = '첫 접점 · 진행 가이드';
      const touchUl = document.createElement('ul');
      touchUl.append(...pb.firstTouchGuide.map((txt) => {
        const li = document.createElement('li');
        li.textContent = txt;
        return li;
      }));
      touchBox.append(touchTitle, touchUl);
      metaGrid.append(painBox, touchBox);

      const gate = document.createElement('p');
      gate.className = 'stop-gate';
      const gateStrong = document.createElement('strong');
      gateStrong.textContent = '중단 · 법령 게이트: ';
      gate.append(gateStrong, document.createTextNode(pb.stopGate));

      const scriptWrap = document.createElement('div');
      scriptWrap.className = 'script-wrap';
      const pre = document.createElement('pre');
      pre.className = 'script-pre';
      pre.textContent = pb.scriptBody;
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'copy-btn';
      copyBtn.textContent = '문구 복사';
      copyBtn.addEventListener('click', () => copyTextWithFeedback(pb.scriptBody, copyBtn));
      scriptWrap.append(pre, copyBtn);

      card.append(top, title, channelHint, metaGrid, gate, scriptWrap);
      return card;
    }));
  };

  connectTabs(tabs, (tab) => renderPlaybooks(tab.dataset.salesFilter, tab.id));
  renderPlaybooks('all', 'sales-tab-all');
}

function initFundingSection(data) {
  const tabs = $('#funding-filter-tabs');
  const list = $('#funding-list');
  if (!list || !Array.isArray(data.fundingPrograms)) return;
  const sourceMap = new Map(data.sources.map((s) => [s.id, s]));

  const renderPrograms = (category, tabId) => {
    if (tabId) list.setAttribute('aria-labelledby', tabId);
    const items = category === 'all'
      ? data.fundingPrograms
      : data.fundingPrograms.filter((p) => p.category === category);

    list.replaceChildren(...items.map((p, idx) => {
      const card = document.createElement('article');
      card.className = 'funding-card';

      const detailId = `funding-detail-${p.id}`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'funding-toggle';
      btn.setAttribute('aria-expanded', idx === 0 ? 'true' : 'false');
      btn.setAttribute('aria-controls', detailId);

      const left = document.createElement('div');
      const badges = document.createElement('div');
      badges.className = 'funding-badges';
      const catBadge = document.createElement('span');
      catBadge.className = `cat-badge is-${p.category}`;
      catBadge.textContent = p.categoryLabel;
      const prioBadge = document.createElement('span');
      prioBadge.className = 'priority-badge';
      prioBadge.textContent = p.priorityBadge;
      badges.append(catBadge, prioBadge);

      const h3 = document.createElement('h3');
      h3.textContent = `${p.order}. ${p.name}`;
      const entity = document.createElement('p');
      entity.className = 'funding-entity';
      entity.textContent = `신청 주체: ${p.applicantEntity}`;
      left.append(badges, h3, entity);

      const metrics = document.createElement('div');
      metrics.className = 'funding-metrics';
      const rate = document.createElement('strong');
      rate.className = 'rate-highlight';
      rate.textContent = p.rateOrBenefit;
      const limit = document.createElement('span');
      limit.textContent = p.limitText;
      const deadline = document.createElement('small');
      deadline.textContent = p.deadlineText;
      metrics.append(rate, limit, deadline);

      const arrow = document.createElement('span');
      arrow.className = 'toggle-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '▾';

      btn.append(left, metrics, arrow);

      const detail = document.createElement('div');
      detail.id = detailId;
      detail.className = 'funding-detail';
      detail.hidden = idx !== 0;

      const dGrid = document.createElement('div');
      dGrid.className = 'funding-detail-grid';
      const sumP = document.createElement('p');
      const sumLabel = document.createElement('strong');
      sumLabel.textContent = '핵심 요약: ';
      sumP.append(sumLabel, document.createTextNode(p.summary));

      const termP = document.createElement('p');
      const termLabel = document.createElement('strong');
      termLabel.textContent = '기간 · 상환 조건: ';
      termP.append(termLabel, document.createTextNode(p.termText));
      dGrid.append(sumP, termP);

      const gate = document.createElement('p');
      gate.className = 'funding-gate';
      const gateStrong = document.createElement('strong');
      gateStrong.textContent = '사전 확인 게이트 (단정 금지): ';
      gate.append(gateStrong, document.createTextNode(p.eligibilityGate));

      detail.append(dGrid, gate);

      const src = sourceMap.get(p.sourceId);
      if (src) {
        const a = document.createElement('a');
        a.href = src.url;
        if (src.url.startsWith('http')) {
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
        }
        a.textContent = `공식 근거: ${src.title} ↗`;
        detail.appendChild(a);
      }

      btn.addEventListener('click', () => {
        const expanded = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', String(!expanded));
        detail.hidden = expanded;
      });

      card.append(btn, detail);
      return card;
    }));
  };

  connectTabs(tabs, (tab) => renderPrograms(tab.dataset.fundFilter, tab.id));
  renderPrograms('all', 'fund-tab-all');
}

function simulateAmortization({ P, nomRate, subRate, subYears, feeRate, gRatio, G, R, repayType }) {
  const graceMonths = Math.max(0, Math.round(G * 12));
  const repayMonths = Math.max(1, Math.round(R * 12));
  const totalMonths = repayType === 'bullet' ? graceMonths + repayMonths : graceMonths + repayMonths;
  const subMonths = subRate > 0
    ? (subYears > 0 ? Math.min(totalMonths, Math.round(subYears * 12)) : totalMonths)
    : 0;

  let bal = P;
  let totalInt = 0;
  let totalFee = 0;
  let year1PrepaidFee = 0;
  let graceMonthlyInt = 0;
  let firstRepayMonthly = 0;
  let peakAnnual = 0;
  let curYearOutflow = 0;

  for (let m = 0; m < totalMonths; m++) {
    let mFee = 0;
    if (m % 12 === 0 && feeRate > 0 && gRatio > 0) {
      mFee = bal * gRatio * (feeRate / 100);
      totalFee += mFee;
      if (m === 0) year1PrepaidFee = mFee;
    }

    const curRate = Math.max(0, nomRate - (m < subMonths ? subRate : 0));
    const mInt = bal * (curRate / 100) / 12;
    totalInt += mInt;
    if (m === 0 && graceMonths > 0) graceMonthlyInt = mInt;

    let mPrin = 0;
    if (repayType === 'bullet') {
      if (m === totalMonths - 1) mPrin = bal;
    } else if (m >= graceMonths) {
      if (m === totalMonths - 1) {
        mPrin = bal;
      } else if (repayType === 'equal_payment') {
        const rCur = curRate / 100 / 12;
        const rem = totalMonths - m;
        const pmt = rCur > 0
          ? bal * (rCur * Math.pow(1 + rCur, rem)) / (Math.pow(1 + rCur, rem) - 1)
          : bal / rem;
        mPrin = Math.min(bal, Math.max(0, pmt - mInt));
      } else {
        mPrin = Math.min(bal, P / repayMonths);
      }
    }

    if (repayType !== 'bullet' && m === graceMonths) firstRepayMonthly = mPrin + mInt;
    if (repayType === 'bullet' && m === 0) graceMonthlyInt = mInt;
    if (repayType === 'bullet' && m === totalMonths - 1) firstRepayMonthly = mPrin + mInt;

    curYearOutflow += mPrin + mInt + mFee;
    if (m % 12 === 11 || m === totalMonths - 1) {
      if (curYearOutflow > peakAnnual) peakAnnual = curYearOutflow;
      curYearOutflow = 0;
    }

    bal = Math.max(0, bal - mPrin);
  }

  return {
    totalYears: totalMonths / 12,
    totalInt: Math.round(totalInt),
    totalFee: Math.round(totalFee),
    totalCost: Math.round(totalInt + totalFee),
    year1PrepaidFee: Math.round(year1PrepaidFee),
    graceMonthlyInt: Math.round(graceMonthlyInt),
    firstRepayMonthly: Math.round(firstRepayMonthly),
    peakAnnual: Math.round(peakAnnual),
  };
}

function initLoanCalculator() {
  const principalEl = $('#loan-principal');
  const nominalEl = $('#loan-nominal-rate');
  const subsidyEl = $('#loan-subsidy-rate');
  const feeEl = $('#loan-guarantee-fee');
  const ratioEl = $('#loan-guarantee-ratio');
  const graceEl = $('#loan-grace-years');
  const repayEl = $('#loan-repay-years');
  const subYearsEl = $('#loan-subsidy-years');
  const repayTypeEl = $('#loan-repay-type');
  const marketEl = $('#loan-market-rate');
  if (!principalEl || !nominalEl || !subsidyEl || !feeEl || !ratioEl || !graceEl || !repayEl || !subYearsEl || !repayTypeEl || !marketEl) return;

  const mainEl = $('#loan-result-main');
  const totalSavedEl = $('#loan-total-saved');
  const summaryEl = $('#loan-rate-summary');
  const effRateEl = $('#loan-effective-rate');
  const totalPolicyEl = $('#loan-total-policy');
  const totalMarketEl = $('#loan-total-market');
  const year1FeeEl = $('#loan-year1-fee');
  const monthPairEl = $('#loan-monthly-pair');
  const peakAnnualEl = $('#loan-peak-annual');
  const warningEl = $('#loan-warning');
  const hintEl = $('#loan-hint');
  const defaultHint = hintEl.textContent;

  const presets = {
    kosmes_200m: {
      principal: 20000, nominal: 2.5, subsidy: 0.0, fee: 0.0, ratio: 0, grace: 3, repay: 3, subYears: 0, repayType: 'equal_principal', market: 5.8,
      hint: '중진공 2억(직접대출·연 2.5% 고정·3년 거치+3년 원금균등): 기존 잔액 무시 계산 대비 실제 누적 절감액은 29,975,000원(연평균 4,995,833원)입니다.',
    },
    paju_50m: {
      principal: 5000, nominal: 5.2, subsidy: 2.5, fee: 0.8, ratio: 100, grace: 1, repay: 4, subYears: 4, repayType: 'equal_principal', market: 6.2,
      hint: '파주 청년 5천만(1+4년·첫 4년만 2.5%p 이차보전, 5년차 보전 종료 추가이자 약 +17만 원): 보증료 40만 원은 연초 잔액 기준 별도 선납으로 분리했습니다.',
    },
    kibo_100m: {
      principal: 10000, nominal: 4.3, subsidy: 0.0, fee: 0.5, ratio: 95, grace: 1, repay: 2, subYears: 0, repayType: 'equal_principal', market: 6.0,
      hint: '기보 1억(95% 보증·6년차 0.5% 가정): 0.3% 고정보증료는 창업 5년 이내 기준입니다. 1년 연장형은 미연장 시 1억 상환 위험을 별도 점검하세요.',
    },
  };

  const presetBtns = $$('[data-loan-preset]');
  const clearPresets = () => {
    presetBtns.forEach((b) => {
      b.classList.remove('is-active');
      b.setAttribute('aria-pressed', 'false');
    });
    hintEl.textContent = defaultHint;
  };

  const compute = () => {
    const P = Math.max(0, Number(principalEl.value) || 0) * 10000;
    const nomRate = Math.max(0, Number(nominalEl.value) || 0);
    const subRate = Math.max(0, Number(subsidyEl.value) || 0);
    const feeRate = Math.max(0, Number(feeEl.value) || 0);
    const gRatio = Math.min(100, Math.max(0, Number(ratioEl.value) || 0)) / 100;
    const G = Math.max(0, Number(graceEl.value) || 0);
    const R = Math.max(1, Number(repayEl.value) || 1);
    const subYears = Math.max(0, Number(subYearsEl.value) || 0);
    const repayType = repayTypeEl.value;
    const marketRate = Math.max(0, Number(marketEl.value) || 0);

    const policy = simulateAmortization({ P, nomRate, subRate, subYears, feeRate, gRatio, G, R, repayType });
    const market = simulateAmortization({ P, nomRate: marketRate, subRate: 0, subYears: 0, feeRate: 0, gRatio: 0, G, R, repayType });

    const totalSaved = market.totalCost - policy.totalCost;
    const avgAnnualSaved = policy.totalYears > 0 ? totalSaved / policy.totalYears : 0;
    const initNetRate = Math.max(0, nomRate - subRate);

    totalSavedEl.textContent = formatSignedWon(totalSaved);
    summaryEl.textContent = `연평균 절감 ${formatWon(avgAnnualSaved)}/년 · 총 ${policy.totalYears}년 (${G}년 거치 + ${R}년 상환)`;
    effRateEl.textContent = `${initNetRate.toFixed(2)}%${feeRate > 0 && gRatio > 0 ? ` (+보증 ${(feeRate * gRatio).toFixed(2)}%)` : ''}`;
    totalPolicyEl.textContent = formatWon(policy.totalCost);
    totalMarketEl.textContent = formatWon(market.totalCost);
    year1FeeEl.textContent = `${formatWon(policy.year1PrepaidFee)} (별도 납부)`;
    const graceStr = G > 0 || repayType === 'bullet' ? `${formatWon(policy.graceMonthlyInt)}` : '없음';
    monthPairEl.textContent = `${graceStr} / ${formatWon(policy.firstRepayMonthly)}`;
    peakAnnualEl.textContent = `${formatWon(policy.peakAnnual)}/년`;

    const isLoss = totalSaved < 0;
    mainEl.classList.toggle('is-loss', isLoss);
    if (isLoss) {
      warningEl.hidden = false;
      warningEl.textContent = `주의: 보증료 포함 총비용이 시중 비교금리보다 ${formatWon(Math.abs(totalSaved))} 더 높습니다. 비교 실질금리·보증료율을 다시 확인하세요.`;
    } else if (policy.peakAnnual >= 45000000) {
      warningEl.hidden = false;
      warningEl.textContent = `DSCR 경고: 상환 피크가 연 ${formatWon(policy.peakAnnual)}입니다. 리싸이클 컴퍼니 실제 연간 상환가능현금이 피크의 1.2배(${formatWon(policy.peakAnnual * 1.2)}) 미만이면 차입 규모를 축소하세요.`;
    } else {
      warningEl.hidden = true;
      warningEl.textContent = '';
    }
  };

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = presets[btn.dataset.loanPreset];
      if (!p) return;
      presetBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      principalEl.value = String(p.principal);
      nominalEl.value = String(p.nominal);
      subsidyEl.value = String(p.subsidy);
      feeEl.value = String(p.fee);
      ratioEl.value = String(p.ratio);
      graceEl.value = String(p.grace);
      repayEl.value = String(p.repay);
      subYearsEl.value = String(p.subYears);
      repayTypeEl.value = p.repayType;
      marketEl.value = String(p.market);
      hintEl.textContent = p.hint;
      compute();
    });
  });

  [principalEl, nominalEl, subsidyEl, feeEl, ratioEl, graceEl, repayEl, subYearsEl, repayTypeEl, marketEl].forEach((el) => {
    el.addEventListener('input', () => {
      clearPresets();
      compute();
    });
    el.addEventListener('change', () => {
      clearPresets();
      compute();
    });
  });

  compute();
}

function initRoadmapAndChecklist(data) {
  if (data.round2Consensus) {
    const r2 = data.round2Consensus;
    const budgetNoteEl = $('#consensus-budget-note');
    if (budgetNoteEl && r2.budgetNote) budgetNoteEl.textContent = r2.budgetNote;

    const bwGrid = $('#bandwidth-grid');
    if (bwGrid && Array.isArray(r2.bandwidthPlan)) {
      bwGrid.replaceChildren(...r2.bandwidthPlan.map((item) => {
        const card = document.createElement('div');
        card.className = 'bw-card';
        const step = document.createElement('span');
        step.className = 'bw-step';
        step.textContent = item.step;
        const title = document.createElement('strong');
        title.textContent = item.title;
        const p = document.createElement('p');
        p.textContent = item.detail;
        const owner = document.createElement('span');
        owner.className = 'bw-owner';
        owner.textContent = `담당: ${item.owner}`;
        card.append(step, title, p, owner);
        return card;
      }));
    }

    const holdEl = $('#consensus-hold');
    if (holdEl && r2.holdItems) holdEl.textContent = r2.holdItems;
    const cutEl = $('#consensus-cut');
    if (cutEl && r2.cutItems) cutEl.textContent = r2.cutItems;

    const gatesBody = $('#meeting-gates-body');
    if (gatesBody && Array.isArray(r2.meeting5Gates)) {
      gatesBody.replaceChildren(...r2.meeting5Gates.map((g) => {
        const tr = document.createElement('tr');
        const tdCode = document.createElement('td');
        const st = document.createElement('strong');
        st.textContent = `${g.code} · ${g.topic}`;
        tdCode.appendChild(st);
        const tdQ = document.createElement('td');
        tdQ.textContent = g.question;
        const tdPass = document.createElement('td');
        tdPass.textContent = g.passAction;
        const tdFail = document.createElement('td');
        tdFail.className = 'is-fail';
        tdFail.textContent = g.failAction;
        tr.append(tdCode, tdQ, tdPass, tdFail);
        return tr;
      }));
    }
  }

  const calGrid = $('#golden-calendar-grid');
  if (calGrid && Array.isArray(data.goldenCalendar)) {
    calGrid.replaceChildren(...data.goldenCalendar.map((step) => {
      const card = document.createElement('div');
      card.className = 'calendar-card';

      const phase = document.createElement('span');
      phase.className = 'cal-phase';
      phase.textContent = step.phase;
      const badge = document.createElement('span');
      badge.className = 'cal-badge';
      badge.textContent = step.badge;
      const h3 = document.createElement('h3');
      h3.textContent = step.title;
      const ul = document.createElement('ul');
      ul.append(...step.items.map((txt) => {
        const li = document.createElement('li');
        li.textContent = txt;
        return li;
      }));

      card.append(phase, badge, h3, ul);
      return card;
    }));
  }

  const docsEl = $('#required-docs-list');
  const gatesEl = $('#redline-gates-list');
  const progressEl = $('#checklist-progress');
  const barEl = $('#checklist-bar');
  const resetBtn = $('#checklist-reset');
  const printBtn = $('#checklist-print');
  if (!docsEl || !gatesEl || !data.checklists) return;

  const buildList = (target, items) => {
    target.replaceChildren(...items.map((item) => {
      const li = document.createElement('li');
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.id = `check-${item.id}`;
      const span = document.createElement('span');
      span.textContent = item.label;
      label.append(input, span);
      li.appendChild(label);
      return li;
    }));
  };

  buildList(docsEl, data.checklists.requiredDocs);
  buildList(gatesEl, data.checklists.redlineGates);

  const totalCount = data.checklists.requiredDocs.length + data.checklists.redlineGates.length;
  const updateProgress = () => {
    const checked = $$('#readiness-checklist input[type="checkbox"]:checked').length;
    progressEl.textContent = `${checked} / ${totalCount} 완료`;
    barEl.style.width = `${totalCount > 0 ? (checked / totalCount) * 100 : 0}%`;
  };

  $('#readiness-checklist').addEventListener('change', updateProgress);
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      $$('#readiness-checklist input[type="checkbox"]').forEach((cb) => { cb.checked = false; });
      updateProgress();
    });
  }
  if (printBtn) {
    printBtn.addEventListener('click', () => window.print());
  }
  updateProgress();
}

function hydrateSourcesList(data) {
  const list = $('#sources-list');
  if (!list || !Array.isArray(data.sources)) return;
  list.replaceChildren(...data.sources.map((s) => {
    const a = document.createElement('a');
    a.id = `source-${s.id}`;
    a.href = s.url;
    if (s.url.startsWith('http')) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    const num = document.createElement('span');
    num.className = 'source-number';
    num.textContent = s.number;

    const info = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = s.title;
    const meta = document.createElement('span');
    meta.textContent = s.meta;
    info.append(title, meta);

    const kind = document.createElement('span');
    kind.className = 'source-kind';
    kind.textContent = s.kind;

    const arrow = document.createElement('span');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '↗';

    a.append(num, info, kind, arrow);
    return a;
  }));
}

async function boot() {
  initMobileMenu();
  initCacCalculator();
  initLoanCalculator();

  try {
    const res = await fetch('content/playbook-data.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    initMarketingChannels(data);
    initSalesPlaybooks(data);
    initFundingSection(data);
    initRoadmapAndChecklist(data);
    hydrateSourcesList(data);
  } catch (err) {
    console.error('Failed to load playbook-data.json; keeping static fallback.', err);
  }
}

boot();
