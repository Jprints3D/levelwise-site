(function () {
  "use strict";

  var WAITLIST_URL = 'https://sjwlpdotpwetyflpeosa.supabase.co' + "/rest/v1/site_waitlist";
  var ANON_KEY = 'sb_publishable_sNXlslc-TjkeMltgjE4pQw_Fnm6aZNr';

  /* Set this to the Google Play listing URL at launch, e.g.
     "https://play.google.com/store/apps/details?id=com.jacob.levelwise"
     Until then the official Play badge scrolls to the Android waitlist. */
  var PLAY_LISTING_URL = "";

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

  /* Platform chips: Android / iPhone, one or both */
  function setChips(form, androidOn, iosOn) {
    if (!form) return;
    qsa("[data-chip]", form).forEach(function (chip) {
      var key = chip.getAttribute("data-chip");
      var on = key === "android" ? androidOn : key === "ios" ? iosOn : chip.getAttribute("aria-pressed") === "true";
      chip.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function platformFromChips(form) {
    var android = false, ios = false;
    qsa("[data-chip]", form).forEach(function (chip) {
      if (chip.getAttribute("aria-pressed") !== "true") return;
      if (chip.getAttribute("data-chip") === "android") android = true;
      if (chip.getAttribute("data-chip") === "ios") ios = true;
    });
    if (android && ios) return "both";
    if (android) return "android";
    if (ios) return "ios";
    return "";
  }

  qsa("form.waitlist").forEach(function (form) {
    qsa("[data-chip]", form).forEach(function (chip) {
      chip.addEventListener("click", function () {
        var turningOff = chip.getAttribute("aria-pressed") === "true";
        if (turningOff && platformFromChips(form) !== "both") return; // keep at least one
        chip.setAttribute("aria-pressed", turningOff ? "false" : "true");
      });
    });
  });

  /* Official Play badge: waitlist until PLAY_LISTING_URL is set */
  function waitlistRoot() {
    return document.getElementById("notify") || qs("footer form.waitlist") || qs("form.waitlist");
  }

  function openWaitlist() {
    var dest = waitlistRoot();
    if (!dest) return;
    var form = dest.matches && dest.matches("form") ? dest : qs("form.waitlist", dest) || dest.querySelector("form") || dest;
    setChips(form, true, false);
    dest.scrollIntoView({ behavior: "smooth", block: "center" });
    var email = qs('input[name="email"]', form);
    if (email) {
      window.setTimeout(function () { email.focus(); }, 350);
    }
  }

  qsa("[data-play-badge]").forEach(function (el) {
    var label = qs(".play-coming-soon", el);
    if (PLAY_LISTING_URL) {
      el.setAttribute("href", PLAY_LISTING_URL);
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener");
      el.setAttribute("aria-label", "Get it on Google Play");
      if (label) label.hidden = true;
      return;
    }
    el.addEventListener("click", function (e) {
      e.preventDefault();
      openWaitlist(el);
    });
  });

  /* Hero demo video: respect reduced motion */
  qsa("video.hero-video").forEach(function (video) {
    var motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function apply() {
      if (motion.matches) {
        video.pause();
        video.removeAttribute("autoplay");
        video.setAttribute("hidden", "");
      } else {
        video.removeAttribute("hidden");
        var play = video.play();
        if (play && play.catch) play.catch(function () {});
      }
    }
    apply();
    if (motion.addEventListener) motion.addEventListener("change", apply);
    else if (motion.addListener) motion.addListener(apply);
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
      var hp = qs("input.hp", form);
      if (hp && hp.value) {
        form.classList.add("is-success");
        setStatus(form, "ok", "You’re on the list.");
        return;
      }
      var emailInput = qs('input[name="email"]', form);
      var email = (emailInput && emailInput.value || "").trim();
      var platform = platformFromChips(form) || "both";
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
          setStatus(form, "ok", "You’re on the list.");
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
