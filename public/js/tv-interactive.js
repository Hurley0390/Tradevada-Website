/* home page: wheel calculator, cycle walkthrough, tool tabs */
(function (root) {
  var Calc = {
    csp: function (i) {
      var ok = i.strike > 0 && i.prem >= 0 && i.dte > 0 && i.n > 0 && i.price > 0;
      if (!ok) return null;
      var be = i.strike - i.prem, ret = i.prem / i.strike;
      return { income: i.prem * 100 * i.n, capital: i.strike * 100 * i.n, be: be, ret: ret,
        ann: ret * 365 / i.dte, cushion: (i.price - be) / i.price };
    },
    cc: function (i) {
      var ok = i.basis > 0 && i.strike > 0 && i.prem >= 0 && i.dte > 0 && i.n > 0 && i.price > 0;
      if (!ok) return null;
      var ret = i.prem / i.basis;
      return { income: i.prem * 100 * i.n, be: i.basis - i.prem, ret: ret, ann: ret * 365 / i.dte,
        called: (i.strike - i.basis + i.prem) * 100 * i.n, upside: (i.strike - i.price) / i.price };
    },
    /* one example cycle: put, assignment, call, called away */
    cycle: function (c) {
      var putCr = c.putPrem * 100, callCr = c.callPrem * 100, cost = c.putStrike * 100;
      var s1 = { prem: putCr, be: c.putStrike - c.putPrem, shares: 0, pnl: putCr };
      var s2 = { prem: putCr, be: c.putStrike - c.putPrem, shares: 100, pnl: putCr + (c.assignPx - c.putStrike) * 100 };
      var s3 = { prem: putCr + callCr, be: c.putStrike - c.putPrem - c.callPrem, shares: 100,
        pnl: putCr + callCr + (c.assignPx - c.putStrike) * 100 };
      var total = putCr + callCr + (c.callStrike - c.putStrike) * 100, ret = total / cost;
      var s4 = { prem: putCr + callCr, be: null, shares: 0, pnl: total, ret: ret, ann: ret * 365 / (c.putDte + c.callDte) };
      return [s1, s2, s3, s4];
    }
  };
  if (typeof module === "object" && module.exports) { module.exports = Calc; return; }
  root.TVCalc = Calc;

  var usd = function (v) { var a = Math.abs(v); return (v < 0 ? "-$" : "$") + a.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var pct = function (v) { return (v * 100).toFixed(2) + "%"; };
  var $ = function (id) { return document.getElementById(id); };

  /* calculator */
  var wc = $("wc");
  if (wc) {
    var mode = "csp", set = function (id, t) { var e = $(id); if (e) e.textContent = t; };
    var num = function (id) { var v = parseFloat($(id).value); return isFinite(v) ? v : 0; };
    var run = function () {
      var i = { price: num("wc-price"), strike: num("wc-strike"), prem: num("wc-prem"), dte: num("wc-dte"), n: Math.floor(num("wc-n")), basis: num("wc-basis") };
      var r = Calc[mode](i), D = "\u2014";
      wc.classList.toggle("is-cc", mode === "cc");
      set("wc-k1", "Premium collected"); set("wc-v1", r ? usd(r.income) : D);
      set("wc-k2", mode === "csp" ? "Cash secured" : "If called away");
      set("wc-v2", r ? usd(mode === "csp" ? r.capital : r.called) : D);
      set("wc-k3", mode === "csp" ? "Breakeven" : "New breakeven"); set("wc-v3", r ? usd(r.be) : D);
      set("wc-k4", mode === "csp" ? "Return on cash" : "Return on cost"); set("wc-v4", r ? pct(r.ret) : D);
      set("wc-v5", r ? pct(r.ann) : D);
      set("wc-k6", mode === "csp" ? "Cushion to breakeven" : "Upside to strike");
      set("wc-v6", r ? pct(mode === "csp" ? r.cushion : r.upside) : D);
      /* price scale */
      var bar = $("wc-scale");
      if (!r || !bar) { if (bar) bar.style.visibility = "hidden"; return; }
      bar.style.visibility = "";
      var pts = [["be", r.be, mode === "csp" ? "Breakeven" : "New breakeven"], ["strike", i.strike, "Strike"], ["price", i.price, "Price now"]];
      var lo = Math.min(r.be, i.strike, i.price), hi = Math.max(r.be, i.strike, i.price), pad = (hi - lo) * .18 || hi * .05;
      lo -= pad; hi += pad;
      pts.forEach(function (p) {
        var m = bar.querySelector('[data-m="' + p[0] + '"]'); if (!m) return;
        m.style.left = ((p[1] - lo) / (hi - lo) * 100).toFixed(2) + "%";
        m.querySelector("b").textContent = usd(p[1]); m.querySelector("i").textContent = p[2];
      });
      var a = (Math.min(r.be, i.price) - lo) / (hi - lo) * 100, b = (Math.max(r.be, i.price) - lo) / (hi - lo) * 100;
      var z = bar.querySelector(".wc-zone"); z.style.left = a + "%"; z.style.width = (b - a) + "%";
      z.classList.toggle("neg", i.price < r.be);
    };
    var defs = { csp: { price: 25, strike: 24, prem: .55, dte: 30, n: 1, basis: 23.45 }, cc: { price: 25, strike: 26, prem: .40, dte: 30, n: 1, basis: 23.45 } };
    var fill = function () { var d = defs[mode]; ["price", "strike", "prem", "dte", "n", "basis"].forEach(function (k) { $("wc-" + k).value = d[k]; }); };
    wc.querySelectorAll("[data-mode]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.dataset.mode === mode) return;
        mode = b.dataset.mode;
        wc.querySelectorAll("[data-mode]").forEach(function (x) { x.setAttribute("aria-selected", x === b ? "true" : "false"); });
        set("wc-lstrike", mode === "csp" ? "Put strike" : "Call strike");
        fill(); run();
      });
    });
    wc.querySelectorAll("input").forEach(function (e) { e.addEventListener("input", run); });
    run();
  }

  /* cycle walkthrough */
  var cyc = $("cyc");
  if (cyc) {
    var ex = { putStrike: 24, putPrem: .55, putDte: 30, assignPx: 23.5, callStrike: 25, callPrem: .40, callDte: 30 };
    var S = Calc.cycle(ex), cur = 0, steps = document.querySelectorAll("#cycle .st-step");
    var txt = [
      "You sell one $24 put for $0.55 with 30 days left and set aside $2,400. The $55 credit is yours either way.",
      "XYZ closes at $23.50, so you buy 100 shares at $24. The $55 you already collected keeps your real cost at $23.45, not $24.",
      "You sell one $25 call for $0.40. Total premium is now $95, and your true breakeven drops to $23.05.",
      "XYZ finishes above $25 and the shares are called away. $95 of premium plus $100 on the shares closes the cycle."
    ];
    var show = function (k) {
      cur = (k + 4) % 4;
      var s = S[cur];
      steps.forEach(function (e, j) { e.classList.toggle("on", j === cur); e.setAttribute("aria-pressed", j === cur ? "true" : "false"); });
      set2("cyc-step", "Step " + (cur + 1) + " of 4");
      set2("cyc-txt", txt[cur]);
      set2("cyc-v1", usd(s.prem));
      set2("cyc-k2", cur === 0 ? "Breakeven if assigned" : "True breakeven");
      set2("cyc-v2", s.be == null ? "Cycle closed" : usd(s.be));
      set2("cyc-v3", String(s.shares));
      set2("cyc-k4", cur === 3 ? "Cycle profit" : cur === 0 ? "P&L so far" : "P&L at $" + ex.assignPx.toFixed(2));
      set2("cyc-v4", (s.pnl >= 0 ? "+" : "") + usd(s.pnl));
      var f = $("cyc-final");
      if (f) { f.hidden = cur !== 3; if (cur === 3) f.textContent = pct(s.ret) + " on $2,400 in 60 days \u00b7 " + pct(s.ann) + " annualized"; }
      cyc.querySelectorAll(".cyc-dot").forEach(function (d, j) { d.classList.toggle("on", j <= cur); });
    };
    var set2 = function (id, t) { var e = $(id); if (e) e.textContent = t; };
    steps.forEach(function (e, j) {
      e.setAttribute("role", "button"); e.setAttribute("tabindex", "0");
      e.addEventListener("click", function () {
        show(j);
        var r = cyc.getBoundingClientRect();
        if (r.top > innerHeight - 120) cyc.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" });
      });
      e.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); show(j); } });
    });
    $("cyc-prev").addEventListener("click", function () { show(cur - 1); });
    $("cyc-next").addEventListener("click", function () { show(cur + 1); });
    show(0);
  }

  /* tool tabs */
  var sp = $("spotlight"), tl = $("dtabs");
  if (sp && tl) {
    var rows = sp.querySelectorAll(".deep-row"), tabs = tl.querySelectorAll("[role=tab]");
    var pick = function (k, focus) {
      tabs.forEach(function (t, j) { t.setAttribute("aria-selected", j === k ? "true" : "false"); t.tabIndex = j === k ? 0 : -1; });
      rows.forEach(function (r, j) { r.classList.toggle("on", j === k); if (j === k) r.classList.add("in"); });
      if (focus) tabs[k].focus();
    };
    tabs.forEach(function (t, j) {
      t.addEventListener("click", function () { pick(j); });
      t.addEventListener("keydown", function (ev) {
        if (ev.key === "ArrowRight") { ev.preventDefault(); pick((j + 1) % tabs.length, true); }
        if (ev.key === "ArrowLeft") { ev.preventDefault(); pick((j - 1 + tabs.length) % tabs.length, true); }
      });
    });
    sp.classList.add("tabbed");
    pick(0);
  }
})(this);
