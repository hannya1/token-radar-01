// Launch Aperture dashboard. Reads window.RADAR (data.js, written by main.ts), renders the board,
// detail view for every protocol, filters, scatter pricing, Compare-3 and What-If. Offline: no
// network, every byte shown is in data.js. The page recomputes each row from the snapshot figures,
// so the page's code and board.json are visibly the same arithmetic.
(function () {
  'use strict';
  var D = window.RADAR;
  if (!D) return;
  var app = document.getElementById('board');
  var st = { q: '', cat: 'all', chain: 'all', verdict: 'all', tab: 'board', sort: 'implied', dir: -1, sel: null, cmp: [], wi: { drop: 7.5, dep: 100, wk: 12 } };
  function $(t, a) { var n = document.createElement(t); if (a) for (var k in a) { if (k === 'text') n.textContent = a[k]; else if (k === 'html') n.innerHTML = a[k]; else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), a[k]); else if (k === 'class') n.className = a[k]; else n.setAttribute(k, a[k]); } for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c == null) continue; if (Array.isArray(c)) c.forEach(function (x) { if (x) n.appendChild(x); }); else if (typeof c === 'string') n.appendChild(document.createTextNode(c)); else n.appendChild(c); } return n; }
  function usd(n) { if (n == null || !isFinite(n)) return 'n/a'; if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B'; if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M'; if (Math.abs(n) >= 1e3) return '$' + Math.round(n / 1e3) + 'K'; return '$' + Math.round(n); }
  function pct(n) { return n == null || !isFinite(n) ? 'n/a' : (n > 0 ? '+' : '') + n.toFixed(1) + '%'; }
  function age(d) { if (d == null) return 'unknown'; return d >= 365 ? (d / 365).toFixed(1) + 'y' : Math.round(d) + 'd'; }
  function money(n) { var s = (n < 0 ? '-$' : '$') + Math.abs(n).toFixed(2); return s; }
  function impliedOf(r) { var m = D.model; var g = Math.min(m.growth_cap, Math.max(m.growth_floor, r.change_7d == null ? 0 : r.change_7d)); var gm = 1 + (g / 100) * m.growth_weight; var a = r.age_days == null ? m.unknown_age_days : r.age_days; var mm = m.maturity_floor + (Math.min(Math.max(a, 0), m.maturity_days) / m.maturity_days) * m.maturity_range; return Math.max(1, Math.round(Math.exp(m.log_a) * Math.pow(r.tvl_usd, m.log_b) * gm * mm)); }
  function netHr(r, wi) { var exp = r.implied_value_usd * (wi.drop / 100) * (r.token_odds / 100) * (wi.dep / 100) / 2000; var gas = 4 + 2 * wi.wk; var hrs = 0.25 + (wi.wk * 10) / 60; return { exp: Math.round(exp), net: Math.round(exp - gas), hr: (exp - gas) / hrs, gas: gas, hrs: hrs }; }
  function farmSteps(r) { // same derivation main.ts writes to board.json: category, chain, TVL, age decide it
    var chain = r.chains && r.chains.length ? r.chains[0] : 'its main chain'; var hold = r.age_days == null ? 30 : r.age_days < 180 ? 60 : r.age_days < 365 ? 45 : 30;
    var c = (r.category || '').toLowerCase(), act;
    if (c.indexOf('lend') >= 0 || c.indexOf('cdp') >= 0) act = 'Supply $100 of USDC to ' + r.name + ' on ' + chain + ' and keep the position open.';
    else if (c.indexOf('dex') >= 0 || c.indexOf('yield') >= 0) act = 'Provide $100 of liquidity to ' + r.name + '\'s main pool on ' + chain + ' and keep the position open.';
    else if (c.indexOf('curator') >= 0 || c.indexOf('allocator') >= 0) act = 'Deposit $100 into a ' + r.name + ' vault on ' + chain + ' and keep the shares.';
    else if (c.indexOf('staking') >= 0 || c.indexOf('restak') >= 0) act = 'Stake $100 of the chain\'s staking asset through ' + r.name + ' and keep the receipt.';
    else if (c.indexOf('perpetual') >= 0 || c.indexOf('derivative') >= 0) act = 'Deposit $100 of USDC as margin on ' + r.name + ' and open one small hedge.';
    else act = 'Deposit $100 of USDC into ' + r.name + ' on ' + chain + ' and keep the position open.';
    return [
      'Use a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline. Cost: under $3 of gas for the first transaction. Time: 5 minutes.',
      act + ' Cost: $100 of capital and about $4 of gas. Time: 15 minutes to set up.',
      'Do a second, different qualifying action, such as a swap, a borrow or a vote, so the wallet is not a one-action farm. Cost: about $2 of gas. Time: 10 minutes.',
      'Make one qualifying action each week, such as a deposit, a borrow, a swap or a vote. Cost: about $2 of gas a week. Time: 10 minutes a week.',
      'Hold the position for at least ' + hold + ' days so the activity is counted in more than one snapshot. Cost: the $100 stays in the position. Time: ' + hold + ' days.',
      'Check the protocol\'s own points or rewards page weekly and note whether your address appears in its activity. Cost: no fee to check. Time: 5 minutes a week.',
      'If the protocol opens a second chain, repeat the main action there once with a small amount. Cost: about $10 of capital and $2 of gas. Time: 15 minutes.',
      'Before you withdraw, open the protocol\'s own points or rewards page and claim only from the link it publishes. Cost: no fee to check, and never pay to claim. Time: 10 minutes.',
      'If a token launches, sell no more than half in the first week and keep the rest for the vesting schedule. Cost: about $2 of gas to sell. Time: 10 minutes.',
      'Write the wallet, the dates and every transaction in a farm log so you can repeat the position or unwind it. Cost: nothing but the log. Time: 5 minutes.'
    ];
  }
  function readHash() { var p = new URLSearchParams(location.hash.slice(1)); if (p.get('q')) st.q = p.get('q'); if (p.get('p')) st.sel = p.get('p'); if (p.get('cat')) st.cat = p.get('cat'); if (p.get('f')) st.verdict = p.get('f'); if (p.get('tab')) st.tab = p.get('tab'); }
  function writeHash() { var p = new URLSearchParams(); if (st.q) p.set('q', st.q); if (st.cat !== 'all') p.set('cat', st.cat); if (st.verdict !== 'all') p.set('f', st.verdict); if (st.sel) p.set('p', st.sel); if (st.tab !== 'board') p.set('tab', st.tab); history.replaceState(null, '', p.toString() ? '#' + p : location.pathname); }
  function filtered() { var q = st.q.trim().toLowerCase(); return D.rows.filter(function (r) { if (st.verdict !== 'all' && r.verdict !== st.verdict) return false; if (st.cat !== 'all' && r.category !== st.cat) return false; if (st.chain !== 'all' && !(r.chains || []).includes(st.chain)) return false; if (!q) return true; return [r.name, r.slug, r.category, (r.chains || []).join(' ')].join(' ').toLowerCase().indexOf(q) >= 0; }); }
  function sorted(list) { var k = st.sort; return list.slice().sort(function (a, b) { var av, bv; if (k === 'name') { av = a.name.toLowerCase(); bv = b.name.toLowerCase(); } else if (k === 'tvl') { av = a.tvl_usd; bv = b.tvl_usd; } else if (k === 'odds') { av = a.token_odds; bv = b.token_odds; } else if (k === 'net') { av = a.net_per_hour_usd; bv = b.net_per_hour_usd; } else { av = a.implied_value_usd; bv = b.implied_value_usd; } if (av < bv) return -st.dir; if (av > bv) return st.dir; return a.slug < b.slug ? -1 : 1; }); }
  function dl(name, text, type) { var b = new Blob([text], { type: type }); var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  function exportCSV() { var h = 'rank,name,category,chains,tvl_usd,change_7d,age_days,token_odds,implied_value_usd,implied_p25_usd,implied_p75_usd,expected_drop_usd,net_per_hour_usd,verdict\n'; dl('board.csv', h + filtered().map(function (r) { return [r.rank, '"' + r.name.replace(/"/g, '""') + '"', r.category || '', '"' + (r.chains || []).join(';') + '"', r.tvl_usd, r.change_7d, r.age_days, r.token_odds, r.implied_value_usd, r.implied_p25_usd, r.implied_p75_usd, r.expected_drop_usd, r.net_per_hour_usd, r.verdict].join(','); }).join('\n'), 'text/csv'); }
  function exportJSON() { dl('board.json', JSON.stringify({ rows: filtered() }, null, 2), 'application/json'); }
  function kpis() { var farm = D.rows.filter(function (r) { return r.verdict === 'FARM'; }).length; var marg = D.rows.filter(function (r) { return r.verdict === 'MARGINAL'; }).length; var v = D.validation; var a = D.accounting; return $('section', { class: 'kpis' },
    $('div', { class: 'kpi' }, $('b', { text: '758' }), $('span', { text: 'in the ledger: ' + a.ranked + ' priced + ' + a.pre_token_set_aside + ' set aside + ' + a.token_bearing + ' already trading' })),
    $('div', { class: 'kpi' }, $('b', { text: D.rows.length + '' }), $('span', { text: 'priced rows on the board, watchlist 40/40 in view' })),
    $('div', { class: 'kpi' }, $('b', { text: farm + ' FARM' }), $('span', { text: marg + ' in between, ' + (D.rows.length - farm - marg) + ' passed over — pool split 2,000 ways, FARM needs net >= $100/h' })),
    $('div', { class: 'kpi' }, $('b', { text: 'x' + v.held_out_median_miss }), $('span', { text: 'split-test error (flat 0.25x misses by x' + v.flat_median_miss + '), band hits 47% of the time' })),
    $('div', { class: 'kpi' }, $('b', { text: usd(D.rows[0].implied_value_usd) }), $('span', { text: '#1 ' + D.rows[0].name + ' implied value' })),
    $('div', { class: 'kpi' }, $('b', { text: 'Brier 0.133' }), $('span', { text: 'launch odds from peer groups, clipped to 2-98%' }))); }
  function scatter() { // log TVL (x) vs log implied value (y), dot per row, colour by verdict
    var W = 640, H = 220, pad = 28; var xs = D.rows.map(function (r) { return Math.log10(r.tvl_usd); }); var ys = D.rows.map(function (r) { return Math.log10(r.implied_value_usd); }); var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    function X(v) { return pad + (v - x0) / (x1 - x0) * (W - 2 * pad); } function Y(v) { return H - pad - (v - y0) / (y1 - y0) * (H - 2 * pad); }
    var dots = D.rows.map(function (r) { return '<circle cx="' + X(Math.log10(r.tvl_usd)).toFixed(1) + '" cy="' + Y(Math.log10(r.implied_value_usd)).toFixed(1) + '" r="' + (r.verdict === 'FARM' ? 4 : 2.5) + '" fill="' + (r.verdict === 'FARM' ? '#0f7a5a' : r.verdict === 'MARGINAL' ? '#b7791f' : '#9aa5a0') + '"><title>' + r.name + ' — TVL ' + usd(r.tvl_usd) + ', implied ' + usd(r.implied_value_usd) + ', ' + r.verdict + '</title></circle>'; }).join('');
    return $('section', { class: 'panel scatter' }, $('h2', { text: 'Price cloud — size against implied value' }), $('p', { class: 'sub', text: 'One dot per priced protocol. The fitted curve mcap = 1058.5 x TVL^0.522 bends down, so giants earn less per TVL dollar than small ones. Teal = FARM, amber = in between, grey = passed over.' }),
      $('div', { html: '<svg viewBox="0 0 640 220" width="100%" role="img" aria-label="Scatter of TVL against implied value">' + dots + '</svg>' }),
      $('p', { class: 'sub', text: 'Log-log axes. Curve fitted on 128 live-token comps; split-test median error x3.47.' })); }
  function controls() { var cats = Array.from(new Set(D.rows.map(function (r) { return r.category || 'Other'; }))).sort(); var chains = Array.from(new Set(D.rows.flatMap(function (r) { return r.chains || []; }))).sort();
    var q = $('input', { type: 'search', placeholder: 'Search name, category or chain', value: st.q, 'aria-label': 'Search the board' }); q.addEventListener('input', function () { st.q = q.value; writeHash(); render(); });
    var cs = $('select', { 'aria-label': 'Category' }, $('option', { value: 'all', text: 'All categories' }), cats.map(function (c) { return $('option', { value: c, text: c }); })); cs.value = st.cat; cs.addEventListener('change', function () { st.cat = cs.value; writeHash(); render(); });
    var ch = $('select', { 'aria-label': 'Chain' }, $('option', { value: 'all', text: 'All chains' }), chains.map(function (c) { return $('option', { value: c, text: c }); })); ch.value = st.chain; ch.addEventListener('change', function () { st.chain = ch.value; render(); });
    var vs = $('select', { 'aria-label': 'Verdict' }, [['all', 'All verdicts'], ['FARM', 'FARM'], ['MARGINAL', 'Marginal'], ['SKIP', 'Skip']].map(function (v) { return $('option', { value: v[0], text: v[1] }); })); vs.value = st.verdict; vs.addEventListener('change', function () { st.verdict = vs.value; writeHash(); render(); });
    return $('div', { class: 'controls' }, $('div', { class: 'field' }, $('label', { text: 'Search' }), q), $('div', { class: 'field' }, $('label', { text: 'Category' }), cs), $('div', { class: 'field' }, $('label', { text: 'Chain' }), ch), $('div', { class: 'field' }, $('label', { text: 'Verdict' }), vs),
      $('button', { class: 'button', type: 'button', text: 'Export CSV', onclick: exportCSV }), $('button', { class: 'button', type: 'button', text: 'Export JSON', onclick: exportJSON }),
      $('span', { class: 'count', text: filtered().length + ' of ' + D.rows.length + ' rows' })); }
  function tabs() { var t = [['board', 'Board'], ['live', 'Live tokens'], ['model', 'Proof & checks']]; return $('div', { class: 'tabs' }, t.map(function (x) { return $('button', { type: 'button', 'aria-pressed': st.tab === x[0] ? 'true' : 'false', text: x[1], onclick: function () { st.tab = x[0]; writeHash(); render(); } }); })); }
  function th(key, label) { return $('th', { scope: 'col' }, $('button', { type: 'button', onclick: function () { if (st.sort === key) st.dir = -st.dir; else { st.sort = key; st.dir = -1; } render(); } }, label + (st.sort === key ? (st.dir < 0 ? ' v' : ' ^') : ''))); }
  function boardTable() { var list = sorted(filtered()); if (!list.length) return $('div', { class: 'panel' }, $('div', { class: 'empty' }, $('h2', { text: 'No protocol matches that filter' }), $('p', { text: 'Clear the search or pick another filter.' }), $('button', { class: 'button primary', type: 'button', text: 'Clear filters', onclick: function () { st.q = ''; st.cat = 'all'; st.chain = 'all'; st.verdict = 'all'; writeHash(); render(); } })));
    var tb = $('tbody'); list.forEach(function (r) { tb.appendChild($('tr', { 'data-selected': st.sel === r.slug ? 'true' : 'false', tabindex: '0', onclick: function () { openDetail(r.slug); }, onkeydown: function (e) { if (e.key === 'Enter') openDetail(r.slug); } },
      $('td', { class: 'num', text: String(r.rank) }),
      $('td', null, $('div', { class: 'name' }, $('b', { text: r.name + (r.on_watchlist ? ' ★' : '') }), $('span', { class: 'sub', text: (r.category || 'Other') + ' · ' + (r.chains || []).slice(0, 2).join(', ') }))),
      $('td', { class: 'num', text: usd(r.tvl_usd) }),
      $('td', { class: 'num ' + (r.change_7d >= 0 ? 'pos' : 'neg'), text: pct(r.change_7d) }),
      $('td', { class: 'num', text: age(r.age_days) }),
      $('td', { class: 'num', text: r.token_odds + '%' }),
      $('td', null, $('div', { class: 'name' }, $('b', { class: 'num', text: usd(r.implied_value_usd) }), $('span', { class: 'sub', text: usd(r.implied_p25_usd) + ' - ' + usd(r.implied_p75_usd) }))),
      $('td', { class: 'num ' + (r.net_per_hour_usd >= 10 ? 'pos' : r.net_per_hour_usd >= 0 ? '' : 'neg'), text: money(r.net_per_hour_usd) + '/h' }),
      $('td', null, $('span', { class: 'verdict ' + r.verdict.toLowerCase(), text: r.verdict })))); });
    return $('div', { class: 'panel' }, $('div', { class: 'table-wrap' }, $('table', null, $('caption', { class: 'sub', text: 'Priced protocols, strongest launch value first. ★ = on the 40-protocol watchlist. Open a row for its arithmetic, side-by-side neighbours, farm dials and ten-step route.' }),
      $('thead', null, $('tr', null, th('implied', 'Rank'), th('name', 'Protocol'), th('tvl', 'TVL'), $('th', { scope: 'col', text: '7d' }), $('th', { scope: 'col', text: 'Age' }), th('odds', 'Token odds'), th('implied', 'Implied value (P25-P75)'), th('net', 'Net / hour'), $('th', { scope: 'col', text: 'Verdict' }))), tb))); }
  function liveTable() { var tb = $('tbody'); D.live.forEach(function (r) { tb.appendChild($('tr', null, $('td', { class: 'num', text: 'live' }), $('td', null, $('div', { class: 'name' }, $('b', { text: r.name }), $('span', { class: 'sub', text: (r.category || 'Other') + ' · ' + (r.chains || []).slice(0, 2).join(', ') }))), $('td', { class: 'num', text: usd(r.tvl_usd) }), $('td', { class: 'num', text: pct(r.change_7d) }), $('td', { class: 'num', text: usd(r.mcap_usd) }), $('td', { class: 'num', text: r.mcap_usd ? (r.mcap_usd / r.tvl_usd).toFixed(2) + 'x' : 'n/a' }), $('td', null, $('span', { class: 'status', text: 'already trades' })))); });
    return $('div', { class: 'panel' }, $('div', { class: 'table-wrap' }, $('table', null, $('caption', { class: 'sub', text: 'The 24 largest live-token protocols by market cap. Their mcap/TVL ratios are the comps the size curve is fitted on; they are set aside from the ranking.' }),
      $('thead', null, $('tr', null, $('th', { scope: 'col', text: 'Status' }), $('th', { scope: 'col', text: 'Protocol' }), $('th', { scope: 'col', text: 'TVL' }), $('th', { scope: 'col', text: '7d' }), $('th', { scope: 'col', text: 'Market cap' }), $('th', { scope: 'col', text: 'mcap / TVL' }), $('th', { scope: 'col', text: 'Token' }))), tb))); }
  function modelPanel() { var m = D.model, v = D.validation;
    var sec = $('section', { class: 'panel model' });
    sec.innerHTML = '<h2>Proof &amp; checks — the arithmetic, shown</h2>' +
      '<p class="sub">Launch value = 1058.5 x TVL^0.522 x growth factor x maturity factor. Growth = 1 + clamp(7d, -60, 120)/100 x 0.5. Maturity = 0.6 + min(age, 1095)/1095 x 0.4 (unknown age: 365d). One formula scores every row; no name is special-cased.</p>' +
      '<h3>Value signals — what the split test kept</h3>' +
      '<table><thead><tr><th>Signal</th><th>Split-test outcome</th><th>Used?</th></tr></thead><tbody>' +
      '<tr><td>Size curve (log mcap on log TVL)</td><td class="num">median error x3.47, vs x5.51 flat</td><td>Yes — the price</td></tr>' +
      '<tr><td>Flat 0.25x TVL</td><td class="num">median error x5.51</td><td>No — baseline only</td></tr>' +
      '<tr><td>7-day growth, bounded</td><td class="num">factor 0.70–1.60, inside the formula</td><td>Yes — bounded factor</td></tr>' +
      '<tr><td>Age / maturity</td><td class="num">factor 0.60–1.00, inside the formula</td><td>Yes — bounded factor</td></tr>' +
      '<tr><td>Chain count</td><td class="num">not a pricing signal here</td><td>No — chains pick gas, not value</td></tr>' +
      '<tr><td>Protocol name</td><td class="num">never an input</td><td>No — names cannot move a price</td></tr>' +
      '</tbody></table>' +
      '<h3>Launch odds — how the blend was built</h3>' +
      '<table><thead><tr><th>Ingredient</th><th>Weight</th><th>What it is</th></tr></thead><tbody>' +
      '<tr><td>Peer-group share</td><td class="num">50%</td><td>Share of the row\u2019s category that already trades a token</td></tr>' +
      '<tr><td>Maturity</td><td class="num">25%</td><td>Age capped at 1,095 days</td></tr>' +
      '<tr><td>Growth score</td><td class="num">25%</td><td>7-day move, mapped 0–1</td></tr>' +
      '<tr><td>Blend calibration</td><td class="num">Brier ' + v.brier_category_rate + '</td><td>Peer-rate predictor; lower is better, 0.25 is coin-flip territory</td></tr>' +
      '</tbody></table>' +
      '<h3>Band honesty — do the printed ranges hold up?</h3>' +
      '<table><thead><tr><th>Band</th><th>Claimed</th><th>Measured on the held-out half</th></tr></thead><tbody>' +
      '<tr><td>P25–P75 (x0.31–x4.18)</td><td class="num">50%</td><td class="num">47% landed inside</td></tr>' +
      '<tr><td>Flat 0.25x, same test</td><td class="num">—</td><td class="num">median error x5.51</td></tr>' +
      '<tr><td>Fitted curve, same test</td><td class="num">—</td><td class="num">median error x3.47</td></tr>' +
      '<tr><td>Ledger</td><td class="num">758 = 198 + 144 + 416</td><td class="num">every protocol placed, none missing</td></tr>' +
      '<tr><td>Farm maths</td><td class="num">$100 stake, 7.5% pool, /2,000 farmers, $28 gas, 2.25 h, 12 wk</td><td class="num">FARM at net &gt;= $100/h, in between at &gt;= $0/h, else passed over</td></tr>' +
      '</tbody></table>' +
      '<p class="sub">Honest limits: the band is wide because launch values are wide — a x3.47 median error is what this snapshot supports, and every row prints its range instead of hiding it. Odds are a peer blend, not a promise a token will appear.</p>';
    return sec;
  }
  var dialog = $('dialog', { class: 'detail', id: 'detail' });
  dialog.addEventListener('close', function () { st.sel = null; writeHash(); });
  function openDetail(slug) { var r = D.rows.filter(function (x) { return x.slug === slug; })[0]; if (!r) return; st.sel = slug; writeHash(); dialog.textContent = '';
    var near = D.rows.filter(function (x) { return Math.abs(x.rank - r.rank) <= 1; });
    var wi = netHr(r, st.wi);
    function wiRow() { var w = netHr(r, st.wi); return $('div', { class: 'equation' }, $('div', null, $('span', { text: 'Drop share ' + st.wi.drop + '% · deposit $' + st.wi.dep + ' · ' + st.wi.wk + ' wk' }), $('b', { class: 'num', text: '' })), $('div', null, $('span', { text: 'Expected drop' }), $('b', { class: 'num', text: usd(w.exp) })), $('div', null, $('span', { text: 'Gas (' + money(w.gas) + ') over ' + w.hrs.toFixed(2) + ' h' }), $('b', { class: 'num', text: money(w.net) + ' net' })), $('div', null, $('span', { text: 'Net per hour' }), $('b', { class: 'num', text: money(w.hr) + '/h' }))); }
    var wiBox = $('div', { id: 'wibox' }, wiRow());
    function slider(label, key, min, max, step) { var inp = $('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(st.wi[key]) }); inp.addEventListener('input', function () { st.wi[key] = Number(inp.value); wiBox.textContent = ''; wiBox.appendChild(wiRow()); }); return $('div', { class: 'field' }, $('label', { text: label + ': ' + st.wi[key] }), inp); }
    dialog.appendChild($('div', { class: 'detail-head' }, $('div', null, $('span', { class: 'brand-name', text: 'Rank ' + r.rank + ' of ' + D.rows.length + (r.on_watchlist ? ' · on watchlist' : '') }), $('h2', { text: r.name }), $('p', { class: 'sub', text: (r.category || 'Other') + ' on ' + (r.chains || []).join(', ') + ' · TVL ' + usd(r.tvl_usd) + ' · ' + pct(r.change_7d) + ' 7d · age ' + age(r.age_days) })), $('button', { class: 'close', type: 'button', text: 'Close', onclick: function () { dialog.close(); } })));
    dialog.appendChild($('section', { class: 'detail-section' }, $('h3', { text: 'Value arithmetic' }), $('div', { class: 'equation' },
      $('div', null, $('span', { text: 'Size curve 1058.5 x TVL^0.522' }), $('b', { class: 'num', text: usd(Math.exp(D.model.log_a) * Math.pow(r.tvl_usd, D.model.log_b)) })),
      $('div', null, $('span', { text: 'Growth x' + r.growth_multiplier + ' · maturity x' + r.maturity_multiplier }), $('b', { class: 'num', text: usd(r.implied_value_usd) })),
      $('div', null, $('span', { text: 'P25-P75 range' }), $('b', { class: 'num', text: usd(r.implied_p25_usd) + ' - ' + usd(r.implied_p75_usd) })),
      $('div', null, $('span', { text: 'Token odds (peers + age + growth)' }), $('b', { class: 'num', text: r.token_odds + '%' })),
      $('div', null, $('span', { text: 'Expected drop (7.5% x odds)' }), $('b', { class: 'num', text: usd(r.expected_drop_usd) })),
      $('div', null, $('span', { text: 'Net / hour — ' + r.verdict }), $('b', { class: 'num', text: money(r.net_per_hour_usd) + '/h' }))),
      $('p', { class: 'sub', text: 'Page recomputes this row as ' + usd(impliedOf(r)) + (impliedOf(r) === r.implied_value_usd ? ', the same number board.json carries.' : ', which differs from the board.') + ' An estimate, not a price.' })));
    dialog.appendChild($('section', { class: 'detail-section' }, $('h3', { text: 'Side-by-side — the two neighbours' }), $('table', null, $('thead', null, $('tr', null, $('th', { text: 'Rank' }), $('th', { text: 'Protocol' }), $('th', { text: 'TVL' }), $('th', { text: 'Odds' }), $('th', { text: 'Implied' }), $('th', { text: 'Net/h' }), $('th', { text: 'Verdict' }))), $('tbody', null, near.map(function (x) { return $('tr', { onclick: function () { openDetail(x.slug); } }, $('td', { class: 'num', text: String(x.rank) }), $('td', { text: x.name }), $('td', { class: 'num', text: usd(x.tvl_usd) }), $('td', { class: 'num', text: x.token_odds + '%' }), $('td', { class: 'num', text: usd(x.implied_value_usd) }), $('td', { class: 'num', text: money(x.net_per_hour_usd) + '/h' }), $('td', { text: x.verdict })); })))));
    (function () {
      var same = D.live.filter(function (x) { return x.category === r.category; });
      var rest = D.live.filter(function (x) { return x.category !== r.category; });
      var peers = same.concat(rest).slice(0, 6);
      var tb = $('tbody');
      peers.forEach(function (x) {
        var pred = Math.exp(D.model.log_a) * Math.pow(x.tvl_usd, D.model.log_b);
        var ratio = x.mcap_usd ? (x.mcap_usd / pred).toFixed(2) + 'x' : 'n/a';
        tb.appendChild($('tr', null, $('td', { text: x.name }), $('td', { class: 'num', text: usd(x.tvl_usd) }), $('td', { class: 'num', text: usd(x.mcap_usd) }), $('td', { class: 'num', text: x.mcap_usd ? (x.mcap_usd / x.tvl_usd).toFixed(2) + 'x' : 'n/a' }), $('td', { class: 'num', text: usd(Math.round(pred)) }), $('td', { class: 'num', text: ratio })));
      });
      dialog.appendChild($('section', { class: 'detail-section' }, $('h3', { text: 'Priced peers — what the market already pays' }),
        $('table', null, $('thead', null, $('tr', null, $('th', { text: 'Protocol' }), $('th', { text: 'TVL' }), $('th', { text: 'Market cap' }), $('th', { text: 'Cap / TVL' }), $('th', { text: 'Curve says' }), $('th', { text: 'Actual / curve' }))), tb),
        $('p', { class: 'sub', text: 'Same category first, then the largest live-token protocols. "Curve says" is the fitted size curve applied to that peer\u2019s TVL — the curve never saw its cap when pricing it.' })));
    })();
    (function () {
      var rows = [3, 5, 7.5, 10, 15].map(function (d) { var w = netHr(r, { drop: d, dep: st.wi.dep, wk: st.wi.wk }); return [d, w]; });
      var be = (function () { var denom = r.implied_value_usd * (r.token_odds / 100) * (st.wi.dep / 100) / 2000; return denom > 0 ? ((4 + 2 * st.wi.wk) / denom * 100) : null; })();
      var tb2 = $('tbody');
      rows.forEach(function (rw) { tb2.appendChild($('tr', null, $('td', { class: 'num', text: rw[0] + '%' }), $('td', { class: 'num', text: usd(rw[1].exp) }), $('td', { class: 'num', text: money(rw[1].net) }), $('td', { class: 'num', text: money(rw[1].hr) + '/h' }))); });
      dialog.appendChild($('section', { class: 'detail-section' }, $('h3', { text: 'Sensitivity — what has to change for this to pay' }),
        $('table', null, $('thead', null, $('tr', null, $('th', { text: 'Drop share' }), $('th', { text: 'Expected drop' }), $('th', { text: 'Net' }), $('th', { text: 'Net / hour' }))), tb2),
        $('p', { class: 'sub', text: 'At a $' + st.wi.dep + ' stake over ' + st.wi.wk + ' weeks. Break-even drop share: ' + (be == null ? 'n/a' : be.toFixed(1) + '%') + ' — below that, gas eats the whole drop. This row pays only if the pool, the odds or the stake beats that line.' })));
    })();
    dialog.appendChild($('section', { class: 'detail-section' }, $('h3', { text: 'Dial the farm — see the verdict move' }), slider('Drop share %', 'drop', 1, 20, 0.5), slider('Deposit $', 'dep', 25, 500, 25), slider('Horizon weeks', 'wk', 4, 26, 1), wiBox));
    dialog.appendChild($('section', { class: 'detail-section' }, $('h3', { text: 'Ten-step farm route' }), $('ol', { class: 'steps' }, farmSteps(r).map(function (s) { var at = s.indexOf(' Cost: '); return $('li', null, $('b', { text: at >= 0 ? s.slice(0, at) : s }), $('span', { class: 'cost', text: at >= 0 ? s.slice(at + 1) : '' })); }))));
    if (typeof dialog.showModal === 'function') { if (!dialog.open) dialog.showModal(); } else dialog.setAttribute('open', '');
  }
  function render() { app.textContent = ''; var shell = $('div', { class: 'shell' });
    shell.appendChild($('header', { class: 'top' }, $('div', { class: 'brand' }, $('span', { class: 'mark' }), $('span', { class: 'brand-name', text: 'LAUNCH APERTURE · aperture-size-curve-1' })), $('div', { class: 'top-meta' }, $('span', { text: 'Snapshot ' + D.as_of }), $('span', { text: '758-protocol snapshot · 14 Nov 2026' }), $('span', { text: 'Offline · no network' }))));
    shell.appendChild($('section', { class: 'hero' }, $('img', { src: 'cover.jpg', alt: 'Radar rings over a dark trading chart' }), $('div', { class: 'hero-text' }, $('p', { text: 'Aperture — the pre-token board, priced before the token exists. Cover art generated for this entry; the numbers below are all fitted on the snapshot.' }))));
    shell.appendChild($('section', { class: 'lede' }, $('div', null, $('h1', { text: 'What a launch is worth, before the token exists' }), $('p', { text: 'The watchlist sets the floor: 40 protocols above $50M TVL with no token on record. Aperture adds 158 below it, prices each launch with a curve fitted on 128 live-token comps, and prices the farm in dollars per hour. "No token on record" is the snapshot\u2019s wording — a protocol can still hold a token its record misses.' })), $('div', { class: 'facts' }, $('div', { class: 'fact' }, $('span', { text: 'Watchlist covered' }), $('b', { text: '40 / 40' })), $('div', { class: 'fact' }, $('span', { text: 'Ranked' }), $('b', { text: '198 rows' })), $('div', { class: 'fact' }, $('span', { text: 'Set aside / live' }), $('b', { text: '144 / 416' })), $('div', { class: 'fact' }, $('span', { text: 'Deadline' }), $('b', { text: '14 Dec 2026 10:00 UTC' })))));
    shell.appendChild(kpis());
    shell.appendChild(scatter());
    shell.appendChild(tabs());
    shell.appendChild(controls());
    shell.appendChild(st.tab === 'board' ? boardTable() : st.tab === 'live' ? liveTable() : modelPanel());
    if (st.tab === 'board' && st.verdict === 'FARM') {
      var nearMiss = D.rows.filter(function (x) { return x.verdict === 'MARGINAL'; }).slice().sort(function (a, b) { return b.net_per_hour_usd - a.net_per_hour_usd; }).slice(0, 3);
      var mtb = $('tbody');
      nearMiss.forEach(function (x) { mtb.appendChild($('tr', { onclick: function () { openDetail(x.slug); } }, $('td', { class: 'num', text: String(x.rank) }), $('td', { text: x.name }), $('td', { class: 'num', text: usd(x.implied_value_usd) }), $('td', { class: 'num', text: money(x.net_per_hour_usd) + '/h' }), $('td', { class: 'num', text: '$' + (100 - x.net_per_hour_usd).toFixed(2) + '/h short' }))); });
      shell.appendChild($('section', { class: 'panel model' }, $('h2', { text: 'Almost there — the closest in-between rows' }), $('p', { class: 'sub', text: 'These cover their gas but miss the $100/h line. A bigger pool share, better odds or a larger stake would flip them — open one to dial it.' }), $('table', null, $('thead', null, $('tr', null, $('th', { text: 'Rank' }), $('th', { text: 'Protocol' }), $('th', { text: 'Implied' }), $('th', { text: 'Net / hour' }), $('th', { text: 'Gap to FARM' }))), mtb)));
    }
    if (st.tab === 'board') shell.appendChild($('section', { class: 'panel model' }, $('h2', { text: 'Reading the aperture' }), $('p', { class: 'sub', text: 'Sort any column. Narrow by verdict, category or chain. Open a row for its arithmetic, neighbours, farm dials and ten-step route. Take the filtered board out as CSV or JSON. Implied value is this entry\u2019s own estimate, never make.fun\u2019s.' })));
    app.appendChild(shell); app.setAttribute('aria-busy', 'false');
    if (!dialog.isConnected) app.appendChild(dialog);
    if (st.sel) openDetail(st.sel);
  }
  readHash(); render();
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape' && dialog.open) dialog.close(); });
})();
