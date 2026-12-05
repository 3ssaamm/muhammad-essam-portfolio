(function (global) {
  "use strict";

  var DEFAULT_DRIVERS = [
    {
      id: "104",
      name: "Driver #104",
      tier: "standard",
      gross: 1450,
      tolls: 110,
      cash: 280,
      advance: 100,
      installment: 150,
      loanTotal: 900,
      loanPaid: 480,
      loanRem: 420
    },
    {
      id: "112",
      name: "Driver #112",
      tier: "promo",
      gross: 1620,
      tolls: 95,
      cash: 190,
      advance: 0,
      installment: 120,
      loanTotal: 600,
      loanPaid: 360,
      loanRem: 240
    },
    {
      id: "118",
      name: "Driver #118",
      tier: "tiered",
      gross: 1840,
      tolls: 140,
      cash: 310,
      advance: 50,
      installment: 200,
      loanTotal: 1200,
      loanPaid: 550,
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
      tierLabel = "Promo 95%";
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
    var loanTotal = Math.max(loanRem, Number(d.loanTotal) || loanRem);
    var loanPct = loanTotal > 0
      ? Math.min(100, Math.round(((loanTotal - loanAfter) / loanTotal) * 100))
      : 100;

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
      loanTotal: loanTotal,
      loanPct: loanPct,
      netPayout: netPayout
    };
  }

  function createSheetPortalController(opts) {
    var sheetBody = opts.sheetBody;
    var portalContainer = opts.portalContainer;
    var formulaBar = opts.formulaBar;
    var drivers = cloneDrivers();
    var selectedId = "104";

    function getSelected() {
      for (var i = 0; i < drivers.length; i += 1) {
        if (drivers[i].id === selectedId) return drivers[i];
      }
      return drivers[0];
    }

    function updateFormulaBar(d, calc) {
      if (!formulaBar) return;
      formulaBar.textContent =
        d.name +
        " | =MAX(0, MIN(" +
        money(d.installment) +
        ", " +
        money(d.loanRem) +
        ", " +
        money(Math.max(0, calc.availableFunds)) +
        ")) -> Loan Ded: " +
        money(calc.loanDeduction) +
        " | Net: " +
        money(calc.netPayout);
    }

    function renderSheet() {
      if (!sheetBody) return;
      sheetBody.innerHTML = "";

      drivers.forEach(function (d) {
        var calc = computeDriver(d);
        var tr = document.createElement("tr");
        if (d.id === selectedId) {
          tr.className = "is-selected-row";
        }

        tr.innerHTML =
          '<td class="cell-driver"><button type="button" class="row-pick-btn mono" data-pick="' + d.id + '">' + d.name + "</button></td>" +
          '<td><select class="sheet-select mono" data-field="tier" data-id="' + d.id + '" aria-label="Commission tier for ' + d.name + '">' +
            '<option value="standard"' + (d.tier === "standard" ? " selected" : "") + ">Std 90%</option>" +
            '<option value="promo"' + (d.tier === "promo" ? " selected" : "") + ">Promo 95%</option>" +
            '<option value="tiered"' + (d.tier === "tiered" ? " selected" : "") + ">Tier 80/90%</option>" +
          "</select></td>" +
          '<td><input type="number" class="sheet-input mono tabular-nums" data-field="gross" data-id="' + d.id + '" value="' + d.gross + '" min="0" step="10" aria-label="Gross fare for ' + d.name + '"></td>' +
          '<td><input type="number" class="sheet-input mono tabular-nums" data-field="tolls" data-id="' + d.id + '" value="' + d.tolls + '" min="0" step="5" aria-label="Tolls for ' + d.name + '"></td>' +
          '<td><input type="number" class="sheet-input mono tabular-nums" data-field="cash" data-id="' + d.id + '" value="' + d.cash + '" min="0" step="10" aria-label="Cash collected for ' + d.name + '"></td>' +
          '<td><input type="number" class="sheet-input mono tabular-nums" data-field="advance" data-id="' + d.id + '" value="' + d.advance + '" min="0" step="10" aria-label="Advance for ' + d.name + '"></td>' +
          '<td><input type="number" class="sheet-input mono tabular-nums" data-field="installment" data-id="' + d.id + '" value="' + d.installment + '" min="0" step="10" aria-label="Loan installment for ' + d.name + '"></td>' +
          '<td class="cell-net mono tabular-nums" data-net-id="' + d.id + '">' + money(calc.netPayout) + "</td>";

        sheetBody.appendChild(tr);
      });

      sheetBody.querySelectorAll(".row-pick-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          selectedId = btn.getAttribute("data-pick");
          renderAll();
        });
      });

      sheetBody.querySelectorAll(".sheet-select, .sheet-input").forEach(function (ctrl) {
        var evt = ctrl.tagName === "SELECT" ? "change" : "input";
        ctrl.addEventListener(evt, function () {
          var id = ctrl.getAttribute("data-id");
          var field = ctrl.getAttribute("data-field");
          selectedId = id;
          for (var i = 0; i < drivers.length; i += 1) {
            if (drivers[i].id === id) {
              if (field === "tier") {
                drivers[i].tier = ctrl.value;
              } else {
                var val = parseFloat(ctrl.value);
                drivers[i][field] = Number.isFinite(val) && val >= 0 ? val : 0;
              }
              var updated = computeDriver(drivers[i]);
              var netCell = sheetBody.querySelector('[data-net-id="' + id + '"]');
              if (netCell) netCell.textContent = money(updated.netPayout);
              sheetBody.querySelectorAll("tr").forEach(function (row, idx) {
                row.classList.toggle("is-selected-row", drivers[idx].id === selectedId);
              });
              updateFormulaBar(drivers[i], updated);
              renderPortal();
              break;
            }
          }
        });
      });

      var sel = getSelected();
      updateFormulaBar(sel, computeDriver(sel));
    }

    function renderPortal() {
      if (!portalContainer) return;
      var d = getSelected();
      var calc = computeDriver(d);

      var pillsHtml = drivers
        .map(function (item) {
          var active = item.id === d.id ? " is-active" : "";
          return (
            '<button type="button" class="driver-pill mono' +
            active +
            '" data-driver-id="' +
            item.id +
            '">' +
            item.name +
            "</button>"
          );
        })
        .join("");

      portalContainer.innerHTML =
        '<div class="portal-top-strip">' +
          '<div class="driver-pills" role="group" aria-label="Select Driver">' +
            pillsHtml +
          "</div>" +
          '<span class="portal-tier-tag mono">' +
            calc.tierLabel +
            " &middot; " +
            (calc.effectiveRate * 100).toFixed(2) +
            "%</span>" +
        "</div>" +
        '<div class="portal-payout-hero">' +
          "<div>" +
            '<span class="mono muted-xs">WEEKLY TAKE-HOME PAYOUT</span>' +
            '<div class="payout-amount mono tabular-nums" data-testid="portal-net-payout">' +
              money(calc.netPayout) +
            "</div>" +
          "</div>" +
          '<div class="portal-hero-actions">' +
            '<button type="button" class="btn-chip-accent mono" id="sp-add-adv">+ $100 Advance</button>' +
            '<button type="button" class="btn-chip-ghost mono" id="sp-reset-btn">Reset</button>' +
          "</div>" +
        "</div>" +
        '<div class="portal-metrics-grid">' +
          '<div class="pm-cell">' +
            '<span class="mono muted-xs">PRICE NO TOLL</span>' +
            '<strong class="mono tabular-nums">' + money(calc.priceNoToll) + "</strong>" +
          "</div>" +
          '<div class="pm-cell">' +
            '<span class="mono muted-xs">100% TOLLS</span>' +
            '<strong class="mono tabular-nums">' + money(calc.tolls) + "</strong>" +
          "</div>" +
          '<div class="pm-cell">' +
            '<span class="mono muted-xs">3% ADVANCE FEE</span>' +
            '<strong class="mono tabular-nums">' + money(-calc.advanceFee) + "</strong>" +
          "</div>" +
          '<div class="pm-cell">' +
            '<span class="mono muted-xs">CAPPED LOAN DED.</span>' +
            '<strong class="mono tabular-nums">' + money(-calc.loanDeduction) + "</strong>" +
          "</div>" +
        "</div>" +
        '<div class="loan-progress-card">' +
          '<div class="loan-progress-head">' +
            '<span class="mono muted-xs">LOAN AMORTIZATION PROGRESS</span>' +
            '<span class="mono tabular-nums">' +
              money(calc.loanAfter) +
              " left (" +
              calc.loanPct +
              "% paid)" +
            "</span>" +
          "</div>" +
          '<div class="loan-track"><div class="loan-fill" style="width:' + calc.loanPct + '%"></div></div>' +
        "</div>";

      portalContainer.querySelectorAll(".driver-pill").forEach(function (pill) {
        pill.addEventListener("click", function () {
          selectedId = pill.getAttribute("data-driver-id");
          renderAll();
        });
      });

      var advBtn = portalContainer.querySelector("#sp-add-adv");
      if (advBtn) {
        advBtn.addEventListener("click", function () {
          d.advance = Math.round((Number(d.advance) + 100) * 100) / 100;
          renderAll();
        });
      }

      var resetBtn = portalContainer.querySelector("#sp-reset-btn");
      if (resetBtn) {
        resetBtn.addEventListener("click", function () {
          drivers = cloneDrivers();
          selectedId = "104";
          renderAll();
        });
      }
    }

    function renderAll() {
      renderSheet();
      renderPortal();
    }

    renderAll();

    return {
      reset: function () {
        drivers = cloneDrivers();
        selectedId = "104";
        renderAll();
      },
      renderAll: renderAll
    };
  }

  global.SheetPortalEngine = {
    create: createSheetPortalController,
    computeDriver: computeDriver
  };
})(window);
