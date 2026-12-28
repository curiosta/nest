/* P32 (28 Dec 2026): accessible client-side "Pick your path" filter for /domains/. No inline code (CSP script-src self). */
(function () {
  "use strict";
  var st = { side: "all", setting: "all", entry: "all", q: "" };
  var cards = Array.from(document.querySelectorAll(".side-band .card[data-side]"));
  var bands = Array.from(document.querySelectorAll(".side-band"));
  var chips = Array.from(document.querySelectorAll(".df-chip"));
  var qIn = document.getElementById("dom-q");
  var resetBtn = document.getElementById("dom-reset");
  var countEl = document.getElementById("dom-count");
  var emptyEl = document.getElementById("dom-empty");
  if (!cards.length) return;

  function apply() {
    var shown = 0, needle = st.q.trim().toLowerCase();
    cards.forEach(function (c) {
      var ok = (st.side === "all" || c.dataset.side === st.side) &&
               (st.setting === "all" || c.dataset.setting === st.setting) &&
               (st.entry === "all" || c.dataset.entry === st.entry);
      if (ok && needle) {
        var hay = (c.textContent + " " + (c.dataset.kw || "")).toLowerCase();
        ok = hay.indexOf(needle) >= 0;
      }
      c.hidden = !ok;
      if (ok) shown++;
    });
    bands.forEach(function (b) {
      var any = Array.from(b.querySelectorAll(".card")).some(function (c) { return !c.hidden; });
      b.hidden = !any;
    });
    if (countEl) countEl.textContent = "Showing " + shown + " of " + cards.length + " domains.";
    if (emptyEl) emptyEl.hidden = shown > 0;
  }

  chips.forEach(function (b) {
    b.addEventListener("click", function () {
      var f = b.dataset.f, v = b.dataset.v;
      st[f] = v;
      chips.filter(function (x) { return x.dataset.f === f; }).forEach(function (x) {
        x.setAttribute("aria-pressed", String(x.dataset.v === v));
      });
      apply();
    });
  });
  if (qIn) qIn.addEventListener("input", function () { st.q = qIn.value; apply(); });
  if (resetBtn) resetBtn.addEventListener("click", function () {
    st = { side: "all", setting: "all", entry: "all", q: "" };
    if (qIn) qIn.value = "";
    chips.forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.v === "all")); });
    apply();
  });
  apply();
})();
