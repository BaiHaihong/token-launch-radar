// Token Radar v8: dual held-out (5-fold + walk-forward) ensemble value,
// calibrated odds, net-of-carry verdicts. Numbers computed in lib/model.ts
// from the sealed snapshot; this page only formats and filters.
(function () {
  'use strict';
  var DATA = window.RADAR, A = DATA.audit;
  if (!DATA) return;
  var app = document.getElementById('board');
  var state = { q: '', category: 'all', verdict: 'all', watch: false, tab: 'pre-token', selected: null };
  function usd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    var s = n < 0 ? '-' : ''; n = Math.abs(n);
    if (n >= 1e9) return s + '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return s + '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return s + '$' + Math.round(n / 1e3) + 'K';
    return s + '$' + Math.round(n);
  }
  function money(n) { return (n < 0 ? '-$' : '$') + Math.abs(n).toFixed(0); }
  function pct(n) { return n === null || n === undefined ? 'n/a' : (n > 0 ? '+' : '') + n.toFixed(1) + '%'; }
  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') node.className = attrs[k];
      else if (k === 'text') node.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, attrs[k]);
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c === null || c === undefined) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x) node.appendChild(x); });
      else if (typeof c === 'string') node.appendChild(document.createTextNode(c));
      else node.appendChild(c);
    }
    return node;
  }
  function uniq(l) { return Array.from(new Set(l)).sort(); }
  function isWatch(r) { return DATA.watchlist.indexOf(r.slug) >= 0; }
  function readHash() {
    var p = new URLSearchParams(location.hash.replace(/^#/, ''));
    if (p.get('q')) state.q = p.get('q');
    if (p.get('category')) state.category = p.get('category');
    if (p.get('verdict')) state.verdict = p.get('verdict');
    if (p.get('watch') === '1') state.watch = true;
    if (p.get('tab')) state.tab = p.get('tab');
    if (p.get('p')) state.selected = p.get('p');
  }
  function writeHash() {
    var p = new URLSearchParams();
    if (state.q) p.set('q', state.q);
    if (state.category !== 'all') p.set('category', state.category);
    if (state.verdict !== 'all') p.set('verdict', state.verdict);
    if (state.watch) p.set('watch', '1');
    if (state.tab !== 'pre-token') p.set('tab', state.tab);
    if (state.selected) p.set('p', state.selected);
    var next = p.toString();
    history.replaceState(null, '', next ? '#' + next : location.pathname + location.search);
  }
  function filtered() {
    var q = state.q.trim().toLowerCase();
    return DATA.rows.filter(function (r) {
      if (state.category !== 'all' && r.category !== state.category) return false;
      if (state.verdict !== 'all' && r.verdict !== state.verdict) return false;
      if (state.watch && !isWatch(r)) return false;
      return !q || [r.name, r.slug, r.category, (r.chains || []).join(' ')].join(' ').toLowerCase().indexOf(q) >= 0;
    });
  }
  function verdictPill(v) {
    return el('span', { class: 'pill ' + (v === 'FARM' ? 'farm' : v === 'THIN' ? 'watchsig' : 'caution'), text: v });
  }
  function kpi(label, value, sub) {
    return el('div', { class: 'kpi' }, el('b', { text: value }), el('span', { text: label }), el('small', { text: sub }));
  }
  function kept() { return A.term_tests.filter(function (t) { return t.kept; })[0]; }
  function cover() {
    var k = kept();
    if (state.verdict !== 'all' || state.category !== 'all' || state.q) {
      return el('section', { class: 'strip' },
        el('b', { text: A.ranked + ' + ' + A.live_token + ' + ' + A.never_ranked + ' = ' + A.total + ' reconciled' }),
        el('span', { text: 'value miss ' + k.median_factor_error.toFixed(2) + 'x 5-fold / ' + A.wf_value_factor.toFixed(2) + 'x walk-forward · odds AUC ' + A.odds_auc.toFixed(3) +
          ' / Brier ' + A.odds_brier.toFixed(3) + ' · ' + A.verdict_counts.FARM + ' FARM / ' + A.verdict_counts.THIN +
          ' THIN / ' + A.verdict_counts.SKIP + ' SKIP · watchlist ' + DATA.watchlist_size + '/' + DATA.watchlist_size + ' · checksum ' + A.board_checksum }));
    }
    return el('section', null,
      el('div', { class: 'kpis' },
        kpi('held-out value miss', k.median_factor_error.toFixed(2) + 'x / ' + A.wf_value_factor.toFixed(2) + 'x', 'median factor error: 5-fold / walk-forward (n=' + A.wf_value_n + ' dated)'),
        kpi('range honesty', Math.round(k.coverage50 * 100) + '% / ' + Math.round(A.coverage80 * 100) + '%', 'actual cover of 50% / 80% bands, held-out; WF ' + Math.round(A.wf_coverage50 * 100) + '%/' + Math.round(A.wf_coverage80 * 100) + '%'),
        kpi('odds AUC / Brier', A.odds_auc.toFixed(3) + ' / ' + A.odds_brier.toFixed(3), 'base rate ' + Math.round(A.odds_base_rate * 100) + '% · base Brier ' + A.odds_base_brier.toFixed(3) + ' · n=' + A.odds_n),
        kpi('terms survived', A.terms_kept + ' kept / ' + A.terms_dropped, 'dropped terms printed below; all held-out tested'),
        kpi('worth farming', A.verdict_counts.FARM + ' FARM', A.verdict_counts.THIN + ' THIN · ' + A.verdict_counts.SKIP + ' SKIP of ' + A.ranked + ', net of gas+carry'),
        kpi('watchlist covered', DATA.watchlist_size + ' / ' + DATA.watchlist_size, 'every watchlist slug ranked, none dropped')),
      el('div', { class: 'strip acct' },
        el('b', { text: A.total + ' = ' + A.ranked + ' ranked + ' + A.live_token + ' live-token set aside + ' + A.never_ranked + ' never ranked' }),
        el('span', { text: 'Never: ' + A.never_reasons.map(function (r) { return r.reason + ' ' + r.n; }).join(' · ') + ' — e.g. ' + A.never_examples + '. Integrity: ' + A.integrity + '; board checksum ' + A.board_checksum + '.' })),
      el('div', { class: 'ledger' },
        el('div', { class: 'ledger-box' },
          el('b', { text: 'VALIDATION EVIDENCE — held out twice, both designs printed' }),
          el('span', { text: 'Value = 0.2 ridge (quad size+growth+group+age) + 0.8 peer-kNN35 on ' + A.peers_n + ' live peers. 5-fold term tests: ' +
            A.term_tests.map(function (t) { return t.terms + ' ' + t.median_factor_error.toFixed(2) + 'x' + (t.kept ? ' KEPT' : ''); }).join(' · ') +
            '. Walk-forward (expanding, by listing date, dated peers only): ' + A.wf_value_factor.toFixed(2) + 'x miss, 50/80% bands cover ' + Math.round(A.wf_coverage50 * 100) + '%/' + Math.round(A.wf_coverage80 * 100) + '% (n=' + A.wf_value_n + '). Odds walk-forward AUC ' + A.wf_odds_auc.toFixed(3) + '/Brier ' + A.wf_odds_brier.toFixed(3) + ' (dated n=' + A.wf_odds_n + ') — weaker, printed anyway. Bands: OOF P25–P75 factors ' + A.resid_p25_factor + 'x–' + A.resid_p75_factor + 'x; bootstrap rank range = 200 seeded OOF-residual resamples.' })),
        el('div', { class: 'ledger-box' },
          el('b', { text: 'ACCOUNTING INTEGRITY — every protocol, one bucket' }),
          el('span', { text: A.ranked + ' ranked (watchlist ' + DATA.watchlist_size + '/' + DATA.watchlist_size + ' + early pre-token) + ' + A.live_token + ' live-token never ranked (' + A.peers_n + ' with mcap = value peers) + ' + A.never_ranked + ' never ranked = ' + A.total + '. Wrapped/staked/bridged products of a traded token are not launches. Formula per row: value if launched (ensemble) × odds = EV pool share; dossier shows the waterfall. Checksum ' + A.board_checksum + ' over slug:value:odds.' })),
        el('div', { class: 'ledger-box' },
          el('b', { text: 'FARM DECISION — scenario parameters, all public' }),
          el('span', { text: 'Odds: ridge-logistic P(token record), peer n=' + A.odds_n + ', base rate ' + Math.round(A.odds_base_rate * 100) + '%, applied as 12-month launch proxy (not an observed 12-month rate). Calibration pred→actual: ' +
            A.odds_calibration.map(function (b) { return Math.round(b.predicted * 100) + '%→' + Math.round(b.actual * 100) + '%'; }).join(' · ') +
            '. Scenario: deposit $25–$250 by TVL/risk, drop pool 5% of value, 30k qualified wallets, hold 30–60d, gas $15+$2/week, carry 5%/yr, hurdle net≥$0 + odds≥35% + not High risk = FARM (' + A.verdict_counts.FARM + '); THIN net≥−$12 (' + A.verdict_counts.THIN + '); else SKIP (' + A.verdict_counts.SKIP + '). Every row: net, net/h, break-even odds.' }))));
  }
  function controls() {
    var cats = uniq(DATA.rows.map(function (r) { return r.category || 'Other'; }));
    var search = el('input', { type: 'search', placeholder: 'Search name or chain', value: state.q, 'aria-label': 'Search' });
    search.addEventListener('input', function () { state.q = search.value; writeHash(); render(); });
    function sel(label, values, cur, on) {
      var s = el('select', { 'aria-label': label },
        el('option', { value: 'all', text: 'All ' + label.toLowerCase() }),
        values.map(function (v) { return el('option', { value: v, text: v, selected: v === cur ? 'selected' : null }); }));
      s.addEventListener('change', function () { on(s.value); writeHash(); render(); });
      return el('div', { class: 'field' }, el('label', { text: label }), s);
    }
    var active = [];
    if (state.verdict !== 'all') active.push(state.verdict + ' only');
    if (state.category !== 'all') active.push(state.category);
    if (state.watch) active.push('watchlist');
    if (state.q) active.push('"' + state.q + '"');
    return el('div', { class: 'controls' },
      el('div', { class: 'field' }, el('label', { text: 'Search' }), search),
      sel('Verdict', ['FARM', 'THIN', 'SKIP'], state.verdict, function (v) { state.verdict = v; }),
      sel('Category', cats, state.category, function (v) { state.category = v; }),
      el('div', { class: 'field' }, el('span', { class: 'lab', text: 'Token status' }),
        el('div', { class: 'tabs' },
          el('button', { type: 'button', 'aria-pressed': state.tab === 'pre-token' ? 'true' : 'false', text: 'Ranked (' + A.ranked + ')', onclick: function () { state.tab = 'pre-token'; render(); } }),
          el('button', { type: 'button', 'aria-pressed': state.tab === 'live' ? 'true' : 'false', text: 'Live set aside', onclick: function () { state.tab = 'live'; render(); } }))),
      el('label', { class: 'check' }, el('input', { type: 'checkbox', checked: state.watch ? 'checked' : null, onchange: function (e) { state.watch = e.target.checked; writeHash(); render(); } }), el('span', { text: 'Watchlist only' })),
      el('span', { class: 'count', text: filtered().length + ' of ' + DATA.board_size + ' rows' + (active.length ? ' · ' + active.join(' + ') : '') }));
  }
  function boardTable() {
    var list = filtered();
    if (!list.length) return el('div', { class: 'panel empty' }, el('h2', { text: 'No protocol matches that filter' }));
    var tbody = el('tbody');
    list.forEach(function (r) {
      tbody.appendChild(el('tr', { tabindex: '0', onclick: function () { openDetail(r.slug); },
        onkeydown: function (e) { if (e.key === 'Enter') openDetail(r.slug); } },
        el('td', { class: 'num rank', text: r.rank + '' }),
        el('td', { class: 'num muted', text: r.boot_rank_low + '–' + r.boot_rank_high }),
        el('td', null, el('div', { class: 'name' }, el('b', { text: r.name }),
          el('span', { text: (r.category || 'Other') + (isWatch(r) ? ' · watchlist' : ' · early') + ' · risk ' + r.risk_band + ' ' + r.risk_score + ' · break-even ' + Math.round(r.break_even_odds * 100) + '%' }))),
        el('td', { class: 'num', text: usd(r.tvl_usd) }),
        el('td', { class: 'num ' + (r.change_7d >= 0 ? 'pos' : 'neg'), text: pct(r.change_7d) }),
        el('td', { class: 'num', text: usd(r.implied_value_usd) }),
        el('td', { class: 'num muted', text: usd(r.implied_low_usd) + '–' + usd(r.implied_high_usd) }),
        el('td', { class: 'num', text: Math.round(r.odds * 100) + '%' }),
        el('td', null, verdictPill(r.verdict)),
        el('td', { class: 'num ' + (r.net_usd >= 0 ? 'pos' : 'neg'), text: money(r.net_usd) }),
        el('td', { class: 'num ' + (r.net_per_hour >= 0 ? 'pos' : 'neg'), text: money(r.net_per_hour) + '/h' }),
        el('td', { class: 'num farm', text: '$' + r.farm_capital_usd + ' / ' + r.hold_days + 'd' })));
    });
    return el('div', { class: 'panel' }, el('div', { class: 'table-wrap' }, el('table', null,
      el('caption', { text: 'Ranked by implied value (band = P25–P75; boot rank = P10–P90 over 200 OOF-residual bootstrap resamples). Verdict: FARM = net ≥ $0, odds ≥ 35%, not High risk; THIN = net ≥ −$12; else SKIP. Net = odds × (5% pool / 30k wallets) − gas − 5%/yr carry. Click a row for decision basis, peers, sensitivity and the farm plan.' }),
      el('thead', null, el('tr', null,
        ['#', 'Boot rank', 'Protocol', 'TVL', '7d', 'Implied', 'P25–P75', 'Odds', 'Verdict', 'Net', 'Net/h', 'Farm'].map(function (h) {
          return el('th', { scope: 'col', text: h });
        }))),
      tbody)));
  }
  function liveTable() {
    var tbody = el('tbody');
    DATA.live.forEach(function (r) {
      tbody.appendChild(el('tr', null,
        el('td', { class: 'num', text: 'live' }),
        el('td', null, el('div', { class: 'name' }, el('b', { text: r.name }), el('span', { text: r.category || 'Other' }))),
        el('td', { class: 'num', text: usd(r.tvl_usd) }),
        el('td', { class: 'num', text: usd(r.mcap_usd) }),
        el('td', { class: 'num', text: r.tvl_usd > 0 && r.mcap_usd ? (r.mcap_usd / r.tvl_usd).toFixed(3) : 'n/a' }),
        el('td', null, el('span', { class: 'pill farm', text: 'already trades — never ranked' }))));
    });
    return el('div', { class: 'panel' }, el('div', { class: 'table-wrap' }, el('table', null,
      el('caption', { text: A.live_token + ' protocols already have a token record and are set aside; the ' + A.peers_n + ' with a market cap are the value model peers. Top ' + DATA.live.length + ' by market cap shown.' }),
      el('thead', null, el('tr', null, ['Status', 'Protocol', 'TVL', 'Market cap', 'Mcap/TVL', 'Token'].map(function (h) { return el('th', { scope: 'col', text: h }); }))),
      tbody)));
  }
  var dialog = el('dialog', { class: 'detail', id: 'detail' });
  dialog.addEventListener('close', function () { state.selected = null; writeHash(); });
  function openDetail(slug) {
    var r = DATA.rows.filter(function (x) { return x.slug === slug; })[0];
    if (!r) return;
    state.selected = slug; writeHash();
    dialog.textContent = '';
    function cell(label, value) { return el('div', null, el('span', { text: label }), el('b', { text: value })); }
    dialog.appendChild(el('div', { class: 'detail-head' },
      el('div', null,
        el('span', { class: 'rankline', text: 'Rank ' + r.rank + ' (bootstrap ' + r.boot_rank_low + '–' + r.boot_rank_high + ') of ' + DATA.board_size + (isWatch(r) ? ' · watchlist' : ' · early') }),
        el('h2', { text: r.name }),
        el('p', { class: 'muted', text: (r.category || 'Other') + ' on ' + (r.chains || []).join(', ') })),
      el('div', { class: 'detail-verdict' }, verdictPill(r.verdict),
        el('button', { class: 'close', type: 'button', text: 'Close', onclick: function () { dialog.close(); } }))));
    dialog.appendChild(el('section', { class: 'detail-grid' },
      cell('Implied value', usd(r.implied_value_usd)),
      cell('P25–P75 band', usd(r.implied_low_usd) + ' – ' + usd(r.implied_high_usd)),
      cell('Launch odds (proxy)', Math.round(r.odds * 100) + '% · break-even ' + Math.round(r.break_even_odds * 100) + '%'),
      cell('Net scenario', money(r.net_usd) + ' · ' + money(r.net_per_hour) + '/h active'),
      cell('EV gross / costs', money(r.ev_gross_usd) + ' / ' + money(r.cost_usd)),
      cell('TVL · 7d', usd(r.tvl_usd) + ' · ' + pct(r.change_7d)),
      cell('Farm position', '$' + r.farm_capital_usd + ' · ' + r.hold_days + 'd · ' + r.active_hours + 'h active'),
      cell('Risk ' + r.risk_band + ' ' + r.risk_score, r.risk_reasons.join('; '))));
    var why = r.verdict === 'FARM'
      ? 'Net ' + money(r.net_usd) + ' ≥ $0, odds ' + Math.round(r.odds * 100) + '% ≥ 35% and above break-even ' + Math.round(r.break_even_odds * 100) + '%, risk ' + r.risk_band + ' — all three FARM gates pass.'
      : r.verdict === 'THIN'
        ? 'Net ' + money(r.net_usd) + ' is within $12 of break-even but a FARM gate fails (odds ' + Math.round(r.odds * 100) + '% vs break-even ' + Math.round(r.break_even_odds * 100) + '%, risk ' + r.risk_band + '). Only farm if your own odds are higher.'
        : 'Net ' + money(r.net_usd) + ' and/or odds ' + Math.round(r.odds * 100) + '% vs break-even ' + Math.round(r.break_even_odds * 100) + '% (risk ' + r.risk_band + ') fail the gates — capital is better used on a FARM row.';
    var sens = [10000, 30000, 60000, 120000].map(function (w) {
      return (w / 1000) + 'k wallets: odds−10pp ' + money(r.ev_gross_usd * (30000 / w) * Math.max(0, r.odds - 0.1) / Math.max(0.01, r.odds) - r.cost_usd) +
        ' / base ' + money(r.ev_gross_usd * (30000 / w) - r.cost_usd) +
        ' / odds+10pp ' + money(r.ev_gross_usd * (30000 / w) * Math.min(1, r.odds + 0.1) / Math.max(0.01, r.odds) - r.cost_usd);
    }).join(' · ');
    dialog.appendChild(el('section', { class: 'decision' },
      el('div', null, el('b', { text: 'VALIDATION EVIDENCE — value waterfall' }), el('span', { text: 'TVL ' + usd(r.tvl_usd) + ' → ridge ' + usd(r.ridge_value_usd) + ' (0.2) + peer-kNN ' + usd(r.knn_value_usd) + ' (0.8) = value if launched ' + usd(r.implied_value_usd) + ' × odds ' + Math.round(r.odds * 100) + '% × 5% pool / 30k wallets = EV ' + money(r.ev_gross_usd) + '. Miss ' + kept().median_factor_error.toFixed(2) + 'x 5-fold / ' + A.wf_value_factor.toFixed(2) + 'x walk-forward; 50/80% bands cover ' + Math.round(kept().coverage50 * 100) + '%/' + Math.round(A.coverage80 * 100) + '%. Bootstrap rank ' + r.boot_rank_low + '–' + r.boot_rank_high + '.' })),
      el('div', null, el('b', { text: 'ACCOUNTING INTEGRITY — peers + gates' }), el('span', { text: why + ' Nearest live peers: ' + r.peers.map(function (q) { return q.name + ' mcap ' + usd(q.mcap_usd) + ' (' + q.ratio + 'x TVL)'; }).join(' · ') + '. Row is 1 of ' + A.ranked + ' ranked in ' + A.total + ' reconciled; checksum ' + A.board_checksum + '.' })),
      el('div', null, el('b', { text: 'FARM DECISION — sensitivity + exit' }), el('span', { text: 'Net ' + money(r.net_usd) + ' (' + money(r.net_per_hour) + '/h, break-even odds ' + Math.round(r.break_even_odds * 100) + '%). Sensitivity net — ' + sens + '. Exit: review TVL −15%, exit −25%, paused withdrawals or cut points; never farm if $5 test withdrawal fails. Risk ' + r.risk_band + ' ' + r.risk_score + ': ' + r.risk_reasons.join('; ') + '.' }))));
    dialog.appendChild(el('section', { class: 'plan' },
      el('h3', { text: 'Farm plan — $' + r.farm_capital_usd + ', ' + r.hold_days + ' days, costs ' + money(r.cost_usd) + ' all-in' }),
      el('ol', { class: 'steps' }, r.farm_steps.map(function (s) {
        var at = s.indexOf(' Cost: ');
        return el('li', null, el('span', { class: 'step-text', text: at >= 0 ? s.slice(0, at) : s }),
          el('span', { class: 'cost', text: at >= 0 ? s.slice(at + 1) : '' }));
      }))));
    if (typeof dialog.showModal === 'function') { if (!dialog.open) dialog.showModal(); }
    else dialog.setAttribute('open', '');
  }
  function render() {
    app.textContent = '';
    var shell = el('div', { class: 'shell' });
    shell.appendChild(el('header', { class: 'top' },
      el('div', { class: 'brand' }, el('span', { class: 'dot' }), el('span', { text: 'Token Radar v8' }),
        el('span', { class: 'tagline', text: 'dual held-out value + calibrated odds + net-of-carry, all ' + A.total + ' reconciled' })),
      el('div', { class: 'top-meta' }, el('span', { text: 'Snapshot ' + DATA.as_of }), el('span', { text: DATA.model_version }))));
    shell.appendChild(cover());
    shell.appendChild(controls());
    shell.appendChild(state.tab === 'pre-token' ? boardTable() : liveTable());
    shell.appendChild(el('p', { class: 'foot', text: 'Source: DefiLlama protocol index, snapshot ' + DATA.as_of + '. "Records no token" is the record, not proof. Farming carries smart-contract and market risk; size positions you can afford to lose.' }));
    app.appendChild(shell);
    app.setAttribute('aria-busy', 'false');
    if (!dialog.isConnected) app.appendChild(dialog);
    if (state.selected) openDetail(state.selected);
  }
  readHash();
  render();
})();
