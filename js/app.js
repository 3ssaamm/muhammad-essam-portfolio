(function () {
  "use strict";

  // Optional: paste your Cal.com or Calendly 30-min booking link here to open directly
  var BOOKING_URL = "";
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
  // 1. Free 30-Min Inquiry Booking Modal
  // ---------------------------------------------------------------------------
  function initBookingModal() {
    var modal = document.getElementById("booking-modal");
    var closeBtn = document.getElementById("close-booking-modal");
    var form = document.getElementById("booking-form");
    var confirmBox = document.getElementById("booking-confirm");
    var pillsGroup = document.getElementById("booking-scope-pills");
    var nameInput = document.getElementById("book-name");
    var emailInput = document.getElementById("book-email");
    var timeInput = document.getElementById("book-time");
    var notesInput = document.getElementById("book-notes");
    var summaryEl = document.getElementById("booking-summary-text");
    var mailtoLink = document.getElementById("booking-mailto-link");
    var copyBtn = document.getElementById("booking-copy-btn");
    var editBtn = document.getElementById("booking-edit-btn");
    var copyStatus = document.getElementById("booking-copy-status");

    if (!modal || !form || !confirmBox) return;

    var selectedScope = "Messy Sheet Rescue";
    var lastSummaryText = "";

    function openBooking() {
      if (BOOKING_URL) {
        window.open(BOOKING_URL, "_blank", "noopener,noreferrer");
        return;
      }
      modal.hidden = false;
      document.body.style.overflow = "hidden";
    }

    function closeBooking() {
      modal.hidden = true;
      document.body.style.overflow = "";
    }

    document.querySelectorAll(".js-open-booking").forEach(function (trigger) {
      trigger.addEventListener("click", openBooking);
    });

    if (closeBtn) closeBtn.addEventListener("click", closeBooking);

    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeBooking();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !modal.hidden) closeBooking();
    });

    if (pillsGroup) {
      pillsGroup.querySelectorAll(".chip-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          selectedScope = btn.getAttribute("data-scope") || "Messy Sheet Rescue";
          pillsGroup.querySelectorAll(".chip-btn").forEach(function (b) {
            b.classList.toggle("is-active", b === btn);
          });
        });
      });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var clientName = (nameInput.value || "").trim();
      var clientEmail = (emailInput.value || "").trim();
      var preferredTime = (timeInput.value || "").trim();
      var notes = (notesInput.value || "").trim() || "Walk through current workflow";

      if (!clientName || !clientEmail || !preferredTime) return;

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

      if (mailtoLink) mailtoLink.href = mailtoHref;
      if (summaryEl) {
        summaryEl.textContent =
          selectedScope + " · " + clientName + " (" + preferredTime + ")";
      }
      if (copyStatus) copyStatus.textContent = "";

      form.hidden = true;
      confirmBox.hidden = false;
    });

    if (editBtn) {
      editBtn.addEventListener("click", function () {
        confirmBox.hidden = true;
        form.hidden = false;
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
              if (copyStatus) copyStatus.textContent = "Send via Open Email Draft above.";
            }
          );
        } else if (copyStatus) {
          copyStatus.textContent = "Send via Open Email Draft above.";
        }
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 2. Project 01: SheetPortal Embedded Toggle (Sheet Backend <-> Driver Portal)
  // ---------------------------------------------------------------------------
  function initEmbeddedSheetPortal() {
    if (!window.SheetPortalEngine) return;

    var sheetBody = document.getElementById("sp-sheet-body");
    var portalContainer = document.getElementById("sp-portal-view");
    var formulaBar = document.getElementById("sp-formula-bar");
    var sheetView = document.getElementById("sp-sheet-view");
    var switcher = document.getElementById("sp-mode-switch");

    if (!sheetBody || !portalContainer || !sheetView || !switcher) return;

    window.SheetPortalEngine.create({
      sheetBody: sheetBody,
      portalContainer: portalContainer,
      formulaBar: formulaBar
    });

    switcher.querySelectorAll(".seg-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var mode = btn.getAttribute("data-sp-mode");
        switcher.querySelectorAll(".seg-btn").forEach(function (b) {
          var active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-selected", active ? "true" : "false");
        });
        var showSheet = mode === "sheet";
        sheetView.hidden = !showSheet;
        portalContainer.hidden = showSheet;
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 3. Project 02: Mobile Phone Quick-Entry App + Live Budget Pace
  // ---------------------------------------------------------------------------
  function parseSimpleMath(expr) {
    var cleaned = String(expr || "").replace(/\s+/g, "");
    if (!cleaned || !/^[0-9.+]+([+-][0-9.]+)*$/.test(cleaned)) {
      return null;
    }
    var tokens = cleaned.match(/[+-]?[0-9.]+/g);
    if (!tokens) return null;
    var sum = 0;
    for (var i = 0; i < tokens.length; i += 1) {
      var num = parseFloat(tokens[i]);
      if (!Number.isFinite(num)) return null;
      sum += num;
    }
    return sum > 0 ? Math.round(sum * 100) / 100 : null;
  }

  function initPhoneQuickEntry() {
    var exprInput = document.getElementById("fin-expr");
    var catsGroup = document.getElementById("fin-cats");
    var logBtn = document.getElementById("fin-log-btn");
    var resetBtn = document.getElementById("fin-reset-btn");
    var feedbackEl = document.getElementById("fin-feedback");
    var barsEl = document.getElementById("fin-budget-bars");

    if (!exprInput || !catsGroup || !barsEl) return;

    var selectedCat = "Food";

    var initialBudgets = {
      Food: { spent: 340, cap: 500 },
      Fuel: { spent: 145, cap: 220 },
      Bills: { spent: 190, cap: 240 },
      Tools: { spent: 95, cap: 150 }
    };

    var budgets = JSON.parse(JSON.stringify(initialBudgets));

    function renderBars() {
      barsEl.innerHTML = "";
      Object.keys(budgets).forEach(function (cat) {
        var b = budgets[cat];
        var pct = Math.round((b.spent / b.cap) * 100);
        var widthPct = Math.min(100, pct);
        var statusLabel = "ON TRACK";
        var statusClass = "ok";
        var fillClass = "";

        if (pct > 100) {
          statusLabel = "OVER BUDGET";
          statusClass = "over";
          fillClass = "is-over";
        } else if (pct >= 80) {
          statusLabel = "NEAR LIMIT";
          statusClass = "warn";
          fillClass = "is-warn";
        }

        var row = document.createElement("div");
        row.className = "phone-bar-row";
        row.innerHTML =
          '<div class="phone-bar-top">' +
            "<span>" + cat + "</span>" +
            '<span class="mono tabular-nums">' + pct + "%</span>" +
            '<span class="status-pill mono ' + statusClass + '">' + statusLabel + "</span>" +
          "</div>" +
          '<div class="phone-track"><div class="phone-fill ' + fillClass + '" style="width:' + widthPct + '%"></div></div>';
        barsEl.appendChild(row);
      });
    }

    catsGroup.querySelectorAll(".chip-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectedCat = btn.getAttribute("data-cat") || "Food";
        catsGroup.querySelectorAll(".chip-btn").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
      });
    });

    if (logBtn) {
      logBtn.addEventListener("click", function () {
        var parsed = parseSimpleMath(exprInput.value);
        if (parsed === null) {
          feedbackEl.textContent = "Use numbers or +/- math (e.g. 120+45).";
          return;
        }
        budgets[selectedCat].spent =
          Math.round((budgets[selectedCat].spent + parsed) * 100) / 100;
        feedbackEl.textContent =
          "Logged $" + parsed.toFixed(2) + " to " + selectedCat + ".";
        renderBars();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        budgets = JSON.parse(JSON.stringify(initialBudgets));
        exprInput.value = "120+45";
        feedbackEl.textContent = "Inline math ready (120+45 -> $165).";
        renderBars();
      });
    }

    renderBars();
  }

  // ---------------------------------------------------------------------------
  // 4. Project 04: UpSkill Academy Portal Interactive Modal
  // ---------------------------------------------------------------------------
  function initUpskillModal() {
    var openBtn = document.getElementById("open-upskill-modal");
    var closeBtn = document.getElementById("close-upskill-modal");
    var modal = document.getElementById("upskill-modal");
    var switcher = document.getElementById("portal-role-switch");
    var traineeView = document.getElementById("portal-trainee-view");
    var instructorView = document.getElementById("portal-instructor-view");
    var roleBadge = document.getElementById("portal-role-badge");
    var starsGroup = document.getElementById("instructor-stars");
    var gradeNote = document.getElementById("instructor-grade-note");
    var reviewStatus = document.getElementById("instructor-review-status");

    if (!openBtn || !modal) return;

    function openModal() {
      modal.hidden = false;
      document.body.style.overflow = "hidden";
    }

    function closeModal() {
      modal.hidden = true;
      document.body.style.overflow = "";
    }

    openBtn.addEventListener("click", openModal);
    if (closeBtn) closeBtn.addEventListener("click", closeModal);

    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeModal();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !modal.hidden) closeModal();
    });

    if (switcher && traineeView && instructorView) {
      switcher.querySelectorAll(".seg-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var role = btn.getAttribute("data-role");
          switcher.querySelectorAll(".seg-btn").forEach(function (b) {
            b.classList.toggle("is-active", b === btn);
          });
          var isTrainee = role === "trainee";
          traineeView.hidden = !isTrainee;
          instructorView.hidden = isTrainee;
          if (roleBadge) {
            roleBadge.textContent = isTrainee
              ? "TRAINEE WORKSPACE"
              : "INSTRUCTOR STUDIO";
          }
        });
      });
    }

    if (starsGroup && gradeNote && reviewStatus) {
      starsGroup.querySelectorAll(".chip-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var score = btn.getAttribute("data-score");
          starsGroup.querySelectorAll(".chip-btn").forEach(function (b) {
            b.classList.toggle("is-active", b === btn);
          });
          reviewStatus.textContent = "GRADED " + score + " / 5";
          reviewStatus.className = "status-pill ok mono";
          gradeNote.textContent =
            "Synced " + score + "/5 STAR rubric to cloud database.";
        });
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------------
  document.addEventListener("DOMContentLoaded", function () {
    initLiquidCursor();
    initBookingModal();
    initEmbeddedSheetPortal();
    initPhoneQuickEntry();
    initUpskillModal();
  });
})();
