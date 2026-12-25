(function () {
  "use strict";

  // Optional: paste your Cal.com or Calendly 30-min booking link here to open directly
  var BOOKING_URL = "https://cal.com/muhammad-essam-kounwb/30min";
  // Optional: paste your deployed Apps Script Web App URL (apps-script/inquiry-endpoint.gs)
  var INQUIRY_ENDPOINT = "https://script.google.com/macros/s/AKfycbzdtQA5PVlMQ0aqtE0y9HMMPAKHqq51xwKVx7A7gEWjhqWJlcNtc7XOJ9DmhHvSe7fz/exec";
  var CONTACT_EMAIL = "muhammad.essam811@gmail.com";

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
  // 4. Free 30-Min Inquiry Booking Modal
  // ---------------------------------------------------------------------------
  function initBookingModal() {
    var modal = document.getElementById("booking-modal");
    var closeBtn = document.getElementById("close-booking-modal");
    var form = document.getElementById("booking-form");
    var confirmBox = document.getElementById("booking-confirm");
    var pillsGroup = document.getElementById("booking-scope-pills");
    var nameInput = document.getElementById("book-name");
    var emailInput = document.getElementById("book-email");
    var monthLabel = document.getElementById("book-month-label");
    var tzBtn = document.getElementById("book-tz-btn");
    var tzLabel = document.getElementById("book-tz-label");
    var tzPopover = document.getElementById("book-tz-popover");
    var tzSearch = document.getElementById("book-tz-search");
    var tzList = document.getElementById("book-tz-list");
    var weekPrevBtn = document.getElementById("book-week-prev");
    var weekNextBtn = document.getElementById("book-week-next");
    var dayStrip = document.getElementById("book-day-strip");
    var clockWrap = document.querySelector(".clock-dial-wrap");
    var clockSvg = document.getElementById("book-clock-svg");
    var clockTicks = document.getElementById("book-clock-ticks");
    var clockHourHand = document.getElementById("book-clock-hour");
    var clockMinHand = document.getElementById("book-clock-min");
    var wheelHourEl = document.getElementById("wheel-hour");
    var wheelMinEl = document.getElementById("wheel-min");
    var wheelAmpmEl = document.getElementById("wheel-ampm");
    var scheduleSummary = document.getElementById("book-schedule-summary");
    var notesInput = document.getElementById("book-notes");
    var summaryEl = document.getElementById("booking-summary-text");
    var kickerEl = document.getElementById("booking-confirm-kicker");
    var directStatus = document.getElementById("booking-direct-status");
    var fallbackActions = document.getElementById("booking-fallback-actions");
    var successActions = document.getElementById("booking-success-actions");
    var doneBtn = document.getElementById("booking-done-btn");
    var gmailLink = document.getElementById("booking-gmail-link");
    var mailtoLink = document.getElementById("booking-mailto-link");
    var copyBtn = document.getElementById("booking-copy-btn");
    var editBtn = document.getElementById("booking-edit-btn");
    var copyStatus = document.getElementById("booking-copy-status");

    if (!modal || !form || !confirmBox) return;

    var selectedScope = "Messy Sheet";
    var lastSummaryText = "";
    var didDirectSend = false;
    var defaultKicker = kickerEl ? kickerEl.textContent : "Inquiry Ready to Send";

    function handleModalEscape() {
      if (tzPopover && !tzPopover.hidden) {
        closeTzPopover();
        if (tzBtn) tzBtn.focus();
        return;
      }
      closeBooking();
    }

    var trap = createFocusTrap(modal, handleModalEscape);

    var HOURS = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"];
    var MINS = ["00", "30"];
    var AMPMS = ["AM", "PM"];
    var ITEM_H = 40;
    var FALLBACK_TIMEZONES = [
      "UTC", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles",
      "America/Toronto", "America/Sao_Paulo", "Europe/London", "Europe/Paris", "Europe/Berlin",
      "Europe/Amsterdam", "Europe/Madrid", "Europe/Rome", "Europe/Istanbul", "Africa/Cairo",
      "Africa/Johannesburg", "Asia/Riyadh", "Asia/Dubai", "Asia/Kolkata", "Asia/Singapore",
      "Asia/Tokyo", "Asia/Seoul", "Australia/Sydney", "Pacific/Auckland"
    ];

    var detectedTz = "UTC";
    try {
      var resolvedTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (resolvedTz) detectedTz = resolvedTz;
    } catch (_) {}
    var selectedTz = detectedTz;

    function buildTimezoneCatalog() {
      var raw = [];
      try {
        if (typeof Intl.supportedValuesOf === "function") {
          raw = Intl.supportedValuesOf("timeZone");
        }
      } catch (_) {}
      if (!raw || !raw.length) raw = FALLBACK_TIMEZONES.slice();
      var seen = {};
      var ordered = [];
      if (detectedTz) {
        seen[detectedTz] = true;
        ordered.push(detectedTz);
      }
      raw.forEach(function (tz) {
        if (!seen[tz]) {
          seen[tz] = true;
          ordered.push(tz);
        }
      });
      return ordered;
    }

    var ALL_TIMEZONES = buildTimezoneCatalog();

    function getTzOffsetLabel(tz) {
      try {
        var parts = new Intl.DateTimeFormat("en-US", {
          timeZone: tz,
          timeZoneName: "shortOffset"
        }).formatToParts(new Date());
        for (var i = 0; i < parts.length; i += 1) {
          if (parts[i].type === "timeZoneName") return parts[i].value;
        }
      } catch (_) {}
      return "";
    }

    function updateTzButton() {
      if (tzLabel) tzLabel.textContent = selectedTz;
    }

    function openTzPopover() {
      if (!tzPopover) return;
      tzPopover.hidden = false;
      if (tzBtn) tzBtn.setAttribute("aria-expanded", "true");
      if (tzSearch) {
        tzSearch.value = "";
        renderTzList("");
        tzSearch.focus();
      }
    }

    function closeTzPopover() {
      if (!tzPopover) return;
      tzPopover.hidden = true;
      if (tzBtn) tzBtn.setAttribute("aria-expanded", "false");
    }

    function renderTzList(query) {
      if (!tzList) return;
      tzList.innerHTML = "";
      var q = (query || "").trim().toLowerCase().replace(/\s+/g, "_");
      var matches = ALL_TIMEZONES.filter(function (tz) {
        if (!q) return true;
        var norm = tz.toLowerCase();
        return norm.indexOf(q) !== -1 || norm.replace(/_/g, " ").indexOf((query || "").trim().toLowerCase()) !== -1;
      }).slice(0, 60);

      if (!matches.length) {
        var empty = document.createElement("span");
        empty.className = "muted-xs";
        empty.textContent = "No matching timezones.";
        tzList.appendChild(empty);
        return;
      }

      matches.forEach(function (tz) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tz-option";
        btn.setAttribute("role", "option");
        btn.setAttribute("data-tz", tz);
        var isSel = tz === selectedTz;
        btn.setAttribute("aria-selected", isSel ? "true" : "false");
        if (isSel) btn.classList.add("is-active");

        var nameSpan = document.createElement("span");
        nameSpan.textContent = tz === detectedTz ? tz + " (Detected)" : tz.replace(/_/g, " ");

        var offSpan = document.createElement("span");
        offSpan.className = "tz-offset";
        offSpan.textContent = getTzOffsetLabel(tz);

        btn.appendChild(nameSpan);
        btn.appendChild(offSpan);

        btn.addEventListener("click", function () {
          selectedTz = tz;
          updateTzButton();
          closeTzPopover();
          updateScheduleSummary();
        });

        tzList.appendChild(btn);
      });
    }

    updateTzButton();

    function startOfLocalDay(d) {
      return new Date(d.getFullYear(), d.getMonth(), d.getDate());
    }

    function addDays(d, n) {
      return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
    }

    function formatDateKey(d) {
      return (
        d.getFullYear() +
        "-" +
        String(d.getMonth() + 1).padStart(2, "0") +
        "-" +
        String(d.getDate()).padStart(2, "0")
      );
    }

    function parseDateKey(key) {
      var parts = (key || "").split("-");
      if (parts.length !== 3) return null;
      return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    }

    function getNowInTz(tz) {
      try {
        var parts = new Intl.DateTimeFormat("en-CA", {
          timeZone: tz,
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false
        }).formatToParts(new Date());
        var map = {};
        parts.forEach(function (p) {
          map[p.type] = p.value;
        });
        var hr = Number(map.hour) % 24;
        return {
          dateKey: map.year + "-" + map.month + "-" + map.day,
          minutes: hr * 60 + Number(map.minute)
        };
      } catch (_) {
        var d = new Date();
        return {
          dateKey: formatDateKey(startOfLocalDay(d)),
          minutes: d.getHours() * 60 + d.getMinutes()
        };
      }
    }

    function getBaseDate() {
      var now = new Date();
      var today = startOfLocalDay(now);
      if (now.getHours() >= 20) return addDays(today, 1);
      return today;
    }

    function getSelectedMinutes24() {
      var h = Number(selectedHour) % 12;
      if (selectedAmpm === "PM") h += 12;
      return h * 60 + Number(selectedMin);
    }

    function isSelectedTimeInPast() {
      var nowTz = getNowInTz(selectedTz);
      if (selectedDateKey !== nowTz.dateKey) return false;
      return getSelectedMinutes24() < nowTz.minutes + 15;
    }

    function computeDefaultSlot(dateKey) {
      var nowTz = getNowInTz(selectedTz);
      if (dateKey === nowTz.dateKey) {
        var target = nowTz.minutes + 30;
        var rounded = Math.ceil(target / 30) * 30;
        if (rounded < 9 * 60) rounded = 9 * 60;
        if (rounded <= 20 * 60 + 30) {
          var h24 = Math.floor(rounded / 60);
          var mm = rounded % 60 === 30 ? "30" : "00";
          var ap = h24 >= 12 ? "PM" : "AM";
          var h12 = h24 % 12 === 0 ? 12 : h24 % 12;
          return {
            hour: String(h12).padStart(2, "0"),
            min: mm,
            ampm: ap
          };
        }
      }
      return { hour: "02", min: "00", ampm: "PM" };
    }

    var baseDate = getBaseDate();
    var weekOffset = 0;
    var selectedDateKey = formatDateKey(baseDate);
    var defSlot = computeDefaultSlot(selectedDateKey);
    var selectedHour = defSlot.hour;
    var selectedMin = defSlot.min;
    var selectedAmpm = defSlot.ampm;
    var curHourAngle = 0;
    var curMinAngle = 0;
    var hasInitAngles = false;

    function buildClockTicks() {
      if (!clockTicks || clockTicks.childNodes.length) return;
      var svgNS = "http://www.w3.org/2000/svg";
      for (var i = 0; i < 12; i += 1) {
        var rad = ((i * 30 - 90) * Math.PI) / 180;
        var isMajor = i % 3 === 0;
        var r1 = isMajor ? 43 : 47;
        var r2 = 51;
        var line = document.createElementNS(svgNS, "line");
        line.setAttribute("class", isMajor ? "clock-tick clock-tick-major" : "clock-tick");
        line.setAttribute("x1", (60 + r1 * Math.cos(rad)).toFixed(2));
        line.setAttribute("y1", (60 + r1 * Math.sin(rad)).toFixed(2));
        line.setAttribute("x2", (60 + r2 * Math.cos(rad)).toFixed(2));
        line.setAttribute("y2", (60 + r2 * Math.sin(rad)).toFixed(2));
        clockTicks.appendChild(line);
      }
    }

    function shortestAngle(cur, target) {
      var delta = ((target - (cur % 360) + 540) % 360) - 180;
      return cur + delta;
    }

    function updateClockHands() {
      var hrNum = Number(selectedHour) % 12;
      var minNum = Number(selectedMin);
      var targetHour = (hrNum + minNum / 60) * 30;
      var targetMin = minNum * 6;
      if (!hasInitAngles) {
        curHourAngle = targetHour;
        curMinAngle = targetMin;
        hasInitAngles = true;
      } else {
        curHourAngle = shortestAngle(curHourAngle, targetHour);
        curMinAngle = shortestAngle(curMinAngle, targetMin);
      }
      if (clockHourHand) clockHourHand.style.transform = "rotate(" + curHourAngle + "deg)";
      if (clockMinHand) clockMinHand.style.transform = "rotate(" + curMinAngle + "deg)";
    }

    function getFormattedSlot() {
      return selectedHour + ":" + selectedMin + " " + selectedAmpm;
    }

    function updateScheduleSummary(forcePastWarning) {
      if (!scheduleSummary) return;
      scheduleSummary.classList.remove("scheduler-summary-ok", "scheduler-summary-err");
      var d = parseDateKey(selectedDateKey);
      var shortDay = d
        ? d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })
        : selectedDateKey;
      var past = isSelectedTimeInPast();
      if (past && forcePastWarning) {
        scheduleSummary.textContent = "That time already passed in " + selectedTz + " — pick an upcoming slot.";
        scheduleSummary.classList.add("scheduler-summary-err");
      } else if (past) {
        scheduleSummary.textContent = shortDay + " · " + getFormattedSlot() + " (past in " + selectedTz + ")";
        scheduleSummary.classList.add("scheduler-summary-err");
      } else {
        scheduleSummary.textContent = "Selected: " + shortDay + " · " + getFormattedSlot() + " (" + selectedTz + ")";
        scheduleSummary.classList.add("scheduler-summary-ok");
      }
    }

    var wheelControls = [];

    function setupWheelColumn(colEl, values, getVal, setVal) {
      if (!colEl) return null;
      colEl.innerHTML = "";
      var lockTimer = null;
      var wheelStepTimer = null;

      values.forEach(function (val, idx) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "wheel-item";
        btn.setAttribute("role", "option");
        btn.setAttribute("data-value", val);
        btn.textContent = val;
        btn.addEventListener("click", function () {
          setVal(val);
          refreshSelection();
          smoothScrollToIndex(idx, false);
          updateClockHands();
          updateScheduleSummary();
        });
        colEl.appendChild(btn);
      });

      function refreshSelection() {
        var cur = getVal();
        colEl.querySelectorAll(".wheel-item").forEach(function (btn) {
          var isSel = btn.getAttribute("data-value") === cur;
          btn.classList.toggle("is-selected", isSel);
          btn.setAttribute("aria-selected", isSel ? "true" : "false");
        });
      }

      function smoothScrollToIndex(idx, instant) {
        var clamped = Math.max(0, Math.min(values.length - 1, idx));
        if (lockTimer) clearTimeout(lockTimer);
        if (instant) {
          colEl.scrollTop = clamped * ITEM_H;
        } else {
          colEl.dataset.programmatic = "1";
          colEl.scrollTo({ top: clamped * ITEM_H, behavior: "smooth" });
          lockTimer = window.setTimeout(function () {
            delete colEl.dataset.programmatic;
          }, 260);
        }
      }

      function syncToCurrent(instant) {
        var idx = values.indexOf(getVal());
        if (idx < 0) idx = 0;
        refreshSelection();
        smoothScrollToIndex(idx, instant);
      }

      colEl.addEventListener(
        "scroll",
        function () {
          if (colEl.dataset.programmatic === "1") return;
          var idx = Math.round(colEl.scrollTop / ITEM_H);
          idx = Math.max(0, Math.min(values.length - 1, idx));
          var nextVal = values[idx];
          if (nextVal !== getVal()) {
            setVal(nextVal);
            refreshSelection();
            updateClockHands();
            updateScheduleSummary();
          }
        },
        { passive: true }
      );

      colEl.addEventListener(
        "wheel",
        function (e) {
          e.preventDefault();
          if (wheelStepTimer) return;
          var dir = e.deltaY > 0 ? 1 : -1;
          var curIdx = values.indexOf(getVal());
          var nextIdx = Math.max(0, Math.min(values.length - 1, curIdx + dir));
          if (nextIdx !== curIdx) {
            setVal(values[nextIdx]);
            refreshSelection();
            smoothScrollToIndex(nextIdx, false);
            updateClockHands();
            updateScheduleSummary();
          }
          wheelStepTimer = window.setTimeout(function () {
            wheelStepTimer = null;
          }, 70);
        },
        { passive: false }
      );

      colEl.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
        e.preventDefault();
        var dir = e.key === "ArrowDown" ? 1 : -1;
        var curIdx = values.indexOf(getVal());
        var nextIdx = Math.max(0, Math.min(values.length - 1, curIdx + dir));
        if (nextIdx !== curIdx) {
          setVal(values[nextIdx]);
          refreshSelection();
          smoothScrollToIndex(nextIdx, false);
          updateClockHands();
          updateScheduleSummary();
        }
      });

      var ctrl = { sync: syncToCurrent, refresh: refreshSelection };
      wheelControls.push(ctrl);
      return ctrl;
    }

    var hourCtrl = setupWheelColumn(
      wheelHourEl,
      HOURS,
      function () {
        return selectedHour;
      },
      function (v) {
        selectedHour = v;
      }
    );
    var minCtrl = setupWheelColumn(
      wheelMinEl,
      MINS,
      function () {
        return selectedMin;
      },
      function (v) {
        selectedMin = v;
      }
    );
    setupWheelColumn(
      wheelAmpmEl,
      AMPMS,
      function () {
        return selectedAmpm;
      },
      function (v) {
        selectedAmpm = v;
      }
    );

    function syncWheelPositions(instant) {
      wheelControls.forEach(function (ctrl) {
        ctrl.sync(instant);
      });
    }

    if (clockSvg && clockWrap) {
      var isClockDragging = false;
      var dragHand = null;
      var dragStartAngle = 0;
      var dragMoved = false;

      function getPointerAngle(e) {
        var rect = clockSvg.getBoundingClientRect();
        var cx = rect.left + rect.width / 2;
        var cy = rect.top + rect.height / 2;
        var deg = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI + 90;
        if (deg < 0) deg += 360;
        return deg;
      }

      function angularDiff(a, b) {
        var d = Math.abs(a - b) % 360;
        return d > 180 ? 360 - d : d;
      }

      function setHourFromAngle(deg) {
        var hNum = Math.round(deg / 30) % 12;
        if (hNum === 0) hNum = 12;
        var nextHour = String(hNum).padStart(2, "0");
        if (nextHour !== selectedHour) {
          selectedHour = nextHour;
          if (hourCtrl) hourCtrl.sync(false);
          updateClockHands();
          updateScheduleSummary();
        }
      }

      clockWrap.addEventListener("pointerdown", function (e) {
        var ptrAngle = getPointerAngle(e);
        var handNode = e.target && typeof e.target.closest === "function"
          ? e.target.closest("[data-hand]")
          : null;
        if (handNode) {
          dragHand = handNode.getAttribute("data-hand");
        } else {
          var curMinAng = Number(selectedMin) * 6;
          var curHrAng = ((Number(selectedHour) % 12) + Number(selectedMin) / 60) * 30;
          var dMin = angularDiff(ptrAngle, curMinAng);
          var dHour = angularDiff(ptrAngle, curHrAng);
          dragHand = dMin <= 22 && dMin < dHour ? "min" : "hour";
        }

        dragStartAngle = ptrAngle;
        dragMoved = false;
        isClockDragging = true;
        clockWrap.classList.add("is-dragging");
        if (clockWrap.setPointerCapture) {
          try {
            clockWrap.setPointerCapture(e.pointerId);
          } catch (_) {}
        }

        if (dragHand === "hour") {
          setHourFromAngle(ptrAngle);
        }
      });

      clockWrap.addEventListener("pointermove", function (e) {
        if (!isClockDragging) return;
        var ptrAngle = getPointerAngle(e);
        if (angularDiff(ptrAngle, dragStartAngle) > 10) {
          dragMoved = true;
        }
        if (dragHand === "hour") {
          setHourFromAngle(ptrAngle);
        } else if (dragHand === "min") {
          curMinAngle = shortestAngle(curMinAngle, ptrAngle);
          if (clockMinHand) clockMinHand.style.transform = "rotate(" + curMinAngle + "deg)";
          var nextMin = ptrAngle >= 90 && ptrAngle < 270 ? "30" : "00";
          if (nextMin !== selectedMin) {
            selectedMin = nextMin;
            if (minCtrl) minCtrl.sync(false);
            updateScheduleSummary();
          }
          var liveHourTarget = ((Number(selectedHour) % 12) + ptrAngle / 360) * 30;
          curHourAngle = shortestAngle(curHourAngle, liveHourTarget);
          if (clockHourHand) clockHourHand.style.transform = "rotate(" + curHourAngle + "deg)";
        }
      });

      function endClockDrag(e) {
        if (!isClockDragging) return;
        var endedHand = dragHand;
        var didMove = dragMoved;
        isClockDragging = false;
        dragHand = null;
        clockWrap.classList.remove("is-dragging");
        if (e && clockWrap.releasePointerCapture) {
          try {
            clockWrap.releasePointerCapture(e.pointerId);
          } catch (_) {}
        }
        if (endedHand === "min") {
          if (!didMove) {
            selectedMin = selectedMin === "00" ? "30" : "00";
            if (minCtrl) minCtrl.sync(false);
          }
          updateClockHands();
          updateScheduleSummary();
        }
      }

      clockWrap.addEventListener("pointerup", endClockDrag);
      clockWrap.addEventListener("pointercancel", endClockDrag);
    }

    function renderDayStrip() {
      if (!dayStrip) return;
      dayStrip.innerHTML = "";
      var start = addDays(baseDate, weekOffset * 7);
      var end = addDays(start, 6);
      if (monthLabel) {
        var mStart = start.toLocaleDateString("en-US", { month: "short", year: "numeric" });
        var mEnd = end.toLocaleDateString("en-US", { month: "short", year: "numeric" });
        monthLabel.textContent = mStart === mEnd ? mStart : mStart + " – " + mEnd;
      }
      if (weekPrevBtn) weekPrevBtn.disabled = weekOffset <= 0;
      if (weekNextBtn) weekNextBtn.disabled = weekOffset >= 8;

      for (var i = 0; i < 7; i += 1) {
        (function (dayDate) {
          var key = formatDateKey(dayDate);
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "day-chip";
          btn.setAttribute("data-date", key);
          if (key === selectedDateKey) btn.classList.add("is-active");

          var dowSpan = document.createElement("span");
          dowSpan.className = "day-chip-dow";
          dowSpan.textContent = dayDate.toLocaleDateString("en-US", { weekday: "short" });

          var numSpan = document.createElement("span");
          numSpan.className = "day-chip-num";
          numSpan.textContent = String(dayDate.getDate());

          btn.appendChild(dowSpan);
          btn.appendChild(numSpan);

          btn.addEventListener("click", function () {
            selectedDateKey = key;
            renderDayStrip();
            updateScheduleSummary();
          });

          dayStrip.appendChild(btn);
        })(addDays(start, i));
      }
    }

    function resetScheduler() {
      baseDate = getBaseDate();
      weekOffset = 0;
      selectedDateKey = formatDateKey(baseDate);
      var ds = computeDefaultSlot(selectedDateKey);
      selectedHour = ds.hour;
      selectedMin = ds.min;
      selectedAmpm = ds.ampm;
      closeTzPopover();
      renderDayStrip();
      updateClockHands();
      syncWheelPositions(true);
      updateScheduleSummary();
    }

    if (tzBtn) {
      tzBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        if (tzPopover && !tzPopover.hidden) {
          closeTzPopover();
        } else {
          openTzPopover();
        }
      });
    }

    if (tzSearch) {
      tzSearch.addEventListener("input", function () {
        renderTzList(tzSearch.value);
      });
    }

    modal.addEventListener("click", function (e) {
      if (tzPopover && !tzPopover.hidden && !tzPopover.contains(e.target) && e.target !== tzBtn) {
        closeTzPopover();
      }
    });

    if (weekPrevBtn) {
      weekPrevBtn.addEventListener("click", function () {
        if (weekOffset <= 0) return;
        weekOffset -= 1;
        renderDayStrip();
      });
    }

    if (weekNextBtn) {
      weekNextBtn.addEventListener("click", function () {
        if (weekOffset >= 8) return;
        weekOffset += 1;
        renderDayStrip();
      });
    }

    buildClockTicks();
    resetScheduler();

    function setScope(scope) {
      if (!scope) return;
      selectedScope = scope;
      if (pillsGroup) {
        pillsGroup.querySelectorAll(".chip-btn").forEach(function (btn) {
          btn.classList.toggle("is-active", btn.getAttribute("data-scope") === scope);
        });
      }
    }

    function openBooking(presetScope) {
      if (BOOKING_URL) {
        window.open(BOOKING_URL, "_blank", "noopener,noreferrer");
        return;
      }
      if (didDirectSend) {
        form.reset();
        resetScheduler();
        confirmBox.hidden = true;
        form.hidden = false;
        didDirectSend = false;
      }
      closeTzPopover();
      setScope(presetScope || selectedScope);
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      window.requestAnimationFrame(function () {
        syncWheelPositions(true);
        updateClockHands();
      });
      trap.activate();
    }

    function closeBooking() {
      closeTzPopover();
      modal.hidden = true;
      document.body.style.overflow = "";
      trap.deactivate();
    }

    document.querySelectorAll(".js-open-booking").forEach(function (trigger) {
      trigger.addEventListener("click", function () {
        openBooking(trigger.getAttribute("data-booking-scope"));
      });
    });

    if (closeBtn) closeBtn.addEventListener("click", closeBooking);

    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeBooking();
    });

    if (pillsGroup) {
      pillsGroup.querySelectorAll(".chip-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          setScope(btn.getAttribute("data-scope") || "Messy Sheet");
        });
      });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var clientName = (nameInput.value || "").trim();
      var clientEmail = (emailInput.value || "").trim();
      var dateVal = selectedDateKey;
      var slotVal = getFormattedSlot();
      var notes = (notesInput.value || "").trim() || "Walk through current workflow";

      if (!clientName || !clientEmail || !dateVal) return;
      if (isSelectedTimeInPast()) {
        updateScheduleSummary(true);
        return;
      }

      var localDate = parseDateKey(dateVal);
      var formattedDate = localDate && !isNaN(localDate.getTime())
        ? localDate.toLocaleDateString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
            year: "numeric"
          })
        : dateVal;
      var preferredTime = formattedDate + " at " + slotVal + " (" + selectedTz + ")";

      var subject = "Free 30-Min Inquiry: " + selectedScope + " (" + clientName + ")";
      lastSummaryText =
        "Scope: " + selectedScope + "\n" +
        "Name: " + clientName + "\n" +
        "Email: " + clientEmail + "\n" +
        "Preferred Time: " + preferredTime + "\n" +
        "Notes: " + notes;

      var mailtoHref =
        "mailto:" +
        CONTACT_EMAIL +
        "?subject=" +
        encodeURIComponent(subject) +
        "&body=" +
        encodeURIComponent(lastSummaryText);

      var gmailHref =
        "https://mail.google.com/mail/?view=cm&fs=1&to=" +
        encodeURIComponent(CONTACT_EMAIL) +
        "&su=" +
        encodeURIComponent(subject) +
        "&body=" +
        encodeURIComponent(lastSummaryText);

      if (gmailLink) gmailLink.href = gmailHref;
      if (mailtoLink) mailtoLink.href = mailtoHref;
      if (summaryEl) {
        summaryEl.textContent =
          selectedScope + " · " + clientName + " (" + preferredTime + ")";
      }
      didDirectSend = false;
      if (copyStatus) copyStatus.textContent = "";

      if (INQUIRY_ENDPOINT) {
        if (kickerEl) kickerEl.textContent = "Sending Inquiry...";
        if (fallbackActions) fallbackActions.hidden = true;
        if (successActions) successActions.hidden = true;
        if (directStatus) {
          directStatus.hidden = false;
          directStatus.textContent = "Sending directly to Muhammad...";
        }

        form.hidden = true;
        confirmBox.hidden = false;
        trap.focusFirst();

        fetch(INQUIRY_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            scope: selectedScope,
            name: clientName,
            email: clientEmail,
            preferredTime: preferredTime,
            notes: notes,
            pageUrl: window.location.href
          })
        })
          .then(function (res) {
            if (!res.ok) throw new Error("HTTP " + res.status);
            return res.json();
          })
          .then(function (data) {
            if (!data || !data.ok) {
              throw new Error((data && data.error) || "Direct send failed");
            }
            didDirectSend = true;
            if (kickerEl) kickerEl.textContent = "Inquiry Sent";
            if (directStatus) {
              directStatus.hidden = false;
              directStatus.textContent =
                "Saved and emailed to Muhammad — he will reply shortly.";
            }
            if (fallbackActions) fallbackActions.hidden = true;
            if (successActions) successActions.hidden = false;
            trap.focusFirst();
          })
          .catch(function () {
            if (kickerEl) kickerEl.textContent = defaultKicker;
            if (directStatus) {
              directStatus.hidden = false;
              directStatus.textContent =
                "Direct send unavailable — use Open in Gmail or Copy Summary below.";
            }
            if (fallbackActions) fallbackActions.hidden = false;
            if (successActions) successActions.hidden = true;
            trap.focusFirst();
          });
      } else {
        if (kickerEl) kickerEl.textContent = defaultKicker;
        if (directStatus) {
          directStatus.textContent = "";
          directStatus.hidden = true;
        }
        if (fallbackActions) fallbackActions.hidden = false;
        if (successActions) successActions.hidden = true;

        form.hidden = true;
        confirmBox.hidden = false;
        trap.focusFirst();
      }
    });

    if (doneBtn) {
      doneBtn.addEventListener("click", closeBooking);
    }

    if (editBtn) {
      editBtn.addEventListener("click", function () {
        confirmBox.hidden = true;
        form.hidden = false;
        trap.focusFirst();
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        if (!lastSummaryText) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(lastSummaryText).then(
            function () {
              if (copyStatus) copyStatus.textContent = "Copied inquiry summary to clipboard.";
            },
            function () {
              if (copyStatus) copyStatus.textContent = "Send via Open in Gmail above.";
            }
          );
        } else if (copyStatus) {
          copyStatus.textContent = "Send via Open in Gmail above.";
        }
      });
    }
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
      defaultUrl: "AYOAH Balance Portal — Fleet Overview",
      defaultCap: "Balance Portal",
      urlLabels: {
        "assets/work/portal-overview.webp": "AYOAH Balance Portal — Fleet Overview",
        "assets/work/portal-payroll.webp": "AYOAH Balance Portal — Weekly Payroll",
        "assets/work/portal-daily.webp": "AYOAH Balance Portal — Daily Balances",
        "assets/work/portal-dispatch.webp": "AYOAH Balance Portal — Dispatch Payroll & Efficiency"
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
      defaultUrl: "UpSkill Academy — Live Website",
      defaultCap: "UpSkill Academy",
      urlLabels: {
        "assets/work/upskill-live-desktop.webp": "UpSkill Academy — Live Website",
        "assets/work/upskill-portal-live.webp": "UpSkill Academy — Portal Login",
        "assets/work/upskill-trainee.webp": "UpSkill Academy — Trainee Workspace",
        "assets/work/upskill-instructor.webp": "UpSkill Academy — Instructor Studio"
      }
    });
    initLightbox();
    initVideoModal();
    initBookingModal();
    initHashScrollFix();
  });
})();
