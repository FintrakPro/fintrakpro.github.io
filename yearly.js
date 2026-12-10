/* FinTrak Pro - yearly details added to the Report tab. Loaded after pricing.js. */
(function () {
  var MN = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var sumTx = function (f) { return S.tx.filter(f).reduce(function (a, x) { return a + (+x.amount || 0); }, 0); };
  var tot = function (o) { return Object.keys(o).reduce(function (a, k) { return a + o[k]; }, 0); };
  var pc = function (v) { return isFinite(v) ? v.toFixed(1) + '%' : 'n/a'; };
  var chg = function (a, b) { return b ? (a >= b ? '+' : '') + ((a - b) / b * 100).toFixed(1) + '%' : '-'; };
  var asAt = function (d) { var k = S.tx; S.tx = k.filter(function (x) { return x.date <= d; }); var r = { b: balances(), d: debts() }; S.tx = k; return r; };
  var hasUpd = function (d) { return S.tx.some(function (x) { return x.type === 'MONTHLY UPDATE' && x.date <= d; }); };
  var tbl = function (heads, rows, foot) {
    return '<div class="tw"><table><tr>' + heads.map(function (c, i) { return '<th' + (i ? ' class="n"' : '') + '>' + c + '</th>'; }).join('') + '</tr>' +
      rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td' + (i ? ' class="n"' : '') + '>' + c + '</td>'; }).join('') + '</tr>'; }).join('') +
      (foot ? '<tr>' + foot.map(function (c, i) { return '<th' + (i ? ' class="n"' : '') + '>' + c + '</th>'; }).join('') + '</tr>' : '') + '</table></div>';
  };
  var bx = function (k, v) { return '<div class="bx"><span>' + k + '</span><b>' + v + '</b></div>'; };

  function build() {
    var y = +mon.slice(0, 4), m = +mon.slice(5, 7), py = y - 1;
    var rows = [], T = { inc: 0, exp: 0, add: 0 }, best = {};
    for (var i = 1; i <= m; i++) {
      var k = y + '-' + pad(i), s = stats(k), add = sumTx(function (x) { return x.type === 'CREDIT/ LOAN' && x.date.startsWith(k); });
      var end = k + '-31', has = S.tx.some(function (x) { return x.date.startsWith(k); }), net = s.inc - s.exp, rate = s.inc ? net / s.inc * 100 : NaN;
      var debt = hasUpd(end) ? tot(asAt(end).d) : null;
      rows.push({ i: i, k: k, inc: s.inc, exp: s.exp, net: net, rate: rate, add: add, debt: debt, has: has });
      T.inc += s.inc; T.exp += s.exp; T.add += add;
    }
    var act = rows.filter(function (r) { return r.has; }), n = act.length || 1;
    var pick = function (f, hi) { return act.reduce(function (a, r) { return a === null || (hi ? f(r) > f(a) : f(r) < f(a)) ? r : a; }, null); };
    var topExp = pick(function (r) { return r.exp; }, true), topInc = pick(function (r) { return r.inc; }, true), bestRate = pick(function (r) { return isFinite(r.rate) ? r.rate : -1e9; }, true), lowNet = pick(function (r) { return r.net; }, false);
    var net = T.inc - T.exp, rate = T.inc ? net / T.inc * 100 : NaN;
    // same months of the previous year
    var P = { inc: 0, exp: 0, add: 0 }, pcat = {}, ycat = {};
    for (var j = 1; j <= m; j++) {
      var kp = py + '-' + pad(j), ks = y + '-' + pad(j), sp = stats(kp), sc = stats(ks);
      P.inc += sp.inc; P.exp += sp.exp; P.add += sumTx(function (x) { return x.type === 'CREDIT/ LOAN' && x.date.startsWith(kp); });
      Object.keys(sp.cat).forEach(function (c) { pcat[c] = (pcat[c] || 0) + sp.cat[c]; });
      Object.keys(sc.cat).forEach(function (c) { ycat[c] = (ycat[c] || 0) + sc.cat[c]; });
    }
    var hasPrev = P.inc || P.exp || P.add;
    var cats = Object.keys(ycat).map(function (c) { return [c, ycat[c]]; }).sort(function (a, b) { return b[1] - a[1]; }), ctot = cats.reduce(function (a, c) { return a + c[1]; }, 0);
    // start of year vs now
    var endNow = mon + '-31', a0 = asAt(py + '-12-31'), a1 = asAt(endNow), accs = Object.keys(S.cfg.accounts);
    var cash0 = accs.reduce(function (a, x) { return a + (a0.b[x] || 0); }, 0), cash1 = accs.reduce(function (a, x) { return a + (a1.b[x] || 0); }, 0);
    var d0 = hasUpd(py + '-12-31') ? tot(a0.d) : null, d1 = tot(a1.d);
    var fn = function (b) { var f = {}; Object.keys(S.cfg.accounts).forEach(function (x) { var t = S.cfg.accounts[x]; f[t] = (f[t] || 0) + (b[x] || 0); }); return f; };
    var f0 = fn(a0.b), f1 = fn(a1.b), fk = Object.keys(S.goals);

    var hl = [];
    if (topInc) hl.push('Highest income: ' + MN[topInc.i - 1] + ' (' + PHP(topInc.inc) + ').');
    if (topExp) hl.push('Highest spending: ' + MN[topExp.i - 1] + ' (' + PHP(topExp.exp) + ').');
    if (bestRate && isFinite(bestRate.rate)) hl.push('Best savings rate: ' + MN[bestRate.i - 1] + ' (' + pc(bestRate.rate) + ').');
    if (lowNet && lowNet.net < 0) hl.push('Biggest shortfall: ' + MN[lowNet.i - 1] + ' (' + PHP(lowNet.net) + ').');
    hl.push('Average per month so far: income ' + PHP(T.inc / n) + ', expenses ' + PHP(T.exp / n) + ', net ' + PHP(net / n) + '.');
    if (net < 0 && T.exp) hl.push('Year-to-date spending is higher than income by ' + PHP(-net) + '.');
    if (hasPrev) hl.push('Versus the same months of ' + py + ': income ' + chg(T.inc, P.inc) + ', expenses ' + chg(T.exp, P.exp) + '.');

    var html = '<h2>11 · YEARLY SUMMARY — ' + y + ' (January to ' + MN[m - 1] + ')</h2>' +
      '<div class="sm">' + bx('YEAR-TO-DATE INCOME', PHP(T.inc)) + bx('YEAR-TO-DATE EXPENSES', PHP(T.exp)) + bx('YEAR-TO-DATE NET', '<span style="font-size:inherit;color:' + (net < 0 ? '#b91c1c' : '#15803d') + '">' + PHP(net) + '</span>') + bx('YEARLY SAVINGS RATE', pc(rate)) + bx('NEW CREDIT ADDED', PHP(T.add)) + bx('AVG MONTHLY EXPENSES', PHP(T.exp / n)) + '</div>' +
      '<div style="margin:10px 0 4px"><b>Month by month</b></div>' +
      tbl(['Month', 'Income', 'Expenses', 'Net', 'Savings rate', 'New credit', 'Credit owed (month-end)'], rows.map(function (r) {
        return [MN[r.i - 1], r.has ? PHP(r.inc) : '-', r.has ? PHP(r.exp) : '-', r.has ? PHP(r.net) : '-', r.has ? pc(r.rate) : '-', r.has ? PHP(r.add) : '-', r.debt == null ? '-' : PHP(r.debt)];
      }), ['TOTAL', PHP(T.inc), PHP(T.exp), PHP(net), pc(rate), PHP(T.add), '']) +
      '<div style="margin:10px 0 4px"><b>Highlights of the year</b></div><ul>' + hl.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<div style="margin:10px 0 4px"><b>Year-on-year comparison — January to ' + MN[m - 1] + ' ' + y + ' vs ' + py + '</b></div>' +
      (hasPrev ? tbl(['Item', String(y), String(py), 'Change', '% change'], [
        ['Income', PHP(T.inc), PHP(P.inc), PHP(T.inc - P.inc), chg(T.inc, P.inc)],
        ['Expenses', PHP(T.exp), PHP(P.exp), PHP(T.exp - P.exp), chg(T.exp, P.exp)],
        ['Net cash flow', PHP(net), PHP(P.inc - P.exp), PHP(net - (P.inc - P.exp)), '-'],
        ['New credit added', PHP(T.add), PHP(P.add), PHP(T.add - P.add), chg(T.add, P.add)]
      ]) : '<div class="k">No records for ' + py + ' to compare with yet.</div>') +
      '<div style="margin:10px 0 4px"><b>Where the money went this year</b></div>' +
      tbl(['Category', 'Amount', '% of total', String(py) + ' (same months)', 'Change'], cats.map(function (c) { return [esc(c[0]), PHP(c[1]), pc(c[1] / ctot * 100), PHP(pcat[c[0]] || 0), chg(c[1], pcat[c[0]] || 0)]; }), ['TOTAL', PHP(ctot), '100%', '', '']) +
      '<div style="margin:10px 0 4px"><b>Start of year vs now</b></div>' +
      tbl(['Item', 'End of ' + py, 'End of ' + MN[m - 1] + ' ' + y, 'Change'], [
        ['Cash & account balances', PHP(cash0), PHP(cash1), PHP(cash1 - cash0)],
        ['Outstanding credit', d0 == null ? '-' : PHP(d0), PHP(d1), d0 == null ? '-' : PHP(d1 - d0)]
      ].concat(fk.map(function (f) { return ['Fund: ' + esc(f), PHP(f0[f] || 0), PHP(f1[f] || 0), PHP((f1[f] || 0) - (f0[f] || 0))]; })));
    var text = '\n\nYEARLY SUMMARY ' + y + ' (Jan-' + MN[m - 1].slice(0, 3) + ')\nIncome ' + PHP(T.inc) + ' | Expenses ' + PHP(T.exp) + ' | Net ' + PHP(net) + ' | Savings rate ' + pc(rate) + ' | New credit ' + PHP(T.add) + '\n' + hl.map(function (x) { return '- ' + x; }).join('\n');
    return { html: html, text: text };
  }

  var orig = window.rep2;
  window.rep2 = function () {
    var h = orig();
    try { var b = build(); h = h.replace('<div class="ft">', b.html + '<div class="ft">'); RTX += b.text; } catch (e) { try { console.error('yearly', e); } catch (_) {} }
    return h;
  };
})();
