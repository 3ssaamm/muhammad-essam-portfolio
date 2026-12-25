(function () {
  "use strict";

  // Cal.com 30-min booking link
  var BOOKING_URL = "https://cal.com/muhammad-essam-kounwb/30min";

  // ---------------------------------------------------------------------------
  // 0. Smooth Liquid Cursor Light Behind Glass & Per-Card Specular Sheen
  // ---------------------------------------------------------------------------
  function initLiquidCursor() {
    var orb = document.getElementById("cursor-orb");
    if (!orb) return;

    var reducedMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var coarsePointer =
      window.matchMedia &&
      window.matchMedia("(pointer: coarse)").matches;

    if (reducedMotion || coarsePointer) return;

    var targetX = window.innerWidth * 0.5;
    var targetY = window.innerHeight * 0.35;
    var currentX = targetX;
    var currentY = targetY;
    var rafId = null;

    function tick() {
      currentX += (targetX - currentX) * 0.11;
      currentY += (targetY - currentY) * 0.11;
      orb.style.transform =
        "translate3d(" +
        currentX.toFixed(1) +
        "px, " +
        currentY.toFixed(1) +
        "px, 0)";

      if (Math.abs(targetX - currentX) > 0.3 || Math.abs(targetY - currentY) > 0.3) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }

    document.addEventListener(
      "pointermove",
      function (e) {
        targetX = e.clientX;
        targetY = e.clientY;
        if (!rafId) {
          rafId = window.requestAnimationFrame(tick);
        }

        var tile = e.target && e.target.closest ? e.target.closest(".tile") : null;
        if (tile) {
          var rect = tile.getBoundingClientRect();
          tile.style.setProperty("--mx", (e.clientX - rect.left).toFixed(0) + "px");
          tile.style.setProperty("--my", (e.clientY - rect.top).toFixed(0) + "px");
        }
      },
      { passive: true }
    );
  }

  // ---------------------------------------------------------------------------
  // 1. Real Screenshot Switcher (Balance Portal + UpSkill Academy, Desktop + Mobile)
  // ---------------------------------------------------------------------------
  function swapImageWithFade(imgEl, nextSrc, timerRef) {
    if (!imgEl || !nextSrc || imgEl.getAttribute("src") === nextSrc) return timerRef;
    if (timerRef) window.clearTimeout(timerRef);
    imgEl.classList.add("is-swapping");
    return window.setTimeout(function () {
      var clearSwap = function () {
        imgEl.classList.remove("is-swapping");
      };
      imgEl.onload = clearSwap;
      imgEl.src = nextSrc;
      if (imgEl.complete) clearSwap();
      window.setTimeout(clearSwap, 180);
    }, 110);
  }

  function initShotSwitcher(cfg) {
    var switcher = document.getElementById(cfg.switchId);
    var previewImg = document.getElementById(cfg.imgId);
    var zoomBtn = document.getElementById(cfg.zoomId);
    var phoneImg = cfg.phoneImgId ? document.getElementById(cfg.phoneImgId) : null;
    var phoneZoom = cfg.phoneZoomId ? document.getElementById(cfg.phoneZoomId) : null;
    var desktopFrame = cfg.desktopFrameId ? document.getElementById(cfg.desktopFrameId) : null;
    var sheetsPair = cfg.sheetsPairId ? document.getElementById(cfg.sheetsPairId) : null;
    var urlBar = document.getElementById(cfg.urlBarId);
    var capLabel = document.getElementById(cfg.capId);

    if (!switcher || !previewImg || !zoomBtn) return;

    var hostCard = switcher.closest(".project-card") || switcher;
    var stageEl = hostCard ? hostCard.querySelector(".website-device-stage") : null;
    var desktopTimer = null;
    var phoneTimer = null;
    var preloaded = false;

    function preloadAll() {
      if (preloaded) return;
      preloaded = true;
      switcher.querySelectorAll("[" + cfg.attrShot + "]").forEach(function (btn) {
        if (btn.classList.contains("is-active")) return;
        var s = btn.getAttribute(cfg.attrShot);
        var p = cfg.attrPhone ? btn.getAttribute(cfg.attrPhone) : null;
        if (s && s !== "sheets-mode") {
          var preS = new Image();
          preS.src = s;
        }
        if (p) {
          var preP = new Image();
          preP.src = p;
        }
      });
      if (sheetsPair) {
        sheetsPair.querySelectorAll("img").forEach(function (im) {
          var src = im.getAttribute("src");
          if (src) {
            var pre = new Image();
            pre.src = src;
          }
        });
      }
    }

    // Warm non-active tab assets on user intent (hover/focus/touch) instead of blocking initial load
    ["pointerenter", "focusin", "touchstart"].forEach(function (evName) {
      hostCard.addEventListener(evName, preloadAll, { once: true, passive: true });
    });

    if (cfg.preloadOnIdle) {
      var scheduleIdle = function () {
        if (typeof window.requestIdleCallback === "function") {
          window.requestIdleCallback(preloadAll, { timeout: 2500 });
        } else {
          window.setTimeout(preloadAll, 1200);
        }
      };
      if (document.readyState === "complete") {
        scheduleIdle();
      } else {
        window.addEventListener("load", scheduleIdle, { once: true });
      }
    }

    switcher.querySelectorAll("[" + cfg.attrShot + "]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var shot = btn.getAttribute(cfg.attrShot);
        var phoneShot = cfg.attrPhone ? btn.getAttribute(cfg.attrPhone) : null;
        var cap = btn.getAttribute(cfg.attrCap) || cfg.defaultCap;
        if (!shot) return;

        switcher.querySelectorAll("[" + cfg.attrShot + "]").forEach(function (b) {
          var active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-selected", active ? "true" : "false");
        });

        if (btn.getAttribute("data-portal-sheets") === "true" && sheetsPair && desktopFrame) {
          if (capLabel) capLabel.textContent = cap;
          desktopFrame.hidden = true;
          if (phoneZoom) phoneZoom.hidden = true;
          sheetsPair.hidden = false;
          if (stageEl) stageEl.classList.add("is-sheets-mode");
          return;
        }

        if (sheetsPair && desktopFrame) {
          desktopFrame.hidden = false;
          if (phoneZoom) phoneZoom.hidden = false;
          sheetsPair.hidden = true;
          if (stageEl) stageEl.classList.remove("is-sheets-mode");
        }

        zoomBtn.setAttribute("data-lightbox", shot);
        zoomBtn.setAttribute("data-caption", cap);
        var urlKey = shot.replace(/^\.\.\//, "").replace(/\?.*$/, "");
        if (urlBar) urlBar.textContent = cfg.urlLabels[urlKey] || cfg.defaultUrl;
        if (capLabel) capLabel.textContent = cap;

        desktopTimer = swapImageWithFade(previewImg, shot, desktopTimer);

        if (phoneImg && phoneShot) {
          if (phoneZoom) {
            phoneZoom.setAttribute("data-lightbox", phoneShot);
            phoneZoom.setAttribute("data-caption", cap + " (Mobile)");
          }
          phoneTimer = swapImageWithFade(phoneImg, phoneShot, phoneTimer);
        }
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 3. Global Screenshot Lightbox Modal & Focus Trap Helper
  // ---------------------------------------------------------------------------
  function createFocusTrap(modalEl, closeFn) {
    var lastFocused = null;

    function getFocusable() {
      return Array.prototype.slice
        .call(
          modalEl.querySelectorAll(
            'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        )
        .filter(function (el) {
          return !el.hidden && el.offsetParent !== null;
        });
    }

    document.addEventListener("keydown", function (e) {
      if (modalEl.hidden) return;
      if (e.key === "Escape") {
        e.preventDefault();
        closeFn();
        return;
      }
      if (e.key !== "Tab") return;

      var focusable = getFocusable();
      if (!focusable.length) {
        e.preventDefault();
        return;
      }
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !modalEl.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !modalEl.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    });

    return {
      focusFirst: function () {
        window.requestAnimationFrame(function () {
          var focusable = getFocusable();
          if (focusable.length) focusable[0].focus();
        });
      },
      activate: function () {
        lastFocused = document.activeElement;
        this.focusFirst();
      },
      deactivate: function () {
        if (lastFocused && typeof lastFocused.focus === "function") {
          lastFocused.focus();
        }
        lastFocused = null;
      }
    };
  }

  function initLightbox() {
    var modal = document.getElementById("image-lightbox");
    var closeBtn = document.getElementById("close-lightbox");
    var imgEl = document.getElementById("lightbox-img");
    var capEl = document.getElementById("lightbox-caption");

    if (!modal || !imgEl || !capEl) return;

    var trap = createFocusTrap(modal, closeLightbox);

    function openLightbox(src, caption) {
      imgEl.src = src;
      capEl.textContent = caption || "Screenshot Preview";
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      trap.activate();
    }

    function closeLightbox() {
      modal.hidden = true;
      document.body.style.overflow = "";
      trap.deactivate();
    }

    document.querySelectorAll("[data-lightbox]").forEach(function (trigger) {
      trigger.addEventListener("click", function () {
        var src = trigger.getAttribute("data-lightbox");
        var cap = trigger.getAttribute("data-caption");
        if (src) openLightbox(src, cap);
      });
    });

    if (closeBtn) closeBtn.addEventListener("click", closeLightbox);

    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeLightbox();
    });
  }

  function initVideoModal() {
    var modal = document.getElementById("video-modal");
    var closeBtn = document.getElementById("close-video-modal");
    var titleEl = document.getElementById("video-modal-title");
    var videoEl = document.getElementById("walkthrough-video");

    if (!modal || !videoEl) return;

    var trap = createFocusTrap(modal, closeVideo);

    function openVideo(src, title) {
      if (videoEl.getAttribute("src") !== src) {
        videoEl.src = src;
        videoEl.load();
      }
      if (titleEl) titleEl.textContent = title || "Walkthrough Video";
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      trap.activate();
      var playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(function () {});
      }
    }

    function closeVideo() {
      videoEl.pause();
      modal.hidden = true;
      document.body.style.overflow = "";
      trap.deactivate();
    }

    document.querySelectorAll("[data-video-src]").forEach(function (trigger) {
      trigger.addEventListener("click", function () {
        var src = trigger.getAttribute("data-video-src");
        var title = trigger.getAttribute("data-video-title");
        if (src) openVideo(src, title);
      });
    });

    if (closeBtn) closeBtn.addEventListener("click", closeVideo);

    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeVideo();
    });
  }

  // ---------------------------------------------------------------------------
  // 4. Cal.com Booking Links (passes clicked service scope via ?notes=)
  // ---------------------------------------------------------------------------
  function initBookingLinks() {
    var SCOPE_NOTES = {
      "Messy Sheet": "Interested in: Messy Sheet Rescue (Starting at $250)",
      "Sheet Automation": "Interested in: Automated Sheet System (Starting at $600)",
      "Website / Portal": "Interested in: Sheet + Custom Web Portal (Starting at $1,500)"
    };

    function buildBookingUrl(scope) {
      if (!scope) return BOOKING_URL;
      var note = SCOPE_NOTES[scope] || ("Interested in: " + scope);
      var sep = BOOKING_URL.indexOf("?") === -1 ? "?" : "&";
      return BOOKING_URL + sep + "notes=" + encodeURIComponent(note);
    }

    document.querySelectorAll(".js-open-booking").forEach(function (trigger) {
      trigger.addEventListener("click", function () {
        var url = buildBookingUrl(trigger.getAttribute("data-booking-scope"));
        window.open(url, "_blank", "noopener,noreferrer");
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 5. Linear / Stripe Precision Scroll Reveals, Vertical Parallax & Tilt Motion
  // ---------------------------------------------------------------------------
  function initMotionSystem() {
    var reducedMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    var coarsePointer =
      window.matchMedia &&
      window.matchMedia("(pointer: coarse)").matches;

    document.documentElement.classList.add("has-motion");

    // 5a. Top Emerald Scroll-Progress Hairline + Header Scrolled State
    var progressBar = document.createElement("div");
    progressBar.className = "scroll-progress-bar";
    progressBar.setAttribute("aria-hidden", "true");
    document.body.appendChild(progressBar);

    var header = document.querySelector(".bento-header");

    // 5b. Tag & Stagger Reveal Targets
    var singleSelectors = [
      ".tile-hero",
      ".tile-hero-figure",
      ".section-header",
      ".tile-about",
      ".testimonial-card",
      ".tile-capabilities",
      ".tile-direct",
      ".products-intro",
      ".project-card"
    ];
    singleSelectors.forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el) {
        if (!el.hasAttribute("data-reveal")) {
          el.setAttribute("data-reveal", "");
        }
      });
    });

    var heroFig = document.querySelector(".tile-hero-figure");
    if (heroFig) heroFig.style.setProperty("--reveal-delay", "160ms");

    document.querySelectorAll(".preview-tile").forEach(function (el, idx) {
      el.setAttribute("data-reveal", "");
      el.style.setProperty("--reveal-delay", (idx % 4) * 120 + "ms");
    });

    document.querySelectorAll(".package-card").forEach(function (el, idx) {
      el.setAttribute("data-reveal", "");
      el.style.setProperty("--reveal-delay", idx * 110 + "ms");
    });

    document.querySelectorAll("#faq .faq-item").forEach(function (el, idx) {
      el.setAttribute("data-reveal", "");
      el.style.setProperty("--reveal-delay", idx * 80 + "ms");
    });

    document.querySelectorAll(".footer-grid > div").forEach(function (el, idx) {
      el.setAttribute("data-reveal", "");
      el.style.setProperty("--reveal-delay", idx * 95 + "ms");
    });

    var revealEls = Array.prototype.slice.call(
      document.querySelectorAll("[data-reveal]")
    );
    var revealsReady = false;

    function updateRevealStates() {
      var vh = window.innerHeight || document.documentElement.clientHeight || 800;
      var headerH = header ? header.getBoundingClientRect().height : 68;
      var enterBottomLimit = vh * 0.94;
      var enterTopLimit = Math.max(40, headerH - 20);
      var exitTopLimit = Math.min(20, headerH - 48);
      var exitBottomLimit = vh + 12;

      revealEls.forEach(function (el) {
        var rect = el.getBoundingClientRect();
        if (el.classList.contains("is-revealed")) {
          if (rect.bottom <= exitTopLimit) {
            el.classList.remove("is-revealed");
            el.classList.add("reveal-from-top");
          } else if (rect.top >= exitBottomLimit) {
            el.classList.remove("is-revealed");
            el.classList.remove("reveal-from-top");
          }
        } else {
          if (rect.bottom <= exitTopLimit) {
            el.classList.add("reveal-from-top");
          } else if (rect.top >= exitBottomLimit) {
            el.classList.remove("reveal-from-top");
          } else if (rect.top <= enterBottomLimit && rect.bottom >= enterTopLimit) {
            el.classList.add("is-revealed");
          }
        }
      });
    }

    // 5c. Scroll Progress + Vertical-Only Parallax (Products Phones & Hero SVG Layers)
    var parallaxPhones = Array.prototype.slice.call(
      document.querySelectorAll(".website-device-stage .iphone-solid-btn")
    );
    var heroLayers = [
      { el: document.getElementById("svg-layer-1"), factor: 16 },
      { el: document.getElementById("svg-layer-2"), factor: 6 },
      { el: document.getElementById("svg-layer-3"), factor: -16 }
    ].filter(function (item) {
      return Boolean(item.el);
    });

    var scrollTicking = false;
    function updateScrollEffects() {
      scrollTicking = false;
      var scrollY = window.scrollY || window.pageYOffset || 0;
      var docHeight = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      var progress = Math.min(Math.max(scrollY / docHeight, 0), 1);
      progressBar.style.transform = "scaleX(" + progress.toFixed(4) + ")";

      if (header) {
        header.classList.toggle("is-scrolled", scrollY > 24);
      }

      if (revealsReady) {
        updateRevealStates();
      }

      if (!coarsePointer) {
        var vh = window.innerHeight || 900;
        var midScreen = vh * 0.5;
        parallaxPhones.forEach(function (phone) {
          var rect = phone.getBoundingClientRect();
          var center = rect.top + rect.height * 0.5;
          var norm = Math.max(-1, Math.min(1, (center - midScreen) / vh));
          phone.style.setProperty("--py", (norm * 34).toFixed(1) + "px");
        });

        var heroNorm = Math.min(1, scrollY / Math.max(vh * 0.85, 360));
        heroLayers.forEach(function (item) {
          item.el.setAttribute(
            "transform",
            "translate(0 " + (heroNorm * item.factor).toFixed(1) + ")"
          );
        });
      }
    }

    function scheduleScrollUpdate() {
      if (!scrollTicking) {
        scrollTicking = true;
        window.requestAnimationFrame(updateScrollEffects);
      }
    }

    window.addEventListener("scroll", scheduleScrollUpdate, { passive: true });
    window.addEventListener("resize", scheduleScrollUpdate, { passive: true });
    window.addEventListener("hashchange", scheduleScrollUpdate);

    updateScrollEffects();
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        revealsReady = true;
        updateRevealStates();
      });
    });

    // 5d. Subtle 3D Liquid-Glass Card Tilt & Magnetic Primary CTA
    if (!coarsePointer) {
      document.querySelectorAll(".preview-tile").forEach(function (card) {
        card.addEventListener("pointermove", function (e) {
          var r = card.getBoundingClientRect();
          if (!r.width || !r.height) return;
          var nx = (e.clientX - r.left) / r.width - 0.5;
          var ny = (e.clientY - r.top) / r.height - 0.5;
          card.style.setProperty("--rx", (-ny * 11).toFixed(2) + "deg");
          card.style.setProperty("--ry", (nx * 11).toFixed(2) + "deg");
          card.style.setProperty("--ty", "-8px");
        });
        card.addEventListener("pointerleave", function () {
          card.style.setProperty("--rx", "0deg");
          card.style.setProperty("--ry", "0deg");
          card.style.setProperty("--ty", "0px");
        });
      });

      document.querySelectorAll(".btn-primary").forEach(function (btn) {
        btn.addEventListener("pointermove", function (e) {
          var r = btn.getBoundingClientRect();
          if (!r.width || !r.height) return;
          var nx = (e.clientX - r.left) / r.width - 0.5;
          var ny = (e.clientY - r.top) / r.height - 0.5;
          btn.style.setProperty("--mag-x", (nx * 10).toFixed(1) + "px");
          btn.style.setProperty("--mag-y", (ny * 8).toFixed(1) + "px");
        });
        btn.addEventListener("pointerleave", function () {
          btn.style.setProperty("--mag-x", "0px");
          btn.style.setProperty("--mag-y", "0px");
        });
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 6. Mobile Navigation Drawer
  // ---------------------------------------------------------------------------
  function initMobileNav() {
    var header = document.querySelector(".bento-header");
    var btn = document.getElementById("mobile-menu-btn");
    var nav = document.getElementById("primary-nav");
    if (!header || !btn || !nav) return;

    function setOpen(open) {
      header.classList.toggle("is-menu-open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    }

    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      setOpen(!header.classList.contains("is-menu-open"));
    });

    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        setOpen(false);
      });
    });

    document.addEventListener("click", function (e) {
      if (header.classList.contains("is-menu-open") && !header.contains(e.target)) {
        setOpen(false);
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && header.classList.contains("is-menu-open")) {
        setOpen(false);
      }
    });

    window.addEventListener(
      "resize",
      function () {
        if (window.innerWidth > 768 && header.classList.contains("is-menu-open")) {
          setOpen(false);
        }
      },
      { passive: true }
    );
  }

  // ---------------------------------------------------------------------------
  // 7. Hash Scroll Offset for Fixed Header
  // ---------------------------------------------------------------------------
  function initHashScrollFix() {
    function scrollToHash() {
      var hash = window.location.hash;
      if (!hash || hash.length < 2) return;
      var target = document.getElementById(hash.slice(1));
      if (!target) return;
      var header = document.querySelector(".bento-header, .site-header");
      var headerH = header ? header.getBoundingClientRect().height : 69;
      var top = target.getBoundingClientRect().top + window.scrollY - headerH - 14;
      window.scrollTo({ top: Math.max(0, top), behavior: "auto" });
    }

    if (document.readyState === "complete") {
      scrollToHash();
    } else {
      window.addEventListener("load", scrollToHash);
    }
    window.addEventListener("hashchange", scrollToHash);
  }

  // ---------------------------------------------------------------------------
  // 7. Industry Solutions Dual Opposing Marquee (Magic UI Style)
  // ---------------------------------------------------------------------------
  function initIndustryMarquee() {
    var cloud = document.querySelector(".pill-cloud");
    if (!cloud || document.getElementById("s1-marquee-wrap")) return;

    var items = Array.prototype.slice
      .call(cloud.querySelectorAll(".cap-pill"))
      .map(function (el) {
        return el.textContent.trim();
      });
    if (!items.length) return;

    var mid = Math.ceil(items.length / 2);
    var rowAItems = items.slice(0, mid);
    var rowBItems = items.slice(mid);

    var wrap = document.createElement("div");
    wrap.id = "s1-marquee-wrap";
    wrap.className = "s1-marquee-wrap";
    wrap.setAttribute("aria-label", "Solutions across industries");

    function makeRow(list, cls) {
      var row = document.createElement("div");
      row.className = "s1-marquee-row " + cls;
      var repeated = list.concat(list);
      repeated.forEach(function (label, idx) {
        var span = document.createElement("span");
        span.className = "s1-marquee-item";
        span.textContent = label;
        if (idx >= list.length) span.setAttribute("aria-hidden", "true");
        row.appendChild(span);
      });
      return row;
    }

    wrap.appendChild(makeRow(rowAItems, "s1-marquee-row-a"));
    wrap.appendChild(makeRow(rowBItems, "s1-marquee-row-b"));
    cloud.parentNode.insertBefore(wrap, cloud.nextSibling);
    cloud.classList.add("is-marquee-ready");
  }

  // ---------------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------------
  document.addEventListener("DOMContentLoaded", function () {
    initMotionSystem();
    initMobileNav();
    initLiquidCursor();
    initIndustryMarquee();
    initShotSwitcher({
      switchId: "portal-view-switch",
      imgId: "portal-preview-img",
      zoomId: "portal-zoom-trigger",
      desktopFrameId: "portal-desktop-frame",
      sheetsPairId: "portal-sheets-pair",
      phoneImgId: "portal-phone-img",
      phoneZoomId: "portal-phone-trigger",
      urlBarId: "portal-url-bar",
      capId: "portal-caption-label",
      attrShot: "data-portal-shot",
      attrPhone: "data-portal-phone",
      attrCap: "data-portal-cap",
      preloadOnIdle: true,
      defaultUrl: "AYOAH Balance Portal · Fleet Overview",
      defaultCap: "Balance Portal",
      urlLabels: {
        "assets/work/portal-overview.webp": "AYOAH Balance Portal · Fleet Overview",
        "assets/work/portal-payroll.webp": "AYOAH Balance Portal · Weekly Payroll",
        "assets/work/portal-daily.webp": "AYOAH Balance Portal · Daily Balances",
        "assets/work/portal-dispatch.webp": "AYOAH Balance Portal · Dispatch Payroll & Efficiency"
      }
    });
    initShotSwitcher({
      switchId: "upskill-view-switch",
      imgId: "upskill-preview-img",
      zoomId: "upskill-zoom-trigger",
      phoneImgId: "upskill-phone-img",
      phoneZoomId: "upskill-phone-trigger",
      urlBarId: "upskill-url-bar",
      capId: "upskill-caption-label",
      attrShot: "data-upskill-shot",
      attrPhone: "data-upskill-phone",
      attrCap: "data-upskill-cap",
      defaultUrl: "UpSkill Academy · Live Website",
      defaultCap: "UpSkill Academy",
      urlLabels: {
        "assets/work/upskill-live-desktop.webp": "UpSkill Academy · Live Website",
        "assets/work/upskill-portal-live.webp": "UpSkill Academy · Portal Login",
        "assets/work/upskill-trainee.webp": "UpSkill Academy · Trainee Workspace",
        "assets/work/upskill-instructor.webp": "UpSkill Academy · Instructor Studio"
      }
    });
    initLightbox();
    initVideoModal();
    initBookingLinks();
    initHashScrollFix();
  });
})();
