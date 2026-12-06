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
  // 1. Embedded Google Sheets Payroll Automation Demo
  // ---------------------------------------------------------------------------
  function initPayrollAutomation() {
    if (!window.PayrollSheetDemo) return;
    var root = document.getElementById("payroll");
    if (!root) return;
    window.PayrollSheetDemo.create({ root: root });
  }

  // ---------------------------------------------------------------------------
  // 2. UpSkill Real Screenshot Switcher (Live Site + Live Portal + Workspaces)
  // ---------------------------------------------------------------------------
  function initUpskillSwitcher() {
    var switcher = document.getElementById("upskill-view-switch");
    var previewImg = document.getElementById("upskill-preview-img");
    var zoomBtn = document.getElementById("upskill-zoom-trigger");
    var urlBar = document.getElementById("upskill-url-bar");
    var capLabel = document.getElementById("upskill-caption-label");

    if (!switcher || !previewImg || !zoomBtn) return;

    var urlLabels = {
      "assets/work/upskill-live-desktop.png": "https://upskill-academy.pages.dev/",
      "assets/work/upskill-portal-live.png": "https://upskill-academy.pages.dev/portal/",
      "assets/work/upskill-trainee.png": "https://upskill-academy.pages.dev/portal/ (Trainee)",
      "assets/work/upskill-instructor.png": "https://upskill-academy.pages.dev/portal/ (Instructor)"
    };

    switcher.querySelectorAll("[data-upskill-shot]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var shot = btn.getAttribute("data-upskill-shot");
        var cap = btn.getAttribute("data-upskill-cap") || "UpSkill Academy";

        switcher.querySelectorAll("[data-upskill-shot]").forEach(function (b) {
          var active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-selected", active ? "true" : "false");
        });

        previewImg.src = shot;
        zoomBtn.setAttribute("data-lightbox", shot);
        zoomBtn.setAttribute("data-caption", cap);
        if (urlBar) urlBar.textContent = urlLabels[shot] || "https://upskill-academy.pages.dev/";
        if (capLabel) capLabel.textContent = cap;
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 3. Global Screenshot Lightbox Modal
  // ---------------------------------------------------------------------------
  function initLightbox() {
    var modal = document.getElementById("image-lightbox");
    var closeBtn = document.getElementById("close-lightbox");
    var imgEl = document.getElementById("lightbox-img");
    var capEl = document.getElementById("lightbox-caption");

    if (!modal || !imgEl || !capEl) return;

    function openLightbox(src, caption) {
      imgEl.src = src;
      capEl.textContent = caption || "Screenshot Preview";
      modal.hidden = false;
      document.body.style.overflow = "hidden";
    }

    function closeLightbox() {
      modal.hidden = true;
      document.body.style.overflow = "";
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

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !modal.hidden) closeLightbox();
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
  // Boot
  // ---------------------------------------------------------------------------
  document.addEventListener("DOMContentLoaded", function () {
    initLiquidCursor();
    initPayrollAutomation();
    initUpskillSwitcher();
    initLightbox();
    initBookingModal();
  });
})();
