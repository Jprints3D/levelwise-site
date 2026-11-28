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

  /* Sticky screenshot story: rAF + IntersectionObserver, transform/opacity only */
  (function initStory() {
    var pin = qs("[data-story]");
    if (!pin) return;
    var motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;

    var sticky = qs(".story-sticky", pin);
    var shots = qsa("[data-story-shot]", pin);
    var captions = qsa("[data-story-caption]", pin);
    var dots = qsa("[data-story-dot]", pin);
    var bar = qs("[data-story-bar]", pin);
    if (!sticky || shots.length < 2) return;

    var n = shots.length;
    var ticking = false;
    var active = false;
    var lastIdx = -1;

    function headerH() {
      var h = qs(".site-header");
      return h ? h.getBoundingClientRect().height : 64;
    }
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

    function apply(p) {
      var x = p * (n - 1);
      var i0 = Math.floor(x);
      if (i0 >= n - 1) { i0 = n - 2; x = n - 1; }
      if (i0 < 0) i0 = 0;
      var t = x - i0;
      var i, el, op, sc, ty;
      for (i = 0; i < n; i++) {
        el = shots[i];
        op = 0; sc = 1; ty = 0;
        if (i === i0) {
          op = 1 - t;
          sc = 1 + 0.03 * t;
          ty = -8 * t;
        } else if (i === i0 + 1) {
          op = t;
          sc = 1.045 - 0.045 * t;
          ty = 12 * (1 - t);
        }
        el.style.opacity = op > 0.002 ? String(op) : "0";
        el.style.transform = "translate3d(0," + ty.toFixed(2) + "px,0) scale(" + sc.toFixed(4) + ")";
      }
      if (bar) bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
      var idx = Math.round(x);
      if (idx !== lastIdx) {
        lastIdx = idx;
        for (i = 0; i < captions.length; i++) {
          var on = i === idx;
          captions[i].classList.toggle("is-active", on);
          captions[i].setAttribute("aria-hidden", on ? "false" : "true");
        }
        for (i = 0; i < dots.length; i++) {
          dots[i].classList.toggle("is-on", i === idx);
          if (i === idx) dots[i].setAttribute("aria-current", "true");
          else dots[i].removeAttribute("aria-current");
        }
      }
    }

    function measure() {
      var range = pin.offsetHeight - sticky.offsetHeight;
      if (range <= 0) { apply(0); return; }
      var p = clamp((headerH() - pin.getBoundingClientRect().top) / range, 0, 1);
      apply(p);
    }

    function onScroll() {
      if (!active || ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        ticking = false;
        if (active) measure();
      });
    }

    if (typeof IntersectionObserver === "function") {
      var io = new IntersectionObserver(function (entries) {
        active = !!(entries[0] && entries[0].isIntersecting);
        var i;
        if (active) {
          for (i = 0; i < n; i++) shots[i].style.willChange = "transform, opacity";
          if (bar) bar.style.willChange = "transform";
          measure();
        } else {
          for (i = 0; i < n; i++) shots[i].style.willChange = "auto";
          if (bar) bar.style.willChange = "auto";
        }
      }, { rootMargin: "200px 0px" });
      io.observe(pin);
    } else {
      active = true;
      measure();
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    function scrollToStep(i) {
      var range = pin.offsetHeight - sticky.offsetHeight;
      var abs = pin.getBoundingClientRect().top + window.pageYOffset;
      var p = i / Math.max(1, n - 1);
      window.scrollTo({ top: abs - headerH() + p * range, behavior: "smooth" });
    }
    dots.forEach(function (dot, i) {
      dot.addEventListener("click", function () { scrollToStep(i); });
    });

    apply(0);
  })();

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
