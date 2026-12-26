/* Sign-up and plan links follow the app's admin sign-up switch. Closed until the app says open. */
(function () {
  var API = "https://app.tradevada.com/api/signup-status";
  function kind(a) {
    var h = a.getAttribute("href") || a.getAttribute("data-href") || "";
    if (h.indexOf("app.tradevada.com/upgrade") >= 0 || h.indexOf("/upgrade?") === 0 || h === "/upgrade") return "plan";
    if (h.indexOf("app.tradevada.com/signup") >= 0) return "signup";
    return "";
  }
  var links = [].slice.call(document.querySelectorAll("a")).filter(kind);
  if (!links.length) return;
  function close(a) {
    var k = kind(a);
    if (!a.hasAttribute("data-gate")) {
      a.setAttribute("data-gate", k);
      a.setAttribute("data-cta-html", a.innerHTML);
      a.setAttribute("data-href", a.getAttribute("href") || a.getAttribute("data-href") || "");
    }
    a.textContent = k === "plan" ? "Temporarily Unavailable" : "Coming Soon";
    a.removeAttribute("href");
    a.setAttribute("aria-disabled", "true");
    a.setAttribute("tabindex", "-1");
    // Solid button on both backgrounds: dark on the light page, white on the dark cards.
    var bg = a.closest(".cta,.fcta,.cta-strip,.blog-cta,.blog-news,.csp-cta,.tl-cta") ? "#fff" : "#16161c";
    ["background", bg, "border-color", bg, "color", bg === "#fff" ? "#16131f" : "#fff", "box-shadow", "none", "opacity", "1"].forEach(function (v, i, arr) {
      if (i % 2 === 0) a.style.setProperty(v, arr[i + 1], "important");
    });
    a.style.pointerEvents = "none";
    a.style.cursor = "default";
  }
  function open(a) {
    a.innerHTML = a.getAttribute("data-cta-html") || a.innerHTML;
    a.setAttribute("href", a.getAttribute("data-href"));
    a.removeAttribute("aria-disabled");
    a.removeAttribute("tabindex");
    ["background", "border-color", "color", "box-shadow", "opacity"].forEach(function (k) { a.style.removeProperty(k); });
    a.style.pointerEvents = a.style.cursor = "";
  }
  links.forEach(close);
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[aria-disabled='true'][data-gate]");
    if (a) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  fetch(API, { cache: "no-store" })
    .then(function (r) { return r.json(); })
    .then(function (d) { if (d && d.open === true) links.forEach(open); })
    .catch(function () {});
})();
