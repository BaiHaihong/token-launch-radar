// Token Radar dashboard (v3). Reads window.RADAR (data.js, written beside
// dashboard/ by main.ts) and renders the ranked board, filters, a detail
// view per protocol and the live-token set. No network: every byte shown
// is in data.js. The page recomputes each row's implied value from the
// snapshot figures (impliedOf) and says whether it matches board.json,
// so the screen and the data agree.
//
// How to read it: the board answers "which pre-token protocol is worth
// farming next, and what do I do about it". Implied value = TVL x the
// median market-cap/TVL ratio of the live-token protocols in the same
// snapshot (the comparables anchor, computed at runtime, never typed in),
// adjusted for 7-day growth, age with no token, and chain breadth. Risk
// (0-100, from falling TVL, youth, one chain, small size) never changes
// the value; it drives the Signal column and the farm position size.
// Protocols whose token already trades are set aside in the Live tab —
// their market caps are the anchor, not entries in the ranking.
(function () {
  'use strict';
  var DATA = window.RADAR;
  if (!DATA) return;
  var app = document.getElementById('board');
  var state = { q: '', category: 'all', chain: 'all', risk: 'all', signal: 'all', watch: false, tab: 'pre-token', sort: 'implied', dir: -1, selected: null };

  function usd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (Math.abs(n) >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return '$' + Math.round(n);
  }
  function pct(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return (n > 0 ? '+' : '') + n.toFixed(2) + '%';
  }
  function age(days) {
    if (days === null || days === undefined) return 'unknown';
    if (days >= 365) return (days / 365).toFixed(1) + 'y';
    return Math.max(0, Math.round(days)) + 'd';
  }
  // The model, recomputed on the page from the snapshot figures: anchor
  // multiple from the live set, then growth, maturity, breadth.
  function impliedOf(row) {
    var m = DATA.model;
    var growth = Math.min(m.growth_cap, Math.max(m.growth_floor, row.change_7d === null || row.change_7d === undefined ? 0 : row.change_7d));
    var g = 1 + (growth / 100) * m.growth_weight;
    var a = row.age_days === null || row.age_days === undefined ? m.unknown_age_days : row.age_days;
    var mat = m.maturity_floor + (Math.min(Math.max(a, 0), m.maturity_days) / m.maturity_days) * m.maturity_range;
    var extra = Math.max(0, Math.min((row.chains || []).length - 1, m.breadth_max_chains));
    var br = 1 + extra * m.breadth_per_chain;
    return Math.max(1, Math.round(row.tvl_usd * DATA.comparable_multiple * g * mat * br));
  }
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
  function uniq(list) { return Array.from(new Set(list)).sort(); }
  function isWatch(r) { return DATA.watchlist && DATA.watchlist.indexOf(r.slug) >= 0; }
  function readHash() {
    var p = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    if (p.get('q')) state.q = p.get('q');
    if (p.get('category')) state.category = p.get('category');
    if (p.get('chain')) state.chain = p.get('chain');
    if (p.get('risk')) state.risk = p.get('risk');
    if (p.get('signal')) state.signal = p.get('signal');
    if (p.get('watch') === '1') state.watch = true;
    if (p.get('tab')) state.tab = p.get('tab');
    if (p.get('p')) state.selected = p.get('p');
  }
  function writeHash() {
    var p = new URLSearchParams();
    if (state.q) p.set('q', state.q);
    if (state.category !== 'all') p.set('category', state.category);
    if (state.chain !== 'all') p.set('chain', state.chain);
    if (state.risk !== 'all') p.set('risk', state.risk);
    if (state.signal !== 'all') p.set('signal', state.signal);
    if (state.watch) p.set('watch', '1');
    if (state.tab !== 'pre-token') p.set('tab', state.tab);
    if (state.selected) p.set('p', state.selected);
    var next = p.toString();
    window.history.replaceState(null, '', next ? '#' + next : window.location.pathname + window.location.search);
  }
  function filtered() {
    var q = state.q.trim().toLowerCase();
    return DATA.rows.filter(function (r) {
      if (state.category !== 'all' && r.category !== state.category) return false;
      if (state.chain !== 'all' && (r.chains || []).indexOf(state.chain) < 0) return false;
      if (state.risk !== 'all' && r.risk_band !== state.risk) return false;
      if (state.signal !== 'all' && r.signal !== state.signal) return false;
      if (state.watch && !isWatch(r)) return false;
      if (!q) return true;
      return [r.name, r.slug, r.category, (r.chains || []).join(' ')].join(' ').toLowerCase().indexOf(q) >= 0;
    });
  }
  function sorted(list) {
    return list.slice().sort(function (a, b) {
      var av, bv, k = state.sort;
      if (k === 'name') { av = a.name.toLowerCase(); bv = b.name.toLowerCase(); }
      else if (k === 'tvl') { av = a.tvl_usd; bv = b.tvl_usd; }
      else if (k === 'growth') { av = a.change_7d === null ? -Infinity : a.change_7d; bv = b.change_7d === null ? -Infinity : b.change_7d; }
      else if (k === 'age') { av = a.age_days === null ? Infinity : a.age_days; bv = b.age_days === null ? Infinity : b.age_days; }
      else if (k === 'risk') { av = a.risk_score; bv = b.risk_score; }
      else { av = a.implied_value_usd; bv = b.implied_value_usd; }
      if (av < bv) return -state.dir;
      if (av > bv) return state.dir;
      return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
    });
  }
  function riskPill(band, score) {
    var cls = band === 'Low' ? 'low' : band === 'High' ? 'high' : 'med';
    return el('span', { class: 'pill ' + cls, text: band + ' ' + score });
  }
  function signalPill(signal) {
    var cls = signal === 'Farm now' ? 'farm' : signal === 'Caution' ? 'caution' : 'watchsig';
    return el('span', { class: 'pill ' + cls, text: signal });
  }
  function header() {
    return el('header', { class: 'top' },
      el('div', { class: 'brand' }, el('span', { class: 'dot' }), el('span', { text: 'Token Radar' }),
        el('span', { class: 'tagline', text: 'pre-token protocols ranked by implied launch value' })),
      el('div', { class: 'top-meta' },
        el('span', { text: 'Snapshot ' + DATA.as_of }),
        el('span', { text: 'DefiLlama index' }),
        el('span', { text: DATA.model_version })));
  }
  function hero() {
    var total = DATA.rows.reduce(function (a, r) { return a + r.implied_value_usd; }, 0);
    var cats = uniq(DATA.rows.map(function (r) { return r.category || 'Other'; })).length;
    function chip(label, value) {
      return el('div', { class: 'chip' }, el('b', { text: value }), el('span', { text: label }));
    }
    return el('section', { class: 'hero' },
      el('div', { class: 'hero-text' },
        el('h1', { text: 'Which pre-token protocol is worth farming next?' }),
        el('p', { text: 'All ' + DATA.watchlist_size + ' watchlist protocols (TVL at least $' + Math.round(DATA.floor_usd / 1e6) + 'M, no token on record) plus ' + DATA.early_size + ' early ones below the floor, across ' + cats + ' categories. "Records no token" is the record, not proof.' })),
      el('div', { class: 'chips' },
        chip('watchlist covered', DATA.watchlist_size + ' / ' + DATA.watchlist_size),
        chip('pre-token rows', String(DATA.board_size)),
        chip('total implied value', usd(total)),
        chip('live-token set aside', String(DATA.live_size))));
  }
  function modelStrip() {
    var m = DATA.model;
    return el('section', { class: 'model' },
      el('span', { class: 'model-label', text: 'Value model' }),
      el('span', { class: 'formula', text: 'implied = TVL x ' + DATA.comparable_multiple.toFixed(4) + ' x growth x maturity x breadth' }),
      el('span', { class: 'model-note', text: DATA.comparable_multiple.toFixed(4) + ' is the median market-cap/TVL of the ' + DATA.comparable_n + ' live-token protocols in this snapshot (p40-p60 anchors ' + DATA.comparable_band_low.toFixed(3) + '-' + DATA.comparable_band_high.toFixed(3) + ' give each row its value band). Growth = 1 + clamp(7d, ' + m.growth_floor + ', ' + m.growth_cap + ')/100 x ' + m.growth_weight + '; maturity rises ' + m.maturity_floor + ' to 1.0 over ' + m.maturity_days + ' days with no token; breadth adds ' + (m.breadth_per_chain * 100) + '% per extra chain. No name is special-cased; risk is scored apart and sizes the farm position.' }));
  }
  function startHere() {
    var picks = DATA.rows.filter(function (r) { return r.signal === 'Farm now'; }).slice(0, 3);
    if (!picks.length) picks = DATA.rows.slice(0, 3);
    return el('section', { class: 'picks' },
      el('span', { class: 'picks-label', text: 'Start here' }),
      picks.map(function (r) {
        return el('button', { class: 'pick', type: 'button', onclick: function () { openDetail(r.slug); } },
          el('span', { class: 'pick-rank', text: '#' + r.rank }),
          el('span', { class: 'pick-main' },
            el('b', { text: r.name }),
            el('span', { text: (r.category || 'Other') + ' · ' + (r.chains || []).slice(0, 2).join(', ') + ' · risk ' + r.risk_band.toLowerCase() })),
          el('span', { class: 'pick-side' },
            el('b', { class: 'num', text: usd(r.implied_value_usd) }),
            el('span', { text: 'farm $' + r.farm_capital_usd + ' · hold ' + r.hold_days + 'd' })));
      }),
      el('span', { class: 'picks-note', text: 'Highest implied value among calm (low-risk, TVL not falling) rows. Click any row for its full plan.' }));
  }
  function controls() {
    var cats = uniq(DATA.rows.map(function (r) { return r.category || 'Other'; }));
    var chains = uniq(DATA.rows.reduce(function (a, r) { return a.concat(r.chains || []); }, []));
    var search = el('input', { type: 'search', placeholder: 'Search name or chain', value: state.q, 'aria-label': 'Search the board' });
    search.addEventListener('input', function () { state.q = search.value; writeHash(); render(); });
    function sel(id, label, values, cur, on) {
      var s = el('select', { id: id, 'aria-label': label },
        el('option', { value: 'all', text: 'All ' + label.toLowerCase() }),
        values.map(function (v) { return el('option', { value: v, text: v, selected: v === cur ? 'selected' : null }); }));
      s.addEventListener('change', function () { on(s.value); writeHash(); render(); });
      return el('div', { class: 'field' }, el('label', { for: id, text: label }), s);
    }
    var pre = el('button', { type: 'button', 'aria-pressed': state.tab === 'pre-token' ? 'true' : 'false', text: 'Pre-token', onclick: function () { state.tab = 'pre-token'; render(); } });
    var live = el('button', { type: 'button', 'aria-pressed': state.tab === 'live' ? 'true' : 'false', text: 'Live token (' + DATA.live_size + ')', onclick: function () { state.tab = 'live'; render(); } });
    var watch = el('label', { class: 'check' }, el('input', { type: 'checkbox', checked: state.watch ? 'checked' : null, onchange: function (e) { state.watch = e.target.checked; writeHash(); render(); } }), el('span', { text: 'Watchlist only' }));
    var active = [];
    if (state.category !== 'all') active.push(state.category);
    if (state.chain !== 'all') active.push(state.chain);
    if (state.risk !== 'all') active.push(state.risk + ' risk');
    if (state.signal !== 'all') active.push(state.signal);
    if (state.watch) active.push('watchlist');
    if (state.q) active.push('"' + state.q + '"');
    return el('div', { class: 'controls' },
      el('div', { class: 'field' }, el('label', { for: 'q', text: 'Search' }), search),
      sel('category', 'Category', cats, state.category, function (v) { state.category = v; }),
      sel('chain', 'Chain', chains, state.chain, function (v) { state.chain = v; }),
      sel('risk', 'Risk', ['Low', 'Medium', 'High'], state.risk, function (v) { state.risk = v; }),
      sel('signal', 'Signal', ['Farm now', 'Watch', 'Caution'], state.signal, function (v) { state.signal = v; }),
      el('div', { class: 'field' }, el('span', { class: 'lab', text: 'Token status' }), el('div', { class: 'tabs' }, pre, live)),
      watch,
      el('span', { class: 'count', text: state.tab === 'pre-token'
        ? filtered().length + ' of ' + DATA.board_size + ' rows' + (active.length ? ' · ' + active.join(' + ') : '')
        : DATA.live.length + ' live-token protocols, set aside from the ranking' }));
  }
  function sortBtn(key, label) {
    return el('th', { scope: 'col' }, el('button', { type: 'button', onclick: function () { if (state.sort === key) state.dir = -state.dir; else { state.sort = key; state.dir = -1; } render(); } }, label, state.sort === key ? el('span', { text: state.dir < 0 ? ' v' : ' ^' }) : null));
  }
  function boardTable() {
    var list = sorted(filtered());
    if (!list.length) return el('div', { class: 'panel' }, el('div', { class: 'empty' },
      el('h2', { text: 'No protocol matches that filter' }),
      el('p', { text: 'Clear the search or pick another category to see the board again.' }),
      el('button', { class: 'btn', type: 'button', text: 'Clear filters', onclick: function () { state.q = ''; state.category = 'all'; state.chain = 'all'; state.risk = 'all'; state.signal = 'all'; state.watch = false; writeHash(); render(); } })));
    var max = DATA.rows[0].implied_value_usd || 1;
    var tbody = el('tbody');
    list.forEach(function (r) {
      var tr = el('tr', {
        'data-selected': state.selected === r.slug ? 'true' : 'false', tabindex: '0',
        onclick: function () { openDetail(r.slug); },
        onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(r.slug); } }
      },
        el('td', { class: 'num rank', text: String(r.rank) }),
        el('td', null, el('div', { class: 'name' }, el('b', { text: r.name }),
          el('span', { text: (r.category || 'Other') + ' · ' + (r.chains && r.chains.length ? r.chains.slice(0, 2).join(', ') + (r.chains.length > 2 ? ' +' + (r.chains.length - 2) : '') : 'unnamed chain') }))),
        el('td', { class: 'num', text: usd(r.tvl_usd) }),
        el('td', { class: 'num ' + (r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg'), text: pct(r.change_7d) }),
        el('td', { class: 'num', text: age(r.age_days) }),
        el('td', null, riskPill(r.risk_band, r.risk_score)),
        el('td', null, signalPill(r.signal)),
        el('td', { class: 'value' }, el('div', { class: 'bar' }, el('i', { style: 'width:' + Math.max(2, Math.round((r.implied_value_usd / max) * 100)) + '%' })),
          el('span', { class: 'num', text: usd(r.implied_value_usd) })),
        el('td', { class: 'num farm', text: '$' + r.farm_capital_usd + ' / ' + r.hold_days + 'd' }),
        el('td', null, isWatch(r) ? el('span', { class: 'pill watch', text: 'watchlist' }) : el('span', { class: 'pill early', text: 'early' })));
      tbody.appendChild(tr);
    });
    return el('div', { class: 'panel' }, el('div', { class: 'table-wrap' }, el('table', null,
      el('caption', { text: 'Pre-token board, strongest implied value first. Signal and farm size follow risk; click a row for the model breakdown, value band and the full farm plan.' }),
      el('thead', null, el('tr', null,
        sortBtn('implied', '#'), sortBtn('name', 'Protocol'), sortBtn('tvl', 'TVL'), sortBtn('growth', '7d'),
        sortBtn('age', 'Age'), sortBtn('risk', 'Risk'), el('th', { scope: 'col', text: 'Signal' }),
        sortBtn('implied', 'Implied value'), el('th', { scope: 'col', text: 'Farm' }), el('th', { scope: 'col', text: 'List' }))),
      tbody)));
  }
  function liveTable() {
    var tbody = el('tbody');
    DATA.live.forEach(function (r) {
      tbody.appendChild(el('tr', null,
        el('td', { class: 'num', text: 'live' }),
        el('td', null, el('div', { class: 'name' }, el('b', { text: r.name }), el('span', { text: (r.category || 'Other') }))),
        el('td', { class: 'num', text: usd(r.tvl_usd) }),
        el('td', { class: 'num ' + (r.change_7d !== null && r.change_7d >= 0 ? 'pos' : 'neg'), text: pct(r.change_7d) }),
        el('td', { class: 'num', text: usd(r.mcap_usd) }),
        el('td', { class: 'num', text: r.tvl_usd > 0 ? (r.mcap_usd / r.tvl_usd).toFixed(3) : 'n/a' }),
        el('td', null, el('span', { class: 'pill live', text: 'already trades' }))));
    });
    return el('div', { class: 'panel' }, el('div', { class: 'table-wrap' }, el('table', null,
      el('caption', { text: 'Token live: these already trade, so market cap is a fact, not a model. They are set aside from the ranking; the median of their market-cap/TVL ratios (' + DATA.comparable_multiple.toFixed(4) + ', n=' + DATA.comparable_n + ') is the comparables anchor.' }),
      el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Status' }), el('th', { scope: 'col', text: 'Protocol' }), el('th', { scope: 'col', text: 'TVL' }), el('th', { scope: 'col', text: '7d' }), el('th', { scope: 'col', text: 'Market cap' }), el('th', { scope: 'col', text: 'Mcap/TVL' }), el('th', { scope: 'col', text: 'Token' }))),
      tbody)));
  }
  var dialog = el('dialog', { class: 'detail', id: 'detail', 'aria-labelledby': 'detail-title' });
  dialog.addEventListener('close', function () { state.selected = null; writeHash(); });
  function openDetail(slug) {
    var row = DATA.rows.filter(function (r) { return r.slug === slug; })[0];
    if (!row) return;
    state.selected = slug; writeHash();
    dialog.textContent = '';
    var recomputed = impliedOf(row);
    dialog.appendChild(el('div', { class: 'detail-head' },
      el('div', null,
        el('span', { class: 'rankline', text: 'Rank ' + row.rank + ' of ' + DATA.board_size + (isWatch(row) ? ' · watchlist' : ' · early, below the $' + Math.round(DATA.floor_usd / 1e6) + 'M floor') + ' · listed ' + (row.listed_at || 'unknown') }),
        el('h2', { id: 'detail-title', text: row.name }),
        el('p', { class: 'muted', text: (row.category || 'Other') + ' on ' + (row.chains && row.chains.length ? row.chains.join(', ') : 'an unnamed chain') })),
      el('div', { class: 'detail-verdict' }, signalPill(row.signal), riskPill(row.risk_band, row.risk_score),
        el('button', { class: 'close', type: 'button', 'aria-label': 'Close details', text: 'Close', onclick: function () { dialog.close(); } }))));
    function cell(label, value) { return el('div', null, el('span', { text: label }), el('b', { text: value })); }
    dialog.appendChild(el('section', { class: 'detail-grid' },
      cell('Implied value', usd(row.implied_value_usd)),
      cell('Value band (p40-p60 anchor)', usd(row.implied_low_usd) + ' - ' + usd(row.implied_high_usd)),
      cell('TVL', usd(row.tvl_usd)),
      cell('7-day growth', pct(row.change_7d)),
      cell('Age, no token', age(row.age_days)),
      cell('Anchor x growth x maturity x breadth', DATA.comparable_multiple.toFixed(4) + ' x ' + row.growth_multiplier + ' x ' + row.maturity_multiplier + ' x ' + row.breadth_multiplier),
      cell('Farm position', '$' + row.farm_capital_usd + ' for ' + row.hold_days + ' days'),
      cell('Risk signals', row.risk_reasons.join('; '))));
    dialog.appendChild(el('p', { class: 'note', text: 'Recomputed on this page: ' + usd(recomputed) + (recomputed === row.implied_value_usd ? ' — the same number board.json carries.' : ' — differs from the board, so the data would be stale.') + ' An estimate from the snapshot, not a price and not a promise of a launch.' }));
    dialog.appendChild(el('section', { class: 'plan' },
      el('h3', { text: 'Farm plan — $' + row.farm_capital_usd + ', ' + row.hold_days + ' days, about $' + (Math.round(row.hold_days / 7) * 2 + 15) + ' of gas in all' }),
      el('ol', { class: 'steps' }, row.farm_steps.map(function (s) {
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
    shell.appendChild(header());
    shell.appendChild(hero());
    shell.appendChild(modelStrip());
    if (state.tab === 'pre-token' && !state.selected) shell.appendChild(startHere());
    shell.appendChild(controls());
    shell.appendChild(state.tab === 'pre-token' ? boardTable() : liveTable());
    shell.appendChild(el('p', { class: 'foot', text: 'Source: DefiLlama protocol index, snapshot ' + DATA.as_of + '. Implied values are this radar\u2019s own model. Farming carries smart-contract and market risk; size positions you can afford to lose.' }));
    app.appendChild(shell);
    app.setAttribute('aria-busy', 'false');
    if (!dialog.isConnected) app.appendChild(dialog);
    if (state.selected) openDetail(state.selected);
  }
  readHash();
  render();
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape' && dialog.open) dialog.close(); });
})();
