(function (global) {
  "use strict";

  var DEFAULT_DRIVERS = [
    {
      id: "104",
      name: "Driver #104",
      email: "driver104@fleet-example.com",
      tier: "standard",
      promoWeeksUsed: 4,
      gross: 1450,
      tolls: 110,
      cash: 280,
      advance: 100,
      installment: 150,
      loanTotal: 900,
      loanPaidBefore: 480,
      loanRem: 420
    },
    {
      id: "112",
      name: "Driver #112",
      email: "driver112@fleet-example.com",
      tier: "promo",
      promoWeeksUsed: 2,
      gross: 1620,
      tolls: 95,
      cash: 190,
      advance: 0,
      installment: 120,
      loanTotal: 600,
      loanPaidBefore: 360,
      loanRem: 240
    },
    {
      id: "118",
      name: "Driver #118",
      email: "driver118@fleet-example.com",
      tier: "tiered",
      promoWeeksUsed: 4,
      gross: 1840,
      tolls: 140,
      cash: 310,
      advance: 50,
      installment: 200,
      loanTotal: 1200,
      loanPaidBefore: 550,
      loanRem: 650
    }
  ];

  function cloneDrivers() {
    return JSON.parse(JSON.stringify(DEFAULT_DRIVERS));
  }

  function money(val) {
    var abs = Math.abs(val).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    return (val < 0 ? "-$" : "$") + abs;
  }

  function computeDriver(d) {
    var gross = Math.max(0, Number(d.gross) || 0);
    var tolls = Math.min(Math.max(0, Number(d.tolls) || 0), gross);
    var cash = Math.max(0, Number(d.cash) || 0);
    var advance = Math.max(0, Number(d.advance) || 0);
    var installment = Math.max(0, Number(d.installment) || 0);
    var loanRem = Math.max(0, Number(d.loanRem) || 0);

    var priceNoToll = Math.max(0, gross - tolls);
    var driverPay = 0;
    var effectiveRate = 0.9;
    var tierLabel = "Standard 90%";

    if (d.tier === "promo") {
      effectiveRate = 0.95;
      driverPay = priceNoToll * 0.95;
      tierLabel = "Promo 95% (4-Wk)";
    } else if (d.tier === "tiered") {
      tierLabel = "Tiered 80/90%";
      if (priceNoToll <= 0) {
        effectiveRate = 0.8;
        driverPay = 0;
      } else if (priceNoToll <= 1000) {
        effectiveRate = 0.8;
        driverPay = priceNoToll * 0.8;
      } else {
        driverPay = 1000 * 0.8 + (priceNoToll - 1000) * 0.9;
        effectiveRate = driverPay / priceNoToll;
      }
    } else {
      effectiveRate = 0.9;
      driverPay = priceNoToll * 0.9;
      tierLabel = "Standard 90%";
    }

    var driverTotal = driverPay + tolls;
    var companyFee = gross - driverTotal;
    var advanceFee = advance * 0.03;
    var availableFunds = driverTotal - cash - advance - advanceFee;
    var loanDeduction = availableFunds > 0
      ? Math.min(installment, loanRem, availableFunds)
      : 0;
    var netPayout = availableFunds - loanDeduction;
    var loanAfter = Math.max(0, loanRem - loanDeduction);

    return {
      gross: gross,
      tolls: tolls,
      priceNoToll: priceNoToll,
      effectiveRate: effectiveRate,
      tierLabel: tierLabel,
      driverPay: driverPay,
      driverTotal: driverTotal,
      companyFee: companyFee,
      cash: cash,
      advance: advance,
      advanceFee: advanceFee,
      availableFunds: availableFunds,
      loanDeduction: loanDeduction,
      loanAfter: loanAfter,
      netPayout: netPayout
    };
  }

  function createPayrollController(opts) {
    var root = opts.root;
    if (!root) return null;

    var sheetTabs = root.querySelectorAll("[data-sheet-tab]");
    var panels = root.querySelectorAll("[data-sheet-panel]");
    var payablesBody = root.querySelector("[data-role='payables-body']");
    var settingsBody = root.querySelector("[data-role='settings-body']");
    var payslipBox = root.querySelector("[data-role='payslip-box']");
    var reportBox = root.querySelector("[data-role='report-box']");
    var emailBox = root.querySelector("[data-role='email-box']");
    var formulaBar = root.querySelector("[data-role='formula-bar']");
    var runBtn = root.querySelector("[data-role='run-btn']");
    var resetBtn = root.querySelector("[data-role='reset-btn']");
    var toastEl = root.querySelector("[data-role='sheet-toast']");
    var dirtyBanner = root.querySelector("[data-role='dirty-banner']");

    var drivers = cloneDrivers();
    var snapshot = cloneDrivers();
    var selectedId = "104";
    var activeTab = "payables";
    var isDirty = false;
    var isRunning = false;
    var lastRunTime = "Nov 29 · 09:00 AM (Synced)";

    function findDriver(list, id) {
      for (var i = 0; i < list.length; i += 1) {
        if (list[i].id === id) return list[i];
      }
      return list[0];
    }

    function setFormulaText(text) {
      if (formulaBar) formulaBar.textContent = text;
    }

    function switchTab(tabName) {
      activeTab = tabName;
      sheetTabs.forEach(function (t) {
        var isMatch = t.getAttribute("data-sheet-tab") === tabName;
        t.classList.toggle("is-active", isMatch);
        t.setAttribute("aria-selected", isMatch ? "true" : "false");
      });
      panels.forEach(function (p) {
        var isMatch = p.getAttribute("data-sheet-panel") === tabName;
        p.hidden = !isMatch;
      });

      var d = findDriver(snapshot, selectedId);
      var calc = computeDriver(d);
      if (tabName === "payables") {
        setFormulaText(
          "=MAX(0, MIN(Loans!D2, Loans!H2, DriverTotal - Cash - Adv*(1+0.03)))"
        );
      } else if (tabName === "settings") {
        setFormulaText(
          '=IF(AND(PaySaturday>LoanSaturday, Available>0), MIN(Installment, Remaining, Available), 0)'
        );
      } else if (tabName === "payslip") {
        setFormulaText(
          d.name + " Payslip | DriverTotal (" + money(calc.driverTotal) + ") - Cash (" +
          money(calc.cash) + ") - Adv+3% (" + money(calc.advance + calc.advanceFee) +
          ") - Loan (" + money(calc.loanDeduction) + ") = " + money(calc.netPayout)
        );
      } else {
        setFormulaText(
          "=SUM(Payslips!G4:G6) & \" | Reconciled across 3 drivers with 0.00 variance\""
        );
      }
    }

    function renderPayables() {
      if (!payablesBody) return;
      payablesBody.innerHTML = "";

      drivers.forEach(function (d, index) {
        var calc = computeDriver(d);
        var tr = document.createElement("tr");
        if (d.id === selectedId) tr.className = "gs-row-selected";

        tr.innerHTML =
          '<td class="gs-rownum">' + (index + 2) + "</td>" +
          '<td><button type="button" class="gs-driver-pick" data-pick="' + d.id + '">' + d.name + "</button></td>" +
          '<td><select class="gs-select" data-field="tier" data-id="' + d.id + '" aria-label="Rate tier for ' + d.name + '">' +
            '<option value="standard"' + (d.tier === "standard" ? " selected" : "") + ">Standard 90%</option>" +
            '<option value="promo"' + (d.tier === "promo" ? " selected" : "") + ">Promo 95%</option>" +
            '<option value="tiered"' + (d.tier === "tiered" ? " selected" : "") + ">Tiered 80/90%</option>" +
          "</select></td>" +
          '<td><input type="number" class="gs-input" data-field="gross" data-id="' + d.id + '" value="' + d.gross + '" min="0" step="10" aria-label="Gross fare for ' + d.name + '"></td>' +
          '<td><input type="number" class="gs-input" data-field="tolls" data-id="' + d.id + '" value="' + d.tolls + '" min="0" step="5" aria-label="Tolls for ' + d.name + '"></td>' +
          '<td><input type="number" class="gs-input" data-field="cash" data-id="' + d.id + '" value="' + d.cash + '" min="0" step="10" aria-label="Cash collected for ' + d.name + '"></td>' +
          '<td><input type="number" class="gs-input" data-field="advance" data-id="' + d.id + '" value="' + d.advance + '" min="0" step="10" aria-label="Advance for ' + d.name + '"></td>' +
          '<td><input type="number" class="gs-input" data-field="installment" data-id="' + d.id + '" value="' + d.installment + '" min="0" step="10" aria-label="Loan installment for ' + d.name + '"></td>' +
          '<td class="gs-cell-calc" data-live-net="' + d.id + '">' + money(calc.netPayout) + "</td>";

        payablesBody.appendChild(tr);
      });

      payablesBody.querySelectorAll(".gs-driver-pick").forEach(function (btn) {
        btn.addEventListener("click", function () {
          selectedId = btn.getAttribute("data-pick");
          renderPayables();
          renderPayslip();
          renderEmailPreview();
        });
      });

      payablesBody.querySelectorAll(".gs-select, .gs-input").forEach(function (ctrl) {
        var evt = ctrl.tagName === "SELECT" ? "change" : "input";
        ctrl.addEventListener(evt, function () {
          var id = ctrl.getAttribute("data-id");
          var field = ctrl.getAttribute("data-field");
          selectedId = id;
          var target = findDriver(drivers, id);
          if (field === "tier") {
            target.tier = ctrl.value;
          } else {
            var val = parseFloat(ctrl.value);
            target[field] = Number.isFinite(val) && val >= 0 ? val : 0;
          }
          var calc = computeDriver(target);
          var cell = payablesBody.querySelector('[data-live-net="' + id + '"]');
          if (cell) cell.textContent = money(calc.netPayout);

          payablesBody.querySelectorAll("tr").forEach(function (r, idx) {
            r.classList.toggle("gs-row-selected", drivers[idx].id === selectedId);
          });

          isDirty = true;
          if (dirtyBanner) dirtyBanner.hidden = false;
        });
      });
    }

    function renderSettings() {
      if (!settingsBody) return;
      settingsBody.innerHTML = "";

      snapshot.forEach(function (d, idx) {
        var calc = computeDriver(d);
        var promoNote = d.tier === "promo"
          ? "Active (" + d.promoWeeksUsed + "/4 wks)"
          : "Expired / Standard";
        var tr = document.createElement("tr");
        tr.innerHTML =
          '<td class="gs-rownum">' + (idx + 2) + "</td>" +
          "<td><strong>" + d.name + "</strong></td>" +
          "<td>" + calc.tierLabel + "</td>" +
          "<td>" + promoNote + "</td>" +
          '<td class="gs-num">' + money(d.loanTotal) + "</td>" +
          '<td class="gs-num">' + money(d.installment) + "</td>" +
          '<td class="gs-num gs-ded">' + money(-calc.loanDeduction) + "</td>" +
          '<td class="gs-num">' + money(calc.loanAfter) + "</td>" +
          '<td><span class="gs-stamp">Stamped · Nov 29</span></td>';
        settingsBody.appendChild(tr);
      });
    }

    function driverPickerHtml(dataAttr) {
      return snapshot
        .map(function (item) {
          var cls = item.id === selectedId ? " is-active" : "";
          return (
            '<button type="button" class="gs-sub-pill' + cls + '" ' + dataAttr + '="' + item.id + '">' +
            item.name +
            "</button>"
          );
        })
        .join("");
    }

    function renderPayslip() {
      if (!payslipBox) return;
      var d = findDriver(snapshot, selectedId);
      var calc = computeDriver(d);

      payslipBox.innerHTML =
        '<div class="gs-payslip-head">' +
          "<div>" +
            '<div class="gs-doc-title">WEEKLY DRIVER PAYSLIP &middot; NOV 23 &ndash; NOV 29</div>' +
            '<div class="gs-doc-sub">' + d.name + " &middot; " + calc.tierLabel + " (" + (calc.effectiveRate * 100).toFixed(2) + "%)</div>" +
          "</div>" +
          '<div class="gs-sub-pills">' + driverPickerHtml("data-payslip-driver") + "</div>" +
        "</div>" +
        '<div class="gs-payslip-grid">' +
          '<div class="gs-p-row"><span>Gross Trip Fare</span><span class="gs-num">' + money(calc.gross) + "</span></div>" +
          '<div class="gs-p-row"><span>Less: Tolls (100% Pass-Through)</span><span class="gs-num">' + money(-calc.tolls) + "</span></div>" +
          '<div class="gs-p-row"><span>Price no Toll (Commissionable Base)</span><span class="gs-num">' + money(calc.priceNoToll) + "</span></div>" +
          '<div class="gs-p-row"><span>Driver Share + 100% Tolls (Driver Total)</span><span class="gs-num"><strong>' + money(calc.driverTotal) + "</strong></span></div>" +
          '<div class="gs-p-row gs-muted-row"><span>Company Service Fee</span><span class="gs-num">' + money(calc.companyFee) + "</span></div>" +
          '<div class="gs-p-row"><span>Less: Cash Collected</span><span class="gs-num gs-ded">' + money(-calc.cash) + "</span></div>" +
          '<div class="gs-p-row"><span>Less: Advance + 3% Fee</span><span class="gs-num gs-ded">' + money(-(calc.advance + calc.advanceFee)) + "</span></div>" +
          '<div class="gs-p-row"><span>Less: Capped Loan Deduction (Never &lt; $0)</span><span class="gs-num gs-ded">' + money(-calc.loanDeduction) + "</span></div>" +
          '<div class="gs-p-total"><span>FINAL NET PAYOUT</span><span class="gs-num" data-testid="gs-payslip-net">' + money(calc.netPayout) + "</span></div>" +
        "</div>";

      payslipBox.querySelectorAll("[data-payslip-driver]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          selectedId = btn.getAttribute("data-payslip-driver");
          renderPayables();
          renderPayslip();
          renderEmailPreview();
          if (activeTab === "payslip") switchTab("payslip");
        });
      });
    }

    function renderReport() {
      if (!reportBox) return;
      var totals = { gross: 0, driverTotal: 0, companyFee: 0, loans: 0, net: 0 };
      var rowsHtml = "";

      snapshot.forEach(function (d) {
        var c = computeDriver(d);
        totals.gross += c.gross;
        totals.driverTotal += c.driverTotal;
        totals.companyFee += c.companyFee;
        totals.loans += c.loanDeduction;
        totals.net += c.netPayout;

        rowsHtml +=
          "<tr>" +
            "<td><strong>" + d.name + "</strong></td>" +
            "<td>" + c.tierLabel + "</td>" +
            '<td class="gs-num">' + money(c.gross) + "</td>" +
            '<td class="gs-num">' + money(c.companyFee) + "</td>" +
            '<td class="gs-num">' + money(c.loanDeduction) + "</td>" +
            '<td class="gs-num"><strong>' + money(c.netPayout) + "</strong></td>" +
          "</tr>";
      });

      reportBox.innerHTML =
        '<div class="gs-report-kpis">' +
          '<div class="gs-rkpi"><span>FLEET GROSS</span><strong>' + money(totals.gross) + "</strong></div>" +
          '<div class="gs-rkpi"><span>COMPANY FEES</span><strong>' + money(totals.companyFee) + "</strong></div>" +
          '<div class="gs-rkpi"><span>LOANS RECOVERED</span><strong>' + money(totals.loans) + "</strong></div>" +
          '<div class="gs-rkpi gs-rkpi-net"><span>TOTAL NET PAYOUTS</span><strong>' + money(totals.net) + "</strong></div>" +
        "</div>" +
        '<div class="sheet-scroll">' +
          '<table class="gs-report-table">' +
            "<thead><tr><th>Driver</th><th>Rule Applied</th><th>Gross Fare</th><th>Company Fee</th><th>Loan Recovered</th><th>Net Payout</th></tr></thead>" +
            "<tbody>" + rowsHtml + "</tbody>" +
          "</table>" +
        "</div>";
    }

    function renderEmailPreview() {
      if (!emailBox) return;
      var d = findDriver(snapshot, selectedId);
      var calc = computeDriver(d);
      var statusBadge = isDirty
        ? '<span class="email-badge-pending mono">OUTDATED &middot; RE-RUN TO DISPATCH</span>'
        : '<span class="email-badge-sent mono">SENT &middot; ' + lastRunTime + "</span>";

      emailBox.innerHTML =
        '<div class="email-panel-head">' +
          "<div>" +
            '<span class="mono tile-label">AUTOMATED EMAIL DISPATCHED</span>' +
            '<div class="email-subject">Weekly Payslip &mdash; Nov 23 to Nov 29 (' + d.name + ")</div>" +
          "</div>" +
          statusBadge +
        "</div>" +
        '<div class="email-driver-switch">' +
          '<span class="mono muted-xs">PREVIEW DRIVER EMAIL:</span>' +
          '<div class="email-pills">' +
            snapshot
              .map(function (item) {
                var act = item.id === selectedId ? " is-active" : "";
                return (
                  '<button type="button" class="chip-btn' + act + '" data-email-driver="' + item.id + '">' +
                  item.name +
                  "</button>"
                );
              })
              .join("") +
          "</div>" +
        "</div>" +
        '<div class="email-card-body">' +
          '<div class="email-meta-line mono"><span>To:</span> ' + d.email + ' &nbsp;&middot;&nbsp; <span>Attachment:</span> Payslip_' + d.id + "_Nov29.pdf</div>" +
          '<div class="email-payout-strip">' +
            "<div>" +
              '<span class="mono muted-xs">NET DEPOSIT AMOUNT</span>' +
              '<div class="email-net-amount mono tabular-nums" data-testid="email-net-payout">' + money(calc.netPayout) + "</div>" +
            "</div>" +
            '<div class="email-breakdown mono">' +
              "<span>Gross: " + money(calc.gross) + "</span>" +
              "<span>Tolls: " + money(calc.tolls) + "</span>" +
              "<span>Loan Ded: " + money(-calc.loanDeduction) + "</span>" +
            "</div>" +
          "</div>" +
        "</div>";

      emailBox.querySelectorAll("[data-email-driver]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          selectedId = btn.getAttribute("data-email-driver");
          renderPayables();
          renderPayslip();
          renderEmailPreview();
        });
      });
    }

    function renderAllOutputs() {
      renderSettings();
      renderPayslip();
      renderReport();
      renderEmailPreview();
    }

    function runAutomation() {
      if (isRunning) return;
      isRunning = true;
      if (runBtn) runBtn.disabled = true;

      var reducedMotion =
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      function finalizeRun() {
        snapshot = JSON.parse(JSON.stringify(drivers));
        isDirty = false;
        var now = new Date();
        lastRunTime =
          now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) +
          " (Synced)";
        if (dirtyBanner) dirtyBanner.hidden = true;
        if (payablesBody) {
          payablesBody.querySelectorAll("tr").forEach(function (r) {
            r.classList.remove("gs-row-scanning");
          });
        }
        renderAllOutputs();
        switchTab("payslip");
        if (toastEl) {
          toastEl.textContent = "Generated 3 Payslips, updated Weekly Report & emailed 3 drivers.";
          toastEl.hidden = false;
        }
        if (runBtn) runBtn.disabled = false;
        isRunning = false;
      }

      if (reducedMotion) {
        finalizeRun();
        return;
      }

      switchTab("payables");
      if (toastEl) {
        toastEl.textContent = "Running Apps Script: runWeeklyPayroll() — scanning Payables & Loans...";
        toastEl.hidden = false;
      }
      if (payablesBody) {
        payablesBody.querySelectorAll("tr").forEach(function (r) {
          r.classList.add("gs-row-scanning");
        });
      }

      window.setTimeout(function () {
        if (toastEl) {
          toastEl.textContent = "Applying 90%/95%/Tiered rules & stamping idempotent Loan Ledger...";
        }
        switchTab("settings");
      }, 280);

      window.setTimeout(finalizeRun, 620);
    }

    sheetTabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        switchTab(tab.getAttribute("data-sheet-tab"));
      });
    });

    if (runBtn) {
      runBtn.addEventListener("click", runAutomation);
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        drivers = cloneDrivers();
        snapshot = cloneDrivers();
        selectedId = "104";
        isDirty = false;
        if (dirtyBanner) dirtyBanner.hidden = true;
        if (toastEl) toastEl.hidden = true;
        renderPayables();
        renderAllOutputs();
        switchTab("payables");
      });
    }

    renderPayables();
    renderAllOutputs();
    switchTab("payables");

    return {
      run: runAutomation
    };
  }

  global.PayrollSheetDemo = {
    create: createPayrollController,
    computeDriver: computeDriver
  };
})(window);
