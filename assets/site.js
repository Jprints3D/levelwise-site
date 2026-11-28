(function () {
  "use strict";

  var WAITLIST_URL = 'https://sjwlpdotpwetyflpeosa.supabase.co' + "/rest/v1/site_waitlist";
  var ANON_KEY = 'sb_publishable_sNXlslc-TjkeMltgjE4pQw_Fnm6aZNr';

  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* Mobile bottom-sheet menu */
  var body = document.body;
  var toggle = qs(".nav-toggle");
  var sheet = qs("#nav-sheet");
  var backdrop = qs(".nav-backdrop");
  var closeBtn = qs(".nav-close");
  var lastFocus = null;

  function menuLinks() {
    return qsa("#nav-sheet a, #nav-sheet .nav-close");
  }

  function openMenu() {
    if (!sheet) return;
    lastFocus = document.activeElement;
    body.classList.add("nav-open");
    sheet.hidden = false;
    if (backdrop) backdrop.hidden = false;
    if (toggle) toggle.setAttribute("aria-expanded", "true");
    if (toggle) toggle.setAttribute("aria-label", "Close menu");
    var first = menuLinks()[0];
    if (first) first.focus();
  }

  function closeMenu() {
    if (!sheet) return;
    body.classList.remove("nav-open");
    sheet.hidden = true;
    if (backdrop) backdrop.hidden = true;
    if (toggle) toggle.setAttribute("aria-expanded", "false");
    if (toggle) toggle.setAttribute("aria-label", "Open menu");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function isOpen() { return body.classList.contains("nav-open"); }

  if (toggle && sheet) {
    toggle.addEventListener("click", function () {
      if (isOpen()) closeMenu(); else openMenu();
    });
    if (closeBtn) closeBtn.addEventListener("click", closeMenu);
    if (backdrop) backdrop.addEventListener("click", closeMenu);
    sheet.addEventListener("click", function (e) {
      var a = e.target.closest("a");
      if (a) closeMenu();
    });
    document.addEventListener("keydown", function (e) {
      if (!isOpen()) return;
      if (e.key === "Escape") {
        e.preventDefault();
        closeMenu();
        return;
      }
      if (e.key !== "Tab") return;
      var items = menuLinks();
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  /* Screenshot carousel */
  qsa("[data-carousel]").forEach(function (root) {
    var scroller = qs(".carousel", root);
    if (!scroller) return;
    var prev = qs("[data-prev]", root);
    var next = qs("[data-next]", root);
    function step(dir) {
      var card = qs(".carousel figure", root);
      var w = card ? card.getBoundingClientRect().width + 16 : 300;
      scroller.scrollBy({ left: dir * w, behavior: "smooth" });
    }
    if (prev) prev.addEventListener("click", function () { step(-1); });
    if (next) next.addEventListener("click", function () { step(1); });
  });

  /* Waitlist */
  function setStatus(form, kind, text) {
    var el = qs(".form-status", form);
    if (!el) return;
    el.className = "form-status" + (kind ? " is-" + kind : "");
    el.textContent = text;
  }

  qsa("form.waitlist").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var hp = qs(".hp", form);
      if (hp && hp.value) {
        form.classList.add("is-success");
        setStatus(form, "ok", "You’re on the list. We’ll email you when there’s news.");
        return;
      }
      var emailInput = qs('input[name="email"]', form);
      var platformInput = qs('select[name="platform"]', form);
      var email = (emailInput && emailInput.value || "").trim();
      var platform = (platformInput && platformInput.value) || "both";
      if (!/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/.test(email)) {
        setStatus(form, "err", "Please enter a valid email address.");
        if (emailInput) emailInput.focus();
        return;
      }
      var btn = qs('button[type="submit"]', form);
      if (btn) btn.disabled = true;
      setStatus(form, "", "Saving…");
      fetch(WAITLIST_URL, {
        method: "POST",
        headers: {
          apikey: ANON_KEY,
          Authorization: "Bearer " + ANON_KEY,
          "Content-Type": "application/json",
          Prefer: "return=minimal"
        },
        body: JSON.stringify({
          email: email,
          platform: platform,
          wants_updates: true,
          source: form.getAttribute("data-source") || "site"
        })
      }).then(function (res) {
        if (res.status === 201 || res.status === 409) {
          form.classList.add("is-success");
          setStatus(form, "ok", "You’re on the list. We’ll email you when there’s news.");
          return;
        }
        setStatus(form, "err", "Something went wrong. Please try again, or email LevelwiseSupport@gmail.com.");
        if (btn) btn.disabled = false;
      }).catch(function () {
        setStatus(form, "err", "Something went wrong. Please try again, or email LevelwiseSupport@gmail.com.");
        if (btn) btn.disabled = false;
      });
    });
  });
})();
