/* tools page: covered call, roll, expected move */
(function (root) {
  var T = {
    cc: function (i) {
      if (!(i.price > 0 && i.basis > 0 && i.strike > 0 && i.prem >= 0 && i.dte > 0 && i.n > 0)) return null;
      var sh = 100 * i.n, st = (Math.min(i.strike, i.price) - i.price + i.prem) / i.price, called = (i.strike - i.price + i.prem) / i.price;
      return { income: i.prem * sh, staticRet: st, staticAnn: st * 365 / i.dte, calledRet: called, calledAnn: called * 365 / i.dte,
        protect: i.prem / i.price, be: i.basis - i.prem, profitCalled: (i.strike - i.basis + i.prem) * sh };
    },
    roll: function (i) {
      if (!(i.oldStrike > 0 && i.newStrike > 0 && i.close >= 0 && i.open >= 0 && i.dte > 0 && i.n > 0 && i.prior >= 0)) return null;
      if (i.mode === "cc" && !(i.basis > 0)) return null;
      var sh = 100 * i.n, net = i.open - i.close, total = i.prior + net;
      var capital = i.mode === "put" ? i.newStrike : i.basis;
      var r = { net: net * sh, netPerShare: net, total: total, perDay: net * sh / i.dte,
        ann: net / capital * 365 / i.dte, strikeMove: i.newStrike - i.oldStrike };
      if (i.mode === "put") { r.be = i.newStrike - total; r.beBefore = i.oldStrike - i.prior; }
      else { r.be = i.basis - total; r.beBefore = i.basis - i.prior; r.ifCalled = (i.newStrike - r.be) * sh; }
      return r;
    },
    move: function (i) {
      if (!(i.price > 0 && i.iv > 0 && i.dte > 0)) return null;
      var sd = i.price * (i.iv / 100) * Math.sqrt(i.dte / 365);
      var r = { sd: sd, lo1: i.price - sd, hi1: i.price + sd, lo2: i.price - 2 * sd, hi2: i.price + 2 * sd, pct: sd / i.price };
      if (i.straddle > 0) { r.straddle = i.straddle; r.sLo = i.price - i.straddle; r.sHi = i.price + i.straddle; }
      return r;
    }
  };
  if (typeof module === "object" && module.exports) { module.exports = T; return; }
  root.TVTools = T;

  var $ = function (id) { return document.getElementById(id); };
  var usd = function (v) { var a = Math.abs(v); return (v < 0 ? "-$" : "$") + a.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var sgn = function (v) { return (v > 0 ? "+" : "") + usd(v); };
  var pct = function (v) { return (v * 100).toFixed(2) + "%"; };
  var num = function (id) { var e = $(id); if (!e) return 0; var v = parseFloat(e.value); return isFinite(v) ? v : 0; };
  var put = function (id, t) { var e = $(id); if (e) e.textContent = t; };
  var D = "\u2014";
  var wire = function (box, fn) { if (!box) return; box.querySelectorAll("input").forEach(function (e) { e.addEventListener("input", fn); }); fn(); };

  /* covered call */
  wire($("t-cc"), function () {
    var r = T.cc({ price: num("cc-price"), basis: num("cc-basis"), strike: num("cc-strike"), prem: num("cc-prem"), dte: num("cc-dte"), n: Math.floor(num("cc-n")) });
    put("cc-o1", r ? usd(r.income) : D); put("cc-o2", r ? pct(r.staticRet) : D); put("cc-o3", r ? pct(r.staticAnn) : D);
    put("cc-o4", r ? pct(r.calledRet) : D); put("cc-o5", r ? pct(r.calledAnn) : D); put("cc-o6", r ? pct(r.protect) : D);
    put("cc-o7", r ? usd(r.be) : D); put("cc-o8", r ? sgn(r.profitCalled) : D);
  });

  /* roll */
  var rmode = "put", rb = $("t-roll");
  var runRoll = function () {
    var r = T.roll({ mode: rmode, oldStrike: num("rl-old"), close: num("rl-close"), newStrike: num("rl-new"), open: num("rl-open"), dte: num("rl-dte"), prior: num("rl-prior"), basis: num("rl-basis"), n: Math.floor(num("rl-n")) });
    rb.classList.toggle("is-cc", rmode === "cc");
    put("rl-o1", r ? sgn(r.net) : D); put("rl-o2", r ? usd(r.total) : D);
    put("rl-k3", rmode === "put" ? "Breakeven if assigned" : "Effective cost per share"); put("rl-o3", r ? usd(r.be) : D);
    put("rl-o4", r ? pct(r.ann) : D); put("rl-o5", r ? sgn(r.perDay) : D);
    put("rl-k6", rmode === "put" ? "Strike change" : "Profit if called at new strike");
    put("rl-o6", r ? (rmode === "put" ? sgn(r.strikeMove) : sgn(r.ifCalled)) : D);
    var v = $("rl-verdict");
    if (v) {
      if (!r) { v.textContent = ""; v.className = "tl-verdict"; return; }
      var credit = r.net >= 0;
      v.className = "tl-verdict " + (credit ? "ok" : "bad");
      var b0 = usd(r.beBefore), b1 = usd(r.be);
      var be = (rmode === "put" ? "Breakeven if assigned " : "Cost per share ")
        + (b0 === b1 ? "stays at " + b1 + "." : (r.be < r.beBefore ? "drops" : "rises") + " from " + b0 + " to " + b1 + ".");
      v.textContent = (credit ? "Credit roll: you collect " + usd(r.net) + " for a new expiration " + num("rl-dte") + " days out. "
        : "Debit roll: this roll costs you " + usd(-r.net) + ". ") + be;
    }
  };
  if (rb) {
    rb.querySelectorAll("[data-rmode]").forEach(function (b) {
      b.addEventListener("click", function () {
        rmode = b.dataset.rmode;
        rb.querySelectorAll("[data-rmode]").forEach(function (x) { x.setAttribute("aria-selected", x === b ? "true" : "false"); });
        var d = rmode === "put" ? { old: 24, close: 0.9, nw: 23, open: 1.1, dte: 35, prior: 0.55 } : { old: 26, close: 1.2, nw: 27, open: 1.35, dte: 35, prior: 0.95 };
        $("rl-old").value = d.old; $("rl-close").value = d.close; $("rl-new").value = d.nw; $("rl-open").value = d.open; $("rl-dte").value = d.dte; $("rl-prior").value = d.prior;
        runRoll();
      });
    });
    wire(rb, runRoll);
  }

  /* expected move */
  wire($("t-move"), function () {
    var r = T.move({ price: num("mv-price"), iv: num("mv-iv"), dte: num("mv-dte"), straddle: num("mv-straddle") });
    put("mv-o1", r ? "\u00b1" + usd(r.sd) + " (" + pct(r.pct) + ")" : D);
    put("mv-o2", r ? usd(r.lo1) + " to " + usd(r.hi1) : D);
    put("mv-o3", r ? usd(r.lo2) + " to " + usd(r.hi2) : D);
    put("mv-o4", r && r.straddle ? usd(r.sLo) + " to " + usd(r.sHi) : "Add a straddle price");
    var bar = $("mv-bar"); if (!bar || !r) return;
    var lo = r.lo2, hi = r.hi2, at = function (x) { return ((x - lo) / (hi - lo) * 100).toFixed(2) + "%"; };
    bar.querySelector(".b1").style.left = at(r.lo1); bar.querySelector(".b1").style.width = ((r.hi1 - r.lo1) / (hi - lo) * 100).toFixed(2) + "%";
    bar.querySelector(".pnow").style.left = at(num("mv-price"));
  });
})(this);
