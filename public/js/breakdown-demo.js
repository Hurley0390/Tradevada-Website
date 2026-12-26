/* Home page breakdown demo: one sample account, every figure computed from the rows below. */
(function () {
  var tile = document.getElementById("bd-tile"), mid = document.getElementById("bd-mid"), panel = document.getElementById("bd-panel"), picks = document.getElementById("bd-picks");
  if (!tile || !mid || !panel || !picks) return;

  // [close date, contract, P/C, realized]
  var OPT = [
    ["07-26", "F $12.5 Call 08/16/26", "C", -11], ["07-22", "F $14 Call 07/22/26", "C", 16], ["07-22", "F $10.5 Call 07/29/26", "C", 26],
    ["07-19", "T $24 Put 07/19/26", "P", 51], ["07-19", "T $28.5 Call 08/02/26", "C", 1], ["07-18", "SOFI $12.5 Put 07/25/26", "P", -25],
    ["07-17", "T $26.5 Put 08/07/26", "P", -67], ["07-15", "SOFI $10.5 Call 07/22/26", "C", 10], ["07-14", "AAL $11.5 Put 07/28/26", "P", 19],
    ["07-14", "AAL $13 Put 07/14/26", "P", 18], ["07-14", "AAL $11.5 Call 08/04/26", "C", 14], ["07-13", "F $13 Put 07/27/26", "P", -46],
    ["07-11", "AAL $14 Call 07/11/26", "C", 19], ["07-10", "T $27 Call 07/10/26", "C", 35], ["07-10", "F $13.5 Put 07/31/26", "P", 66],
    ["07-09", "F $13 Call 07/09/26", "C", 21], ["07-08", "AAL $14.5 Call 07/15/26", "C", 49], ["07-07", "AAL $12.5 Put 07/21/26", "P", -20]
  ];
  var STK = [["07-19", "T", 300], ["07-12", "PFE", -275], ["07-05", "INTC", 475]];
  // [symbol, shares, cost, previous close, close]
  var HELD = [["SOFI", 100, 10.10, 10.40, 10.62], ["F", 100, 12.80, 12.45, 12.31], ["AAL", 100, 12.40, 11.87, 11.96]];
  // open shorts: [contract, strike if put, credit, previous mark, mark]
  var SHORT = [["F $13 Call 08/09/26", 0, .14, .08, .05], ["T $24 Put 08/09/26", 24, .16, .10, .10], ["AAL $11 Put 08/09/26", 11, .12, .11, .09]];
  var AVG_BALANCE = 22000, CASH = 18500;

  var sum = function (l, f) { return Math.round(l.reduce(function (a, x) { return a + f(x); }, 0) * 100) / 100; };
  var money = function (v) { return (v < 0 ? "-$" : "$") + Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var pct = function (v) { return v.toFixed(1) + "%"; };
  var cls = function (v) { return v > .004 ? "bd-pos" : v < -.004 ? "bd-neg" : "bd-zero"; };
  var last = function (x) { return x[x.length - 1]; };
  var R = function (left, v) { return [left, v]; };
  var optRow = function (x) { return R(x[0] + " &middot; " + x[1], x[3]); };
  var PENDING = sum(SHORT, function (s) { return s[2] * 100; });

  function bySym(list) {
    return ["AAL", "F", "SOFI", "T"].map(function (k) {
      var l = list.filter(function (x) { return x[1].indexOf(k + " ") === 0; });
      return l.length ? R(k + " &middot; " + l.length + " contract" + (l.length === 1 ? "" : "s"), sum(l, last)) : null;
    }).filter(Boolean);
  }

  function realized(from, to, name, title, when, foot) {
    var inR = function (x) { return x[0] >= from && x[0] <= to; };
    var o = OPT.filter(inR), s = STK.filter(inR), p = sum(o, last), g = sum(s, last), n = o.length + s.length;
    return {
      name: name, title: title, value: money(p + g), sub: n + " closed " + when, head: n + " position" + (n === 1 ? "" : "s") + " closed &middot; " + when.replace(/^on /, ""),
      formula: "<strong>Realized P&amp;L</strong> = Net premium kept + Dividends + Stock gains / losses",
      parts: [
        { l: "Net premium kept", v: p, note: "credits collected minus what you paid to buy back, roll or close early", rows: o.length > 7 ? bySym(o) : o.map(optRow) },
        { l: "Dividends", v: 0, note: "none in this window" },
        { l: "Stock gains / losses", v: g, note: "assigned shares later sold or called away", rows: s.map(function (x) { return R(x[0] + " &middot; " + x[1], x[2]); }) }
      ],
      total: ["Realized P&amp;L", p + g], foot: foot, tfoot: "TOTAL REALIZED"
    };
  }

  function roc(annual) {
    var net = sum(OPT, last), m = net / AVG_BALANCE * 100, v = annual ? m * 12 : m;
    return {
      name: annual ? "Annualized return" : "Monthly ROC", title: annual ? "Annualized Return" : "Monthly ROC", value: pct(v),
      sub: annual ? "Monthly ROC × 12" : "Options P&amp;L ÷ average balance", head: "Options P&amp;L over the last 30 days",
      formula: annual ? "<strong>Annualized return</strong> = Monthly ROC × 12" : "<strong>Monthly ROC</strong> = Net options P&amp;L ÷ Average account balance",
      parts: [
        { l: "Net options P&amp;L", v: net, note: "every option leg closed in the window, by stock", rows: bySym(OPT) },
        { l: "Average account balance", v: AVG_BALANCE, plain: 1, note: "deposits and withdrawals count from the day they happened" }
      ].concat(annual ? [{ l: "Monthly ROC", t: pct(m), v: m, note: money(net) + " ÷ " + money(AVG_BALANCE) }] : []),
      total: [annual ? "Annualized return" : "Monthly ROC", v, pct(v)],
      foot: "Moving money in or out does not change your return, because the balance is averaged day by day.", tfoot: annual ? "ANNUALIZED" : "MONTHLY ROC"
    };
  }

  var SPEC = {
    daily: function () { return realized("07-19", "07-19", "Daily P&amp;L (realized)", "Daily P&amp;L (Realized)", "on Jul 19", "Every position counts on the day it fully closes, so this is the same number the calendar shows for Jul 19."); },
    annual: function () { return roc(true); },
    roc: function () { return roc(false); },
    day: function () {
      var h = HELD.map(function (x) { return R(x[0] + " &middot; $" + x[3].toFixed(2) + " &rarr; $" + x[4].toFixed(2), Math.round((x[4] - x[3]) * x[1] * 100) / 100); });
      var o = SHORT.map(function (x) { return R(x[0] + " &middot; $" + x[3].toFixed(2) + " &rarr; $" + x[4].toFixed(2), Math.round((x[3] - x[4]) * 100 * 100) / 100); });
      var a = sum(h, last), b = sum(o, last);
      return { name: "Day change", title: "Day Change", value: money(a + b), sub: "Since the previous close", head: "Previous close &rarr; latest close",
        formula: "<strong>Day change</strong> = (Latest close &minus; Previous close) × Size, per position",
        parts: [{ l: "Shares you hold", v: a, note: "each stock's move times the shares held", rows: h }, { l: "Open contracts", v: b, note: "a short option gains when its price falls", rows: o }],
        total: ["Day change", a + b], foot: "When the market is closed this holds the last session's move. It does not reset to zero overnight.", tfoot: "TOTAL DAY CHANGE" };
    },
    unreal: function () {
      var h = HELD.map(function (x) { return R(x[0] + " &middot; cost $" + x[2].toFixed(2) + ", now $" + x[4].toFixed(2), Math.round((x[4] - x[2]) * x[1] * 100) / 100); });
      var o = SHORT.map(function (x) { return R(x[0] + " &middot; sold $" + x[2].toFixed(2) + ", now $" + x[4].toFixed(2), Math.round((x[2] - x[4]) * 100 * 100) / 100); });
      var a = sum(h, last), b = sum(o, last);
      return { name: "Unrealized P&amp;L", title: "Unrealized P&amp;L", value: money(a + b), sub: (h.length + o.length) + " open positions", head: "Every position you still hold",
        formula: "<strong>Unrealized P&amp;L</strong> = Current price &minus; Your cost, per open position",
        parts: [{ l: "Shares you hold", v: a, note: "current price against what you paid", rows: h }, { l: "Open contracts", v: b, note: "credit received minus the cost to buy back now", rows: o }],
        total: ["Unrealized P&amp;L", a + b], foot: "It moves into realized P&amp;L only when you close.", tfoot: "TOTAL UNREALIZED" };
    },
    risk: function () {
      var p = SHORT.filter(function (x) { return x[1]; }), t = sum(p, function (x) { return x[1] * 100; });
      return { name: "Capital at risk", title: "Capital at Risk", value: money(t), sub: p.length + " puts secured", head: p.length + " puts secured &middot; collateral if assigned",
        formula: "<strong>Collateral</strong> = Strike × 100 × Contracts",
        parts: p.map(function (x) { return { l: x[0], v: x[1] * 100, plain: 1, note: "$" + x[1].toFixed(2) + " × 100 × 1 contract" }; }),
        total: ["Capital at risk", t, money(t), 1], adj: [{ l: "Free to deploy", t: money(CASH - t), note: money(CASH) + " total cash minus the collateral above" }, { l: "Share of your cash in use", t: Math.round(t / CASH * 100) + "%", note: money(t) + " of " + money(CASH) + " total cash" }],
        foot: "Covered calls are not counted here. Your shares already secure them.", tfoot: "TOTAL COLLATERAL" };
    },
    premium: function () {
      var c = OPT.filter(function (x) { return x[2] === "C"; }), p = OPT.filter(function (x) { return x[2] === "P"; }), a = sum(p, last), b = sum(c, last);
      return { name: "Premium collected", title: "Premium Collected", value: money(a + b), sub: OPT.length + " contracts closed this month", head: OPT.length + " contracts closed &middot; this month",
        formula: "<strong>Premium collected</strong> = From puts (CSPs) + From calls (CCs)",
        parts: [{ l: "From calls (CCs)", v: b, note: "covered calls, after buybacks", rows: bySym(c) }, { l: "From puts (CSPs)", v: a, note: "cash-secured puts, after buybacks", rows: bySym(p) }],
        total: ["Premium collected", a + b], adj: [{ l: "Premium still open (pending)", t: money(PENDING), note: "credit on " + SHORT.length + " shorts that have not closed yet, so it is not in the total above" }],
        foot: "The same " + money(a + b) + " shows as net premium kept inside Monthly P&amp;L.", tfoot: "TOTAL PREMIUM" };
    },
    bar: function () { return realized("07-10", "07-10", "Chart bar &middot; Jul 10", "Realized P&amp;L &middot; Jul 10", "on Jul 10", "These rows are that day's bar, split into its parts. They are the same number."); },
    cal: function () { return realized("07-14", "07-14", "Calendar day &middot; Jul 14", "Realized P&amp;L &middot; Jul 14", "on Jul 14", "Click any day on the calendar and it opens the trades behind it."); },
    stats: function () { return realized("07-13", "07-26", "Analytics &middot; last 14 days", "Net P&amp;L &middot; Last 14 Days", "Jul 13 to 26", "Pick any range in Analytics and the breakdown follows it."); }
  };

  function num(v, t, plain) { return '<span class="bd-num ' + (plain ? "" : cls(v)) + '">' + (t || money(v)) + "</span>"; }
  function render(s) {
    var open = false;
    var parts = s.parts.map(function (p, i) {
      var n = (p.rows || []).length, on = n && !open && n < 7; if (on) open = true;
      var inner = "<span>" + p.l + (n ? ' <span class="bd-tap">(' + n + " &middot; tap)</span>" : "") + '<span class="bd-note">' + p.note + "</span></span>" + num(p.v, p.t, p.plain);
      return n ? '<button class="bd-part" type="button" data-drill aria-expanded="' + !!on + '" aria-controls="bd-x' + i + '">' + inner + '</button><div class="bd-rows' + (on ? " open" : "") + '" id="bd-x' + i + '">'
        + p.rows.map(function (r) { return "<div><span>" + r[0] + '</span><span class="' + cls(r[1]) + '">' + money(r[1]) + "</span></div>"; }).join("") + "</div>" : '<div class="bd-part">' + inner + "</div>";
    }).join("");
    var tot = num(s.total[1], s.total[2], s.total[3]);
    return '<div class="bd-head"><div class="bd-title">' + s.title + '</div><div class="bd-sub">' + s.head + '</div></div><div class="bd-body"><div class="bd-formula">' + s.formula + "</div>" + parts
      + '<div class="bd-total"><span>= ' + s.total[0] + "</span>" + tot + "</div>"
      + (s.adj ? '<div class="bd-exh">SHOWN SEPARATELY</div>' + s.adj.map(function (a) { return '<div class="bd-ex"><span>' + a.l + '<span class="bd-note">' + a.note + '</span></span><span class="bd-num bd-zero">' + a.t + "</span></div>"; }).join("") : "")
      + '<div class="bd-foot">' + s.foot + '</div></div><div class="bd-tfoot"><span>' + s.tfoot + "</span>" + tot + "</div>";
  }

  // use the room the panel has: open each trade list that fits without scrolling
  function fill() {
    var body = panel.querySelector(".bd-body"), h = mid.offsetHeight;
    panel.querySelectorAll("[data-drill][aria-expanded=false]").forEach(function (b) {
      var r = document.getElementById(b.getAttribute("aria-controls"));
      r.classList.add("open");
      if (body.scrollHeight > body.clientHeight + 1 || mid.offsetHeight > h + 1) r.classList.remove("open"); else b.setAttribute("aria-expanded", "true");
    });
  }

  var q = function (c) { return tile.querySelector(c); };
  var home = { panel: panel.innerHTML, h: q(".bd-tile-h").innerHTML, v: q(".bd-tile-v").innerHTML, s: q(".bd-tile-s").innerHTML };
  var info = q(".bd-i").outerHTML;
  function shut(on) { mid.classList.toggle("shut", on); tile.setAttribute("aria-expanded", String(!on)); }

  tile.addEventListener("click", function () { shut(!mid.classList.contains("shut")); });
  panel.addEventListener("click", function (e) {
    var b = e.target.closest("[data-drill]"); if (!b) return;
    var r = document.getElementById(b.getAttribute("aria-controls")); if (!r) return;
    b.setAttribute("aria-expanded", String(r.classList.toggle("open")));
  });
  picks.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-k]"); if (!b) return;
    // hold the panel's height so the page never jumps when a shorter breakdown opens
    if (!mid.style.minHeight && window.matchMedia("(min-width:781px)").matches) mid.style.minHeight = mid.offsetHeight + "px";
    picks.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    var k = b.getAttribute("data-k"), s = SPEC[k] && SPEC[k]();
    panel.innerHTML = s ? render(s) : home.panel;
    q(".bd-tile-h").innerHTML = s ? s.name + " " + info : home.h;
    q(".bd-tile-v").innerHTML = s ? s.value : home.v;
    q(".bd-tile-s").innerHTML = s ? s.sub : home.s;
    shut(false);
    if (s && window.matchMedia("(min-width:781px)").matches) fill();
    if (window.matchMedia("(max-width:780px)").matches) mid.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
  });
  var width = innerWidth;
  window.addEventListener("resize", function () { if (innerWidth !== width) { width = innerWidth; mid.style.minHeight = ""; } });
})();
