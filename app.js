const numberFormat = new Intl.NumberFormat('ko-KR');
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

function formatWon(value) {
  return `${numberFormat.format(Math.round(value))}원`;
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

  // Hydrate Banned Claims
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
  if (!adEl || !hoursEl || !wageEl || !inqEl || !convEl || !feeEl) return;

  const mainEl = $('#cac-result-main');
  const netGainEl = $('#cac-net-gain');
  const summaryLineEl = $('#cac-summary-line');
  const carsEl = $('#cac-cars');
  const totalCostEl = $('#cac-total-cost');
  const cashCacEl = $('#cac-cash-cac');
  const fullCacEl = $('#cac-full-cac');
  const bepEl = $('#cac-bep');
  const grossSavedEl = $('#cac-gross-saved');
  const warningEl = $('#cac-warning');
  const hintEl = $('#cac-hint');
  const defaultHint = hintEl.textContent;

  const presets = {
    organic_zero: {
      ad: 0, hours: 12, wage: 25000, inq: 25, conv: 32, fee: 300000,
      hint: '오가닉 기본: 광고 실비 0원으로 네이버 플레이스·카톡·GBP를 직접 운영해 초기 CAC를 낮춥니다.',
    },
    daangn_pilot: {
      ad: 600000, hours: 16, wage: 25000, inq: 40, conv: 30, fee: 300000,
      hint: '당근 로컬 파일럿: 광고비 60만 원 테스트(인력 40만 포함 총 100만). BEP 4대 이상이면 유지·확대 후보.',
    },
    redteam_downside: {
      ad: 1200000, hours: 36.8, wage: 25000, inq: 30, conv: 20, fee: 300000,
      hint: '레드팀 하방 검산: 실비 120만 + 인력 환산 92만 = 212만 원 투입 시 신규 6대만 입고되면 CAC 35.33만/대로 적자 전환됩니다.',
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

    const cars = Math.round(inquiries * (convPct / 100) * 10) / 10;
    const laborCost = Math.round(hours * wage);
    const totalCost = adSpend + laborCost;
    const cashCac = cars > 0 ? Math.round(adSpend / cars) : 0;
    const fullCac = cars > 0 ? Math.round(totalCost / cars) : 0;
    const grossSaved = Math.round(cars * brokerFee);
    const netGain = grossSaved - totalCost;
    const bepCars = brokerFee > 0 ? Math.ceil(totalCost / brokerFee) : 0;

    netGainEl.textContent = `${netGain >= 0 ? '+' : ''}${formatWon(netGain)}`;
    summaryLineEl.textContent = `예상 직유입 ${cars}대 · Full CAC ${formatWon(fullCac)}/대 (실비 ${formatWon(cashCac)}/대)`;
    carsEl.textContent = `${cars}대`;
    totalCostEl.textContent = formatWon(totalCost);
    cashCacEl.textContent = cars > 0 ? `${formatWon(cashCac)}/대` : '-';
    fullCacEl.textContent = cars > 0 ? `${formatWon(fullCac)}/대` : '-';
    bepEl.textContent = brokerFee > 0 ? `${bepCars}대` : '-';
    grossSavedEl.textContent = formatWon(grossSaved);

    const isLoss = cars === 0 || (brokerFee > 0 && fullCac > brokerFee) || netGain < 0;
    mainEl.classList.toggle('is-loss', isLoss);
    if (cars === 0) {
      warningEl.hidden = false;
      warningEl.textContent = '예상 직유입 대수가 0대입니다. 문의 수·전환율을 확인하거나 유료 광고를 일시 중단하세요.';
    } else if (netGain < 0) {
      warningEl.hidden = false;
      warningEl.textContent = `경고: Full CAC(${formatWon(fullCac)}/대)가 대당 브로커 절감액(${formatWon(brokerFee)})을 초과해 월 ${formatWon(Math.abs(netGain))} 손실 구간입니다. 유료 광고비를 줄이거나 전환율을 끌어올리세요(손익분기 ${bepCars}대).`;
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
      hintEl.textContent = p.hint;
      compute();
    });
  });

  [adEl, hoursEl, wageEl, inqEl, convEl, feeEl].forEach((el) => {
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

function initLoanCalculator() {
  const principalEl = $('#loan-principal');
  const nominalEl = $('#loan-nominal-rate');
  const subsidyEl = $('#loan-subsidy-rate');
  const feeEl = $('#loan-guarantee-fee');
  const marketEl = $('#loan-market-rate');
  const graceEl = $('#loan-grace-years');
  const repayEl = $('#loan-repay-years');
  if (!principalEl || !nominalEl || !subsidyEl || !feeEl || !marketEl || !graceEl || !repayEl) return;

  const savedEl = $('#loan-annual-saved');
  const summaryEl = $('#loan-rate-summary');
  const effRateEl = $('#loan-effective-rate');
  const annPolicyEl = $('#loan-annual-policy');
  const annMarketEl = $('#loan-annual-market');
  const monthGraceEl = $('#loan-monthly-grace');
  const monthRepayEl = $('#loan-monthly-repay');
  const monthSavedEl = $('#loan-monthly-saved');
  const hintEl = $('#loan-hint');
  const defaultHint = hintEl.textContent;

  const presets = {
    kosmes_200m: {
      principal: 20000, nominal: 2.5, subsidy: 0.0, fee: 0.0, market: 5.8, grace: 3, repay: 3,
      hint: '중진공 청년전용창업자금 가정: 일반 운전자금 2억 · 연 2.5% 고정 · 6년(거치 3년 포함). 직접대출 기준 보증료 0% 가정.',
    },
    paju_50m: {
      principal: 5000, nominal: 5.2, subsidy: 2.5, fee: 0.8, market: 6.2, grace: 1, repay: 3,
      hint: '파주시 청년 소상공인 특례보증 가정: 협약금리 5.2% − 청년 이차보전 2.5%p + 경기신보 보증료 0.8% = 실질 3.50% 예시.',
    },
    kibo_100m: {
      principal: 10000, nominal: 4.3, subsidy: 0.0, fee: 0.5, market: 6.0, grace: 1, repay: 2,
      hint: '기보 1억 보증 가정(6년차 예시): 0.3% 고정보증료는 창업 5년 이내 구분이므로 6년차는 실제 적용 보증료율(예: 0.5%)을 지점에서 확인하세요.',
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
    const principalManwon = Math.max(0, Number(principalEl.value) || 0);
    const principalWon = principalManwon * 10000;
    const nominal = Math.max(0, Number(nominalEl.value) || 0);
    const subsidy = Math.max(0, Number(subsidyEl.value) || 0);
    const fee = Math.max(0, Number(feeEl.value) || 0);
    const market = Math.max(0, Number(marketEl.value) || 0);
    const repayYears = Math.max(1, Number(repayEl.value) || 1);

    const netInterestRate = Math.max(0, nominal - subsidy);
    const effectiveRate = netInterestRate + fee;

    const annualPolicyCost = Math.round(principalWon * (effectiveRate / 100));
    const annualMarketCost = Math.round(principalWon * (market / 100));
    const annualSaved = annualMarketCost - annualPolicyCost;

    const monthlyGraceCost = Math.round(annualPolicyCost / 12);
    const monthlyRepayPrincipal = Math.round(principalWon / (repayYears * 12));
    const monthlyFirstRepay = monthlyRepayPrincipal + monthlyGraceCost;
    const monthlySaved = Math.round(annualSaved / 12);

    savedEl.textContent = `${annualSaved >= 0 ? '' : ''}${formatWon(annualSaved)} / 년`;
    summaryEl.textContent = `실질 연 부담률 ${effectiveRate.toFixed(2)}% (이자 ${netInterestRate.toFixed(2)}% + 보증료 ${fee.toFixed(2)}%)`;
    effRateEl.textContent = `${effectiveRate.toFixed(2)}%`;
    annPolicyEl.textContent = formatWon(annualPolicyCost);
    annMarketEl.textContent = formatWon(annualMarketCost);
    monthGraceEl.textContent = `${formatWon(monthlyGraceCost)}/월`;
    monthRepayEl.textContent = `${formatWon(monthlyFirstRepay)}/월`;
    monthSavedEl.textContent = `${formatWon(monthlySaved)}/월`;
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
      marketEl.value = String(p.market);
      graceEl.value = String(p.grace);
      repayEl.value = String(p.repay);
      hintEl.textContent = p.hint;
      compute();
    });
  });

  [principalEl, nominalEl, subsidyEl, feeEl, marketEl, graceEl, repayEl].forEach((el) => {
    el.addEventListener('input', () => {
      clearPresets();
      compute();
    });
  });

  compute();
}

function initRoadmapAndChecklist(data) {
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
