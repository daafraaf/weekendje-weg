/* UI-library Werkplaats: recepten in gewone JavaScript, zonder afhankelijkheden.
   Gewoon script (geen module), zodat het ook werkt vanaf een bestand op schijf.
   Alles hangt onder window.UI. Hoort bij tokens.css en recepten.css.
   In een React-project gebruik je de libraries uit bibliotheken.md; dit bestand is dan
   alleen de referentie voor hoe het zich hoort te gedragen. */
(function () {
  "use strict";

  var minder = window.matchMedia("(prefers-reduced-motion: reduce)");
  function rustig() { return minder.matches; }

  function token(naam, terugval) {
    var w = getComputedStyle(document.documentElement).getPropertyValue(naam).trim();
    var n = parseFloat(w);
    return Number.isFinite(n) ? n : terugval;
  }

  /* ---------- Getallen ---------- */

  // Een groot getal telt eenmalig op van 0 naar de waarde en remt af.
  // De schermlezer krijgt meteen de eindwaarde.
  function telOp(el, eind, opmaak) {
    opmaak = opmaak || function (n) { return Math.round(n).toLocaleString("nl-NL"); };
    el.setAttribute("aria-label", opmaak(eind));
    var duur = token("--ui-dur-getal", 700);
    if (rustig() || !duur || !Number.isFinite(eind) || eind === 0) { el.textContent = opmaak(eind); return; }
    var start = performance.now();
    (function stap(nu) {
      var t = Math.min(1, (nu - start) / duur);
      var rem = 1 - Math.pow(1 - t, 3); // ease-out
      el.textContent = opmaak(eind * rem);
      if (t < 1) requestAnimationFrame(stap);
    })(start);
  }

  // Een getal dat verandert terwijl je kijkt (prijs, teller, saldo): alleen de cijfers die
  // wijzigen rollen, omhoog bij een stijging en omlaag bij een daling.
  function rolGetal(el, tekst) {
    var oud = el.dataset.waarde || el.textContent;
    tekst = String(tekst);
    if (oud === tekst) return;
    var omhoog = parseFloat(tekst.replace(/[^\d,-]/g, "").replace(",", ".")) >=
                 parseFloat(oud.replace(/[^\d,-]/g, "").replace(",", "."));
    el.dataset.waarde = tekst;
    el.setAttribute("aria-label", tekst);
    el.classList.add("ui-getal");
    el.textContent = "";
    var verschil = tekst.length - oud.length;
    for (var i = 0; i < tekst.length; i++) {
      var span = document.createElement("span");
      span.className = "ui-getal__teken";
      span.setAttribute("aria-hidden", "true");
      span.textContent = tekst[i];
      el.appendChild(span);
      // Van rechts uitlijnen: eenheden vergelijken met eenheden.
      var was = oud[i - verschil];
      if (was !== tekst[i] && !rustig() && span.animate) {
        span.animate(
          [{ transform: "translateY(" + (omhoog ? "45%" : "-45%") + ")", opacity: 0, filter: "blur(2px)" },
           { transform: "none", opacity: 1, filter: "none" }],
          { duration: token("--ui-dur-4", 320), easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", delay: (tekst.length - 1 - i) * 20, fill: "backwards" }
        );
      }
    }
  }

  /* ---------- Tekst ---------- */

  // Wissel de zichtbare tekst in een .ui-wissel (twee of meer kinderen) en zet hem na een
  // tijdje terug. Voor Kopieer -> Gekopieerd, Opslaan -> Opgeslagen.
  function wisselTekst(wissel, index, terugNaMs) {
    var kinderen = wissel.children;
    for (var i = 0; i < kinderen.length; i++) kinderen[i].hidden = i !== index;
    clearTimeout(wissel._ui_terug);
    if (terugNaMs) wissel._ui_terug = setTimeout(function () { wisselTekst(wissel, 0); }, terugNaMs);
  }

  /* ---------- Knop die werk doet ---------- */

  // De knop blijft even breed, toont een spinner zodra het langer dan 150 ms duurt en is
  // niet twee keer in te drukken. Geeft de belofte terug.
  function bezig(knop, belofte) {
    knop.style.minWidth = knop.offsetWidth + "px";
    knop.disabled = true;
    var klok = setTimeout(function () { knop.setAttribute("aria-busy", "true"); }, 150);
    function klaar() {
      clearTimeout(klok);
      knop.removeAttribute("aria-busy");
      knop.disabled = false;
    }
    return belofte.then(function (r) { klaar(); return r; }, function (f) { klaar(); throw f; });
  }

  /* ---------- Scherm bouwt op ---------- */

  function rijsIn(elementen) {
    var max = token("--ui-stagger-max", 8), stap = token("--ui-stagger", 50);
    Array.prototype.forEach.call(elementen, function (el, i) {
      el.classList.remove("ui-rijs");
      void el.offsetWidth;
      el.style.animationDelay = Math.min(i, max) * stap + "ms";
      el.classList.add("ui-rijs");
      el.addEventListener("animationend", function () {
        el.classList.remove("ui-rijs"); el.style.animationDelay = "";
      }, { once: true });
    });
  }

  // Wissel van scherm of toestand met een overgang waar de browser dat kan.
  function overgang(wijzig) {
    if (document.startViewTransition && !rustig()) return document.startViewTransition(wijzig);
    wijzig();
  }

  // Toon een skelet pas als het laden langer dan 300 ms duurt, en dan minstens 400 ms,
  // zodat er niets flitst.
  function metSkelet(toon, verberg, belofte) {
    var getoondOp = 0;
    var klok = setTimeout(function () { getoondOp = performance.now(); toon(); }, 300);
    function af() {
      clearTimeout(klok);
      if (!getoondOp) return;
      var rest = Math.max(0, 400 - (performance.now() - getoondOp));
      return new Promise(function (ok) { setTimeout(function () { verberg(); ok(); }, rest); });
    }
    return belofte.then(function (r) { return Promise.resolve(af()).then(function () { return r; }); },
                        function (f) { return Promise.resolve(af()).then(function () { throw f; }); });
  }

  /* ---------- Meldingen ---------- */

  var bak = null, lijst = [];
  function herstapel() {
    var max = token("--ui-melding-max", 3);
    lijst.forEach(function (m, i) {
      var plek = lijst.length - 1 - i;
      m.el.style.setProperty("--i", plek);
      m.el.style.visibility = plek >= max ? "hidden" : "";
    });
  }
  function sluit(m) {
    if (m.dicht) return; m.dicht = true;
    clearTimeout(m.klok);
    m.el.setAttribute("data-weg", "");
    setTimeout(function () {
      m.el.remove(); lijst.splice(lijst.indexOf(m), 1); herstapel();
    }, token("--ui-dur-2", 160) + 20);
  }
  // melding("Rij verwijderd", { actie: "Ongedaan maken", opActie: fn, fout: true })
  function melding(tekst, opties) {
    opties = opties || {};
    if (!bak) {
      bak = document.createElement("div");
      bak.className = "ui-meldingen";
      bak.setAttribute("role", "region");
      bak.setAttribute("aria-label", "Meldingen");
      document.body.appendChild(bak);
      // Boven de stapel of met focus erin staat de klok stil.
      ["mouseenter", "focusin"].forEach(function (e) { bak.addEventListener(e, function () { lijst.forEach(function (m) { clearTimeout(m.klok); }); }); });
      ["mouseleave", "focusout"].forEach(function (e) { bak.addEventListener(e, function () { lijst.forEach(start); }); });
    }
    var el = document.createElement("div");
    el.className = "ui-melding";
    el.setAttribute("role", opties.fout ? "alert" : "status");
    var span = document.createElement("span");
    span.className = "ui-melding__tekst"; span.textContent = tekst;
    el.appendChild(span);
    var m = { el: el, duur: opties.duur || token(opties.actie ? "--ui-melding-duur-actie" : "--ui-melding-duur", 4000) };
    if (opties.actie) {
      var knop = document.createElement("button");
      knop.className = "ui-melding__actie ui-focus"; knop.type = "button"; knop.textContent = opties.actie;
      knop.addEventListener("click", function () { if (opties.opActie) opties.opActie(); sluit(m); });
      el.appendChild(knop);
    }
    function start(x) { clearTimeout(x.klok); x.klok = setTimeout(function () { sluit(x); }, x.duur); }
    bak.appendChild(el); lijst.push(m); herstapel(); start(m);
    return function () { sluit(m); };
  }

  /* ---------- Sheet ---------- */

  // Maakt een <dialog class="ui-sheet"> sleepbaar: omlaag trekken sluit, loslaten voor de
  // drempel laat hem terugveren. Een snelle veeg telt ook. Klik op de achtergrond sluit.
  function sheet(dialog) {
    var startY = 0, startT = 0, dy = 0, sleept = false;
    dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener("pointerdown", function (e) {
      if (e.target.closest("input, textarea, select, button, a, [data-geen-sleep]")) return;
      sleept = true; startY = e.clientY; startT = performance.now(); dy = 0;
      dialog.setPointerCapture(e.pointerId); dialog.setAttribute("data-sleept", "");
    });
    dialog.addEventListener("pointermove", function (e) {
      if (!sleept) return;
      dy = e.clientY - startY;
      // Omhoog trekken geeft steeds meer weerstand.
      dialog.style.transform = "translateY(" + (dy > 0 ? dy : -Math.sqrt(-dy)) + "px)";
    });
    function los() {
      if (!sleept) return; sleept = false;
      dialog.removeAttribute("data-sleept");
      var snelheid = dy / Math.max(1, performance.now() - startT); // px per ms
      dialog.style.transform = "";
      if (dy > dialog.offsetHeight * 0.3 || snelheid > 0.5) dialog.close();
    }
    dialog.addEventListener("pointerup", los);
    dialog.addEventListener("pointercancel", los);
    return dialog;
  }

  /* ================= v0.2 ================= */

  /* ---------- Rij die verdwijnt ---------- */
  // Verpak de rij in <div class="ui-klap"><div>...</div></div>. De rij klapt dicht en wordt
  // daarna verwijderd; de belofte komt terug als dat klaar is.
  function klapWeg(klap) {
    return new Promise(function (ok) {
      klap.setAttribute("data-dicht", "");
      setTimeout(function () { klap.remove(); ok(); }, token("--ui-dur-3", 240) + 20);
    });
  }

  /* ---------- Opmaak in het Nederlands ---------- */
  // Eén plek voor getallen, geld en datums, zodat elk scherm hetzelfde schrijft.
  var nl = "nl-NL";
  var opmaak = {
    getal: function (n, decimalen) { return n.toLocaleString(nl, { minimumFractionDigits: decimalen || 0, maximumFractionDigits: decimalen || 0 }); },
    euro: function (n, metCenten) { return n.toLocaleString(nl, { style: "currency", currency: "EUR", minimumFractionDigits: metCenten === false ? 0 : 2, maximumFractionDigits: metCenten === false ? 0 : 2 }); },
    procent: function (deel, decimalen) { return deel.toLocaleString(nl, { style: "percent", maximumFractionDigits: decimalen || 0 }); },
    // 15 nov 2026; zonder jaar als het dit jaar is.
    datum: function (d) {
      d = new Date(d);
      var o = { day: "numeric", month: "short" };
      if (d.getFullYear() !== new Date().getFullYear()) o.year = "numeric";
      return d.toLocaleDateString(nl, o).replace(".", "");
    },
    // "3 minuten geleden", "gisteren", "over 2 dagen". Ouder dan een week wordt een datum.
    relatief: function (d) {
      var sec = (new Date(d) - Date.now()) / 1000, abs = Math.abs(sec);
      var rtf = new Intl.RelativeTimeFormat(nl, { numeric: "auto" });
      if (abs < 45) return "zojuist";
      if (abs < 3600) return rtf.format(Math.round(sec / 60), "minute");
      if (abs < 86400) return rtf.format(Math.round(sec / 3600), "hour");
      if (abs < 7 * 86400) return rtf.format(Math.round(sec / 86400), "day");
      return opmaak.datum(d);
    }
  };

  /* ---------- Sneltoetsen ---------- */
  // sneltoets("mod+k", fn): mod is Ctrl op Windows en Cmd op de Mac. Losse letters werken
  // niet terwijl iemand in een veld typt.
  function sneltoets(combinatie, doe) {
    var delen = combinatie.toLowerCase().split("+"), toets = delen.pop();
    var wilMod = delen.indexOf("mod") > -1, wilShift = delen.indexOf("shift") > -1;
    document.addEventListener("keydown", function (e) {
      var mod = e.ctrlKey || e.metaKey;
      if (e.key.toLowerCase() !== toets || mod !== wilMod || e.shiftKey !== wilShift) return;
      var t = e.target;
      if (!wilMod && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
      e.preventDefault(); doe(e);
    });
  }

  window.UI = {
    rustig: rustig, telOp: telOp, rolGetal: rolGetal, wisselTekst: wisselTekst, bezig: bezig,
    rijsIn: rijsIn, overgang: overgang, metSkelet: metSkelet, melding: melding, sheet: sheet,
    klapWeg: klapWeg, opmaak: opmaak, sneltoets: sneltoets
  };
})();
