(function () {
  "use strict";

  // Optional: paste your Cal.com or Calendly 30-min booking link here to open directly
  var BOOKING_URL = "";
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
    var urlBar = document.getElementById(cfg.urlBarId);
    var capLabel = document.getElementById(cfg.capId);

    if (!switcher || !previewImg || !zoomBtn) return;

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
        if (s) {
          var preS = new Image();
          preS.src = s;
        }
        if (p) {
          var preP = new Image();
          preP.src = p;
        }
      });
    }

    // Warm non-active tab assets on user intent (hover/focus/touch) instead of blocking initial load
    var hostCard = switcher.closest(".project-card") || switcher;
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
    var tzLabel = document.getElementById("book-tz-label");
    var weekPrevBtn = document.getElementById("book-week-prev");
    var weekNextBtn = document.getElementById("book-week-next");
    var dayStrip = document.getElementById("book-day-strip");
    var periodTabs = document.getElementById("book-period-tabs");
    var slotGrid = document.getElementById("book-slot-grid");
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

    var selectedScope = "Messy Sheet Rescue";
    var lastSummaryText = "";
    var didDirectSend = false;
    var defaultKicker = kickerEl ? kickerEl.textContent : "Inquiry Ready to Send";
    var trap = createFocusTrap(modal, closeBooking);

    var PERIOD_SLOTS = {
      morning: ["09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM"],
      afternoon: [
        "12:00 PM", "12:30 PM", "01:00 PM", "01:30 PM", "02:00 PM",
        "02:30 PM", "03:00 PM", "03:30 PM", "04:00 PM", "04:30 PM"
      ],
      evening: ["05:00 PM", "05:30 PM", "06:00 PM", "06:30 PM", "07:00 PM", "07:30 PM", "08:00 PM", "08:30 PM"]
    };

    var visitorTz = "Local time";
    try {
      var resolvedTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (resolvedTz) visitorTz = resolvedTz;
    } catch (_) {}
    if (tzLabel) tzLabel.textContent = visitorTz;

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

    function getBaseDate() {
      var now = new Date();
      var today = startOfLocalDay(now);
      if (now.getHours() >= 20) return addDays(today, 1);
      return today;
    }

    function parseSlotMinutes(label) {
      var m = /^(\d{2}):(\d{2})\s(AM|PM)$/.exec(label || "");
      if (!m) return 0;
      var h = Number(m[1]) % 12;
      if (m[3] === "PM") h += 12;
      return h * 60 + Number(m[2]);
    }

    function isSlotDisabled(dateKey, slotLabel) {
      var now = new Date();
      if (dateKey !== formatDateKey(startOfLocalDay(now))) return false;
      var nowMinutes = now.getHours() * 60 + now.getMinutes() + 30;
      return parseSlotMinutes(slotLabel) < nowMinutes;
    }

    function firstAvailablePeriod(dateKey) {
      var order = ["morning", "afternoon", "evening"];
      for (var i = 0; i < order.length; i += 1) {
        var list = PERIOD_SLOTS[order[i]];
        for (var j = 0; j < list.length; j += 1) {
          if (!isSlotDisabled(dateKey, list[j])) return order[i];
        }
      }
      return "morning";
    }

    var baseDate = getBaseDate();
    var weekOffset = 0;
    var selectedDateKey = formatDateKey(baseDate);
    var activePeriod = firstAvailablePeriod(selectedDateKey);
    var selectedSlot = "";

    function updateScheduleSummary(showError) {
      if (!scheduleSummary) return;
      scheduleSummary.classList.remove("scheduler-summary-ok", "scheduler-summary-err");
      if (selectedDateKey && selectedSlot) {
        var d = parseDateKey(selectedDateKey);
        var shortDay = d
          ? d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })
          : selectedDateKey;
        scheduleSummary.textContent = "Selected: " + shortDay + " · " + selectedSlot + " (" + visitorTz + ")";
        scheduleSummary.classList.add("scheduler-summary-ok");
      } else if (showError) {
        scheduleSummary.textContent = "Please pick a 30-min time slot above.";
        scheduleSummary.classList.add("scheduler-summary-err");
      } else {
        scheduleSummary.textContent = "Choose a day & 30-min time slot above";
      }
    }

    function renderSlotGrid() {
      if (periodTabs) {
        periodTabs.querySelectorAll(".period-tab").forEach(function (tab) {
          var isAct = tab.getAttribute("data-period") === activePeriod;
          tab.classList.toggle("is-active", isAct);
          tab.setAttribute("aria-selected", isAct ? "true" : "false");
        });
      }
      if (!slotGrid) return;
      slotGrid.innerHTML = "";
      var list = PERIOD_SLOTS[activePeriod] || PERIOD_SLOTS.afternoon;
      list.forEach(function (label) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "slot-chip";
        btn.setAttribute("data-slot", label);
        btn.textContent = label;
        var disabled = isSlotDisabled(selectedDateKey, label);
        btn.disabled = disabled;
        if (!disabled && selectedSlot === label) btn.classList.add("is-active");
        btn.addEventListener("click", function () {
          if (btn.disabled) return;
          selectedSlot = label;
          slotGrid.querySelectorAll(".slot-chip").forEach(function (b) {
            b.classList.toggle("is-active", b === btn);
          });
          updateScheduleSummary(false);
        });
        slotGrid.appendChild(btn);
      });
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
            if (selectedSlot && isSlotDisabled(selectedDateKey, selectedSlot)) {
              selectedSlot = "";
            }
            var hasEnabledInPeriod = (PERIOD_SLOTS[activePeriod] || []).some(function (s) {
              return !isSlotDisabled(selectedDateKey, s);
            });
            if (!hasEnabledInPeriod) {
              activePeriod = firstAvailablePeriod(selectedDateKey);
            }
            renderDayStrip();
            renderSlotGrid();
            updateScheduleSummary(false);
          });

          dayStrip.appendChild(btn);
        })(addDays(start, i));
      }
    }

    function resetScheduler() {
      baseDate = getBaseDate();
      weekOffset = 0;
      selectedDateKey = formatDateKey(baseDate);
      activePeriod = firstAvailablePeriod(selectedDateKey);
      selectedSlot = "";
      renderDayStrip();
      renderSlotGrid();
      updateScheduleSummary(false);
    }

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

    if (periodTabs) {
      periodTabs.querySelectorAll(".period-tab").forEach(function (tab) {
        tab.addEventListener("click", function () {
          activePeriod = tab.getAttribute("data-period") || "afternoon";
          renderSlotGrid();
        });
      });
    }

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
      setScope(presetScope || selectedScope);
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      trap.activate();
    }

    function closeBooking() {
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
          setScope(btn.getAttribute("data-scope") || "Messy Sheet Rescue");
        });
      });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var clientName = (nameInput.value || "").trim();
      var clientEmail = (emailInput.value || "").trim();
      var dateVal = selectedDateKey;
      var slotVal = selectedSlot;
      var notes = (notesInput.value || "").trim() || "Walk through current workflow";

      if (!clientName || !clientEmail || !dateVal) return;
      if (!slotVal) {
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
      var preferredTime = formattedDate + " at " + slotVal + " (" + visitorTz + ")";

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
      ".tile-capabilities",
      ".tile-direct",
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
  // Boot
  // ---------------------------------------------------------------------------
  document.addEventListener("DOMContentLoaded", function () {
    initMotionSystem();
    initMobileNav();
    initLiquidCursor();
    initShotSwitcher({
      switchId: "portal-view-switch",
      imgId: "portal-preview-img",
      zoomId: "portal-zoom-trigger",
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
        "assets/work/portal-ledgers.webp": "AYOAH Balance Portal — Loans & Promos"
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
    initBookingModal();
    initHashScrollFix();
  });
})();
