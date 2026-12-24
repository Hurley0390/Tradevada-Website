/* wheel P&L simulator: put -> assignment -> covered calls -> called away */
(function (root) {
  function sim(i) {
    if (!(i.k1 > 0 && i.p1 >= 0 && i.d1 > 0 && i.n > 0 && i.s1 >= 0)) return null;
    var sh = 100 * i.n, coll = i.k1 * sh, steps = [];
    steps.push({ t: 'Sell the $' + i.k1.toFixed(2) + ' put', d: i.d1, cash: i.p1 * sh, note: 'Collect ' + money(i.p1 * sh) + ' and set aside ' + money(coll) + ' to cover it.' });
    if (i.s1 >= i.k1) {
      steps.push({ t: 'Put expires worthless', d: 0, cash: 0, note: 'The stock finished at $' + i.s1.toFixed(2) + ', above the strike. You keep the premium and the cash is free again.' });
      var pl0 = i.p1 * sh;
      return { assigned: false, calledAway: false, steps: steps, pl: pl0, coll: coll, days: i.d1, ret: pl0 / coll, ann: pl0 / coll * 365 / i.d1, basis: null, be: i.k1 - i.p1, prem: pl0 };
    }
    if (!(i.k2 > 0 && i.p2 >= 0 && i.d2 > 0 && i.m >= 1 && i.s2 >= 0)) return null;
    var basis0 = i.k1 - i.p1;
    steps.push({ t: 'Assigned at $' + i.k1.toFixed(2), d: 0, cash: -coll, note: 'You buy ' + sh + ' shares. Cost after the put premium: $' + basis0.toFixed(2) + ' a share.' });
    var m = Math.max(1, Math.round(i.m)), basis = basis0;
    for (var c = 1; c <= m; c++) {
      basis -= i.p2;
      steps.push({ t: 'Sell the $' + i.k2.toFixed(2) + ' call' + (m > 1 ? ' #' + c : ''), d: i.d2, cash: i.p2 * sh,
        note: 'Collect ' + money(i.p2 * sh) + '. Basis now $' + basis.toFixed(2) + (c < m ? '. The stock stays below the strike, so the call expires.' : '.') });
    }
    var prem = (i.p1 + m * i.p2) * sh, days = i.d1 + m * i.d2, called = i.s2 >= i.k2;
    var pl = called ? prem + (i.k2 - i.k1) * sh : prem + (i.s2 - i.k1) * sh;
    steps.push(called
      ? { t: 'Called away at $' + i.k2.toFixed(2), d: 0, cash: i.k2 * sh, note: 'The shares sell at the strike: ' + signed((i.k2 - i.k1) * sh) + ' on the stock plus ' + money(prem) + ' in premium.' }
      : { t: 'Still holding at $' + i.s2.toFixed(2), d: 0, cash: 0, note: 'The last call expires with the stock under the strike. Marked at today\u2019s price, the shares are ' + signed((i.s2 - i.k1) * sh) + ' against what you paid.' });
    return { assigned: true, calledAway: called, steps: steps, pl: pl, coll: coll, days: days, ret: pl / coll, ann: pl / coll * 365 / days, basis: basis, be: basis, prem: prem, maxPl: prem + (i.k2 - i.k1) * sh };
  }
  function curve(i, r) {
    if (!r || !r.assigned) return null;
    var sh = 100 * i.n, lo = Math.max(0, Math.min(i.k1, r.be) * 0.7), hi = Math.max(i.k2, i.k1) * 1.25, pts = [];
    for (var j = 0; j <= 60; j++) {
      var s = lo + (hi - lo) * j / 60;
      pts.push([s, r.prem + (Math.min(s, i.k2) - i.k1) * sh]);
    }
    return { lo: lo, hi: hi, pts: pts };
  }
  function money(v) { return (v < 0 ? '-$' : '$') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function signed(v) { return (v >= 0 ? '+' : '-') + money(Math.abs(v)).replace('-', ''); }
  var API = { sim: sim, curve: curve };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  root.TVWheelSim = API;
  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function num(id) { var v = parseFloat(($(id) || {}).value); return isFinite(v) ? v : NaN; }
  function pct(v) { return isFinite(v) ? (v * 100).toFixed(2) + '%' : '\u2014'; }
  function chart(i, r) {
    var el = $('ws-chart');
    if (!el) return;
    var c = curve(i, r);
    if (!c) { el.innerHTML = '<p class="ws-empty">The put expires worthless at that price, so there is no stock to chart. Lower the price at put expiration to see the full cycle.</p>'; return; }
    var W = 1000, H = 240, L = 60, R = 12, T = 14, B = 30;
    var ys = c.pts.map(function (p) { return p[1]; }), ymin = Math.min.apply(null, ys.concat([0])), ymax = Math.max.apply(null, ys.concat([0]));
    var raw = (ymax - ymin) / 4 || 1, mag = Math.pow(10, Math.floor(Math.log10(raw))), step = [1, 2, 2.5, 5, 10].map(function (f) { return f * mag; }).find(function (v) { return v >= raw; });
    ymin = Math.floor(ymin / step) * step; ymax = Math.ceil(ymax / step) * step;
    var X = function (s) { return L + (s - c.lo) / (c.hi - c.lo) * (W - L - R); };
    var Y = function (v) { return T + (ymax - v) / (ymax - ymin) * (H - T - B); };
    var g = '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="#d4d4d8"/>';
    for (var v = ymin; v <= ymax + step / 2; v += step) {
      g += '<text x="' + (L - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end" class="ws-ax">' + (v < 0 ? '-$' : '$') + Math.abs(Math.round(v)).toLocaleString() + '</text>';
    }
    for (var q = 0; q <= 4; q++) {
      var s = c.lo + (c.hi - c.lo) * q / 4;
      g += '<text x="' + X(s) + '" y="' + (H - 8) + '" text-anchor="middle" class="ws-ax">$' + s.toFixed(0) + '</text>';
    }
    var path = c.pts.map(function (p, j) { return (j ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(' ');
    g += '<path d="' + path + '" fill="none" stroke="#18181b" stroke-width="2.4"/>';
    g += '<line x1="' + X(r.be) + '" x2="' + X(r.be) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="#71717a" stroke-dasharray="4 4"/><text x="' + (X(r.be) + 5) + '" y="' + (T + 12) + '" class="ws-ax">Breakeven $' + r.be.toFixed(2) + '</text>';
    var s2 = Math.max(c.lo, Math.min(c.hi, i.s2));
    g += '<circle cx="' + X(s2) + '" cy="' + Y(r.pl) + '" r="5" fill="#18181b"/>';
    el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Total P&L of the cycle by the stock price at the last call\u2019s expiration">' + g + '</svg><p class="ws-cap">Total P&amp;L of the whole cycle by the stock price when the last call expires. The dot is your scenario.</p>';
  }
  function run() {
    var i = { k1: num('ws-k1'), p1: num('ws-p1'), d1: num('ws-d1'), s1: num('ws-s1'), k2: num('ws-k2'), p2: num('ws-p2'), d2: num('ws-d2'), m: num('ws-m'), s2: num('ws-s2'), n: num('ws-n') };
    var r = sim(i);
    var set = function (id, v) { var e = $(id); if (e) e.textContent = v; };
    document.querySelectorAll('.ws-callf').forEach(function (e) { e.style.opacity = (i.s1 >= i.k1) ? '.45' : '1'; });
    if (!r) { ['ws-o1', 'ws-o2', 'ws-o3', 'ws-o4', 'ws-o5', 'ws-o6'].forEach(function (id) { set(id, '\u2014'); }); return; }
    set('ws-o1', money(r.prem));
    set('ws-o2', signed(r.pl));
    set('ws-o3', pct(r.ret));
    set('ws-o4', pct(r.ann));
    set('ws-o5', '$' + r.be.toFixed(2));
    set('ws-o6', r.days + ' days');
    var vEl = $('ws-o2'); if (vEl) vEl.style.color = r.pl >= 0 ? '#15803d' : '#b91c1c';
    var tl = $('ws-steps');
    if (tl) tl.innerHTML = r.steps.map(function (s, j) {
      return '<li><span class="ws-n">' + (j + 1) + '</span><div><b>' + s.t + '</b>' + (s.d ? '<em>' + s.d + ' days</em>' : '') + '<p>' + s.note + '</p></div></li>';
    }).join('');
    var v = $('ws-verdict');
    if (v) v.textContent = !r.assigned ? 'The put expired worthless: ' + money(r.pl) + ' on ' + money(r.coll) + ' of cash in ' + r.days + ' days.'
      : r.calledAway ? 'Full cycle: ' + signed(r.pl) + ' on ' + money(r.coll) + ' of cash in ' + r.days + ' days, ' + pct(r.ann) + ' a year.'
      : 'Not called away yet: ' + signed(r.pl) + ' including the shares at today\u2019s price. The most this cycle can make if called away is ' + money(r.maxPl) + '.';
    chart(i, r);
  }
  document.addEventListener('DOMContentLoaded', function () {
    var root = $('ws');
    if (!root) return;
    root.addEventListener('input', run);
    run();
  });
})(this);
