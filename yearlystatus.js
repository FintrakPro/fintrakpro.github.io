/* FinTrak Pro - Yearly Status Report (January to December). Adds a Monthly / Yearly switch to the Report tab.
   The monthly report is left exactly as it was. Loaded after yearly.js. */
(function () {
  var MN = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var RMODE = 'monthly';
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var tot = function (o) { return Object.keys(o).reduce(function (a, k) { return a + o[k]; }, 0); };
  var pc = function (v) { return isFinite(v) ? v.toFixed(1) + '%' : 'n/a'; };
  var sumTx = function (f) { return S.tx.filter(f).reduce(function (a, x) { return a + (+x.amount || 0); }, 0); };
  var asAt = function (d) { var k = S.tx; S.tx = k.filter(function (x) { return x.date <= d; }); var r = { b: balances(), d: debts() }; S.tx = k; return r; };
  var hasUpd = function (d) { return S.tx.some(function (x) { return x.type === 'MONTHLY UPDATE' && x.date <= d; }); };
  var peso = function (n) { return PHP(Math.round(n)); };
  var tbl = function (heads, rows, foot) {
    return '<div class="tw"><table><tr>' + heads.map(function (c, i) { return '<th' + (i ? ' class="n"' : '') + '>' + c + '</th>'; }).join('') + '</tr>' +
      rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td' + (i ? ' class="n"' : '') + '>' + c + '</td>'; }).join('') + '</tr>'; }).join('') +
      (foot ? '<tr>' + foot.map(function (c, i) { return '<th' + (i ? ' class="n"' : '') + '>' + c + '</th>'; }).join('') + '</tr>' : '') + '</table></div>';
  };
  var bx = function (k, v) { return '<div class="bx"><span>' + k + '</span><b>' + v + '</b></div>'; };
  var tag = function (t) {
    var c = t === 'Good' ? '#15803d' : t === 'Fair' ? '#b45309' : '#b91c1c', b = t === 'Good' ? '#dcfce7' : t === 'Fair' ? '#fef3c7' : '#fee2e2';
    return '<span style="display:inline-block;padding:1px 9px;border-radius:99px;font-size:11px;font-weight:700;background:' + b + ';color:' + c + '">' + t + '</span>';
  };
  var card = function (title, items, color) {
    return '<div style="border:1px solid #e3e8f2;border-left:5px solid ' + color + ';border-radius:10px;padding:10px 14px;margin:6px 0;background:#fff"><b>' + title + '</b><ul style="margin:6px 0 0;padding-left:18px">' +
      items.map(function (x) { return '<li style="margin:4px 0">' + x + '</li>'; }).join('') + '</ul></div>';
  };

  function build() {
    var y = +mon.slice(0, 4), py = y - 1, today = new Date().toISOString().slice(0, 10);
    var rows = [], T = { inc: 0, exp: 0, add: 0 }, ycat = {}, catM = {};
    for (var i = 1; i <= 12; i++) {
      var k = y + '-' + pad(i), s = stats(k), has = S.tx.some(function (x) { return x.date.startsWith(k); });
      var add = sumTx(function (x) { return x.type === 'CREDIT/ LOAN' && x.date.startsWith(k); });
      var net = s.inc - s.exp, rate = s.inc ? net / s.inc * 100 : NaN;
      var st = !has ? '' : (net < 0 || rate < 2) ? 'Poor' : rate >= 12 ? 'Good' : 'Fair';
      if (st === 'Good' && add > net) st = 'Fair';
      rows.push({ i: i, k: k, inc: s.inc, exp: s.exp, net: net, rate: rate, add: add, has: has, st: st, debt: hasUpd(k + '-31') ? tot(asAt(k + '-31').d) : null });
      T.inc += s.inc; T.exp += s.exp; T.add += add;
      Object.keys(s.cat).forEach(function (c) { ycat[c] = (ycat[c] || 0) + s.cat[c]; (catM[c] = catM[c] || {})[i] = s.cat[c]; });
    }
    var act = rows.filter(function (r) { return r.has; }), n = act.length;
    if (!n) return { empty: true, y: y };
    var net = T.inc - T.exp, rate = T.inc ? net / T.inc * 100 : NaN;
    var saved = act.filter(function (r) { return r.net > 0; }), short = act.filter(function (r) { return r.net < 0; });
    var pick = function (a, f, hi) { return a.reduce(function (b, r) { return b === null || (hi ? f(r) > f(b) : f(r) < f(b)) ? r : b; }, null); };
    var byRate = act.filter(function (r) { return isFinite(r.rate); }).sort(function (a, b) { return b.rate - a.rate; });
    var a0 = asAt(py + '-12-31'), a1 = asAt(y + '-12-31'), accs = Object.keys(S.cfg.accounts);
    var d0 = hasUpd(py + '-12-31') ? tot(a0.d) : null, d1 = tot(a1.d);
    var cash0 = accs.reduce(function (a, x) { return a + (a0.b[x] || 0); }, 0), cash1 = accs.reduce(function (a, x) { return a + (a1.b[x] || 0); }, 0);
    var fn = function (b) { var f = {}; accs.forEach(function (x) { var t = S.cfg.accounts[x]; f[t] = (f[t] || 0) + (b[x] || 0); }); return f; };
    var f0 = fn(a0.b), f1 = fn(a1.b), fk = Object.keys(S.goals);
    var cats = Object.keys(ycat).map(function (c) { return [c, ycat[c]]; }).sort(function (a, b) { return b[1] - a[1]; }), ctot = cats.reduce(function (a, c) { return a + c[1]; }, 0);
    var top = cats[0], topShare = top && ctot ? top[1] / ctot * 100 : 0, h1 = 0, h2 = 0;
    if (top) for (var q = 1; q <= 12; q++) { var v = (catM[top[0]] || {})[q] || 0; if (q <= 6) h1 += v; else h2 += v; }
    var dates = {}; S.tx.forEach(function (x) { if (x.date.startsWith(String(y))) dates[x.date] = 1; });
    var daysYear = (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)) ? 366 : 365;
    var elapsed = String(y) === today.slice(0, 4) ? Math.max(1, Math.round((new Date(today) - new Date(y + '-01-01')) / 864e5) + 1) : daysYear;
    var logPct = Math.min(100, Object.keys(dates).length / elapsed * 100);
    var avgInc = T.inc / n, avgExp = T.exp / n;
    var growth = d0 ? (d1 - d0) / d0 * 100 : NaN;
    var rating = rate >= 20 ? 'Good' : rate >= 10 ? 'Fair' : 'Poor';
    if (rating !== 'Poor' && d0 && d1 > d0 * 1.25) rating = rating === 'Good' ? 'Fair' : 'Poor';

    var good = [], bad = [];
    if (saved.length) good.push('You saved money in <b>' + saved.length + ' of ' + n + ' month' + (n > 1 ? 's' : '') + '</b>' + (short.length ? '; the shortfall ' + (short.length > 1 ? 'months were ' : 'month was ') + short.map(function (r) { return MN[r.i - 1]; }).join(', ') + '.' : ' — no month was spent above income.'));
    if (byRate.length && byRate[0].rate > 0) good.push('Best month' + (byRate.length > 1 && byRate[1].rate > 0 ? 's were <b>' + MN[byRate[0].i - 1] + ' (' + pc(byRate[0].rate) + ')</b> and <b>' + MN[byRate[1].i - 1] + ' (' + pc(byRate[1].rate) + ')</b>.' : ' was <b>' + MN[byRate[0].i - 1] + ' (' + pc(byRate[0].rate) + ')</b>.') + ' Study what you did differently in those months and repeat it.');
    if (net > 0) good.push('You earned more than you spent over the year: net saved <b>' + peso(net) + '</b> (' + pc(rate) + ' of income).');
    if (logPct >= 80) good.push('You recorded transactions on <b>' + Object.keys(dates).length + ' of ' + elapsed + ' days</b> (' + Math.round(logPct) + '%), so the numbers are reliable.');
    fk.forEach(function (f) { var g = S.goals[f], a = f0[f] || 0, b = f1[f] || 0; if (g && b >= g) good.push(esc(f) + ' reached its goal of ' + peso(g) + '.'); else if (b > a + 0.5) good.push(esc(f) + ' grew from ' + peso(a) + ' to <b>' + peso(b) + '</b>' + (g ? ' (' + pc(b / g * 100) + ' of the goal)' : '') + '.'); });
    if (d0 != null && d1 < d0) good.push('Outstanding credit went down from ' + peso(d0) + ' to <b>' + peso(d1) + '</b>.');
    if (!good.length) good.push('You kept records for ' + n + ' month' + (n > 1 ? 's' : '') + ' — a solid base for next year.');

    if (short.length) { var w = pick(short, function (r) { return r.net; }, false); bad.push('<b>' + MN[w.i - 1] + '</b> was the biggest shortfall: spending ' + peso(w.exp) + ' was ' + peso(-w.net) + ' above income' + (w.add ? ', and ' + peso(w.add) + ' of new credit was taken' : '') + '.'); }
    if (T.add > 0) bad.push('<b>' + peso(T.add) + '</b> of new credit was taken during the year' + (d0 != null ? '; outstanding credit moved from ' + peso(d0) + ' to <b>' + peso(d1) + '</b>' + (isFinite(growth) ? ' (' + (growth >= 0 ? '+' : '') + growth.toFixed(0) + '%)' : '') : '; outstanding credit is now <b>' + peso(d1) + '</b>') + '.');
    var cm = act.filter(function (r) { return r.add > 0 && r.add >= r.net && r.net > 0; });
    if (cm.length) bad.push('In ' + cm.map(function (r) { return MN[r.i - 1]; }).join(', ') + ' savings looked positive only because new credit came in, so it was not a real surplus.');
    if (top && topShare >= 30) bad.push('<b>' + esc(top[0]) + '</b> was ' + pc(topShare) + ' of all spending (' + peso(top[1]) + ')' + (h2 > h1 * 1.1 && h1 > 0 ? ' and was higher in the second half of the year (' + peso(h2) + ' vs ' + peso(h1) + ').' : '.'));
    if (isFinite(rate) && rate < 20) bad.push('The yearly savings rate of <b>' + pc(rate) + '</b> is below the 20% benchmark.');
    if (logPct < 70) bad.push('Transactions were recorded on only ' + Math.round(logPct) + '% of days, so some spending may be missing from this report.');
    fk.forEach(function (f) { var g = S.goals[f], b = f1[f] || 0; if (g && b / g < 0.5) bad.push(esc(f) + ' is only ' + pc(Math.max(0, b) / g * 100) + ' of its goal (' + peso(Math.max(0, b)) + ' of ' + peso(g) + ').'); });
    if (!bad.length) bad.push('No major problems were found in this year\'s records. Keep the same discipline.');

    var imp = [], spend = [], cred = [], sav = [], hab = [];
    if (top) spend.push('Set a monthly limit for ' + esc(top[0]) + ' of about <b>' + peso(top[1] / n * 0.9) + '</b> (10% below this year\'s average).');
    spend.push('Review your 5 biggest expenses each month before paying them.');
    if (short.length) spend.push('Keep monthly spending under average income of ' + peso(avgInc) + '.');
    if (T.add > 0 || d1 > 0) { cred.push('Avoid new credit until outstanding credit is below <b>' + peso(d1 * 0.65) + '</b>.'); cred.push('Pay more than the minimum on the highest-interest balance first.'); cred.push('Pay every SOA on or before its due date.'); }
    else cred.push('You have no outstanding credit — keep it that way.');
    sav.push('Pay yourself first: move <b>' + peso(avgInc * 0.1) + '</b> (10% of average income) to savings on payday.');
    fk.forEach(function (f) { var g = S.goals[f], b = f1[f] || 0; if (g && b < g && sav.length < 3) sav.push('Top up ' + esc(f) + ' toward its ' + peso(g) + ' goal.'); });
    hab.push('Record every transaction daily — aim for 95% of days.'); hab.push('Read the monthly report on the 1st and compare with your limits.');
    imp.push(['Spending', spend], ['Credit and loans', cred], ['Savings and funds', sav], ['Habits', hab]);

    var tr = Math.min(20, Math.max(10, Math.ceil((isFinite(rate) ? rate : 0) + 5)));
    var yrInc = avgInc * 12;
    var targets = [
      ['Savings rate', pc(rate), tr + '%' + (tr < 20 ? ' (stretch: 20%)' : ''), 'Move toward the 20% benchmark'],
      ['Net saved', peso(net), peso(yrInc * tr / 100), tr + '% of expected income'],
      ['Outstanding credit (Dec 31)', peso(d1), d1 > 0 ? peso(d1 * 0.65) + ' or less' : 'Stay at ' + peso(0), 'Cut interest cost'],
      ['New credit taken', peso(T.add), T.add > 0 ? peso(T.add * 0.3) + ' or less' : peso(0), 'Stop using credit as income'],
      ['Months with a shortfall', String(short.length), '0', 'Spend within income every month'],
      ['Days recorded', Math.round(logPct) + '%', '95%', 'Better data, better advice']
    ];
    var chk = ['January: review this report, then set a monthly limit for each big category.', 'Every month: compare spending with your limits by the 15th.'];
    if (d1 > 0) chk.push('March, June, September: check outstanding credit against the ' + peso(d1 * 0.65) + ' target.');
    short.forEach(function (r) { chk.push('Before ' + MN[r.i - 1] + ': plan for the extra costs that caused this year\'s shortfall, so no credit is needed.'); });
    if (cm.length) chk.push('Before ' + MN[cm[0].i - 1] + ': set money aside in advance so new credit is not needed.');
    chk.push('After any big life change: update fund goals and the account list in Settings.');
    return { y: y, py: py, rows: rows, T: T, net: net, rate: rate, d0: d0, d1: d1, cash0: cash0, cash1: cash1, f0: f0, f1: f1, fk: fk, cats: cats, ctot: ctot, good: good, bad: bad, imp: imp, targets: targets, chk: chk, rating: rating, n: n, logPct: logPct, short: short };
  }

  function html(R) {
    var y = R.y, nm = (typeof ACC !== 'undefined' && ACC.name) || 'Account holder', today = new Date().toISOString().slice(0, 10);
    var logo = typeof LOGO !== 'undefined' ? '<img src="' + LOGO + '" alt="FinTrak Pro" style="width:64px;height:64px;border-radius:14px;object-fit:cover;flex:none">' : '';
    var head = '<div class="tp"><div style="display:flex;gap:12px;align-items:center">' + logo + '<div><h1>FINTRAK PRO</h1><div>Yearly Status Report ' + y + '</div></div></div><div style="text-align:right"><b>' + esc(nm) + '</b><br>Period: ' + y + '-01-01 to ' + y + '-12-31<br>Generated: ' + today + ' · Ref: FT-' + y + '-YEAR</div></div>';
    if (R.empty) return '<div class="rpt" id="rptdoc">' + head + '<h2>No records for ' + y + '</h2><div class="k">Add transactions for ' + y + ' in Daily Log, or choose another month at the top to switch year.</div></div>';
    var sm = '<div class="sm">' + bx('TOTAL INCOME', PHP(R.T.inc)) + bx('TOTAL EXPENSES', PHP(R.T.exp)) + bx('NET SAVED', '<span style="font-size:inherit;color:' + (R.net < 0 ? '#b91c1c' : '#15803d') + '">' + PHP(R.net) + '</span>') + bx('SAVINGS RATE', pc(R.rate)) + bx('NEW CREDIT TAKEN', PHP(R.T.add)) + bx('CREDIT OWED NOW', PHP(R.d1)) + bx('YEAR RATING', tag(R.rating)) + '</div>';
    var mx = Math.max(1, Math.max.apply(null, R.rows.map(function (r) { return Math.max(r.inc, r.exp); })));
    var chart = '<div style="display:flex;align-items:flex-end;gap:5px;height:120px;background:#fff;border:1px solid #e3e8f2;border-radius:10px;padding:10px">' + R.rows.map(function (r) {
      return '<div style="flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;font-size:10px;color:#6b7690"><div style="display:flex;align-items:flex-end;gap:2px;width:100%;height:92%"><i style="flex:1;background:#14b8a6;height:' + (r.inc / mx * 100) + '%;border-radius:3px 3px 0 0"></i><i style="flex:1;background:#f43f5e;height:' + (r.exp / mx * 100) + '%;border-radius:3px 3px 0 0"></i></div>' + MN[r.i - 1].slice(0, 3) + '</div>';
    }).join('') + '</div><div class="k" style="margin:4px 2px 8px">Teal = income, red = expenses</div>';
    var mrows = R.rows.map(function (r) {
      return [MN[r.i - 1], r.has ? PHP(r.inc) : '-', r.has ? PHP(r.exp) : '-', r.has ? '<span style="color:' + (r.net < 0 ? '#b91c1c' : '#15803d') + '">' + PHP(r.net) + '</span>' : '-', r.has ? pc(r.rate) : '-', r.has ? PHP(r.add) : '-', r.debt == null ? '-' : PHP(r.debt), r.has ? tag(r.st) : '-'];
    });
    var h = head +
      '<h2>1 · YEAR AT A GLANCE</h2>' + sm +
      '<h2>2 · JANUARY TO DECEMBER, MONTH BY MONTH</h2>' + chart +
      tbl(['Month', 'Income', 'Expenses', 'Net', 'Savings rate', 'New credit', 'Credit owed', 'Status'], mrows, ['TOTAL', PHP(R.T.inc), PHP(R.T.exp), PHP(R.net), pc(R.rate), PHP(R.T.add), PHP(R.d1), '']) +
      '<h2>3 · WHAT WENT GOOD</h2>' + card('Keep doing these', R.good, '#15803d') +
      '<h2>4 · WHAT WENT WRONG</h2>' + card('Problems the numbers show', R.bad, '#b91c1c') +
      '<h2>5 · WHAT TO IMPROVE</h2>' + R.imp.map(function (g) { return card(g[0], g[1], '#b45309'); }).join('') +
      '<h2>6 · WHERE THE MONEY WENT (' + y + ')</h2>' + tbl(['Category', 'Amount', '% of total'], R.cats.map(function (c) { return [esc(c[0]), PHP(c[1]), pc(c[1] / R.ctot * 100)]; }), ['TOTAL', PHP(R.ctot), '100%']) +
      '<h2>7 · START OF YEAR VS END OF YEAR</h2>' + tbl(['Item', 'End of ' + R.py, 'End of ' + y, 'Change'], [
        ['Cash &amp; account balances', PHP(R.cash0), PHP(R.cash1), PHP(R.cash1 - R.cash0)],
        ['Outstanding credit', R.d0 == null ? '-' : PHP(R.d0), PHP(R.d1), R.d0 == null ? '-' : PHP(R.d1 - R.d0)]
      ].concat(R.fk.map(function (f) { return ['Fund: ' + esc(f), PHP(R.f0[f] || 0), PHP(R.f1[f] || 0), PHP((R.f1[f] || 0) - (R.f0[f] || 0))]; }))) +
      '<h2>8 · ' + (y + 1) + ' TARGETS</h2>' + tbl(['Measure', y + ' result', (y + 1) + ' target', 'Why'], R.targets) +
      '<h2>9 · WHAT TO CHECK FOR ' + (y + 1) + '</h2>' + card('Checklist', R.chk.map(function (x) { return '&#9744; ' + x; }), '#1d4ed8').replace('<ul style="margin:6px 0 0;padding-left:18px">', '<ul style="margin:6px 0 0;padding-left:0;list-style:none">') +
      '<div class="ft">Generated automatically from the transactions recorded in FinTrak Pro. A personal-finance summary, not a bank statement or financial advice. Ratings use general rule-of-thumb targets. The year shown follows the month selected at the top.</div>';
    return '<div class="rpt" id="rptdoc">' + h + '</div>';
  }

  function text(R) {
    var strip = function (s) { return String(s).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#9744;/g, '[ ]'); };
    if (R.empty) return 'FINTRAK PRO — YEARLY STATUS REPORT ' + R.y + '\nNo records for this year.';
    return 'FINTRAK PRO — YEARLY STATUS REPORT ' + R.y + '\nPrepared for: ' + ((typeof ACC !== 'undefined' && ACC.name) || 'Account holder') +
      '\n\nIncome ' + PHP(R.T.inc) + ' | Expenses ' + PHP(R.T.exp) + ' | Net saved ' + PHP(R.net) + ' | Savings rate ' + pc(R.rate) + '\nNew credit taken ' + PHP(R.T.add) + ' | Credit owed ' + PHP(R.d1) + ' | Year rating ' + R.rating +
      '\n\nWHAT WENT GOOD\n' + R.good.map(function (x) { return '+ ' + strip(x); }).join('\n') +
      '\n\nWHAT WENT WRONG\n' + R.bad.map(function (x) { return '- ' + strip(x); }).join('\n') +
      '\n\nWHAT TO IMPROVE\n' + R.imp.map(function (g) { return g[0] + ':\n' + g[1].map(function (x) { return '  - ' + strip(x); }).join('\n'); }).join('\n') +
      '\n\n' + (R.y + 1) + ' TARGETS\n' + R.targets.map(function (t) { return t[0] + ': ' + strip(t[1]) + ' -> ' + strip(t[2]); }).join('\n') +
      '\n\nWHAT TO CHECK FOR ' + (R.y + 1) + '\n' + R.chk.map(function (x) { return '[ ] ' + x; }).join('\n');
  }

  function switcher() {
    var b = function (m, label) {
      var on = RMODE === m;
      return '<button class="p" data-rmode="' + m + '" style="' + (on ? '' : 'background:transparent;color:inherit;border:1px solid #8a94ad;') + '">' + label + '</button>';
    };
    return '<div class="c noprint"><div class="g">' + b('monthly', 'Monthly report') + b('yearly', 'Yearly status report (Jan–Dec)') + '</div></div>';
  }

  var prev = window.rep2;
  window.rep2 = function () {
    if (RMODE !== 'yearly') return switcher() + prev();
    var out;
    try {
      var R = build(), d = html(R);
      RTX = text(R);
      var btn = '<div class="c noprint"><div class="g"><button class="p" id="pdf">⬇ Download PDF</button><button class="p" id="cp2">📋 Copy summary</button><button class="p" id="pr">🖨 Print / Save as PDF</button><button class="p" id="dl">⬇ Download text</button></div></div><div id="rst" class="k noprint" style="margin:-6px 0 10px;min-height:18px"></div>';
      out = switcher() + btn + d;
    } catch (e) { try { console.error('yearly status', e); } catch (_) {} RMODE = 'monthly'; return switcher() + prev(); }
    return out;
  };
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-rmode]') : null;
    if (!b) return;
    RMODE = b.getAttribute('data-rmode');
    try { render(); } catch (_) {}
  });
})();
