/* =====================================================
  FORGE CHECKOUT PAGE MODULE
  Checkout page flow + loyalty display blocks
===================================================== */

window.ForgeCheckoutPage = {
  selectedRedeemPoints: 0,

  initCheckoutFlow() {
    const checkoutPage = document.querySelector(".fp-checkout-page");
    if (!checkoutPage) return;

    const path = window.location.pathname;
    const stepMap = {
      "/cart": { panel: "checkoutStepCart", active: "cart" },
      "/checkout": { panel: "checkoutStepDelivery", active: "checkout" },
      "/extra_info": { panel: "checkoutStepExtraInfo", active: "extra_info" },
      "/payment": { panel: "checkoutStepPayment", active: "payment" },
    };

    const currentStep = stepMap[path] || stepMap["/cart"];

    document.querySelectorAll(".fp-checkout-panel").forEach((panel) => {
      panel.style.display = "none";
    });

    const activePanel = document.getElementById(currentStep.panel);
    if (activePanel) activePanel.style.display = "block";

    document.querySelectorAll(".fp-checkout-step").forEach((step) => {
      const stepName = step.dataset.stepLink;
      step.classList.remove("active", "done");

      if (stepName === currentStep.active) step.classList.add("active");

      if (
        (currentStep.active === "checkout" && stepName === "cart") ||
        (currentStep.active === "extra_info" &&
          ["cart", "checkout"].includes(stepName)) ||
        (currentStep.active === "payment" &&
          ["cart", "checkout", "extra_info"].includes(stepName))
      ) {
        step.classList.add("done");
      }
    });

    ForgeCart.setCheckoutRefreshHandler(() => {
      ForgeCheckout.renderSummaryExtraInfo();
      this.renderCheckoutLoyaltyBlocks();
    });

    ForgeCart.renderReviewItems();
    ForgeCart.bindReviewActions();
    ForgeCart.renderOrderSummaries();

    ForgeCheckout.initCheckoutPage();
    ForgeCheckout.renderSummaryExtraInfo();
    this.renderCheckoutLoyaltyBlocks();
  },

  getForgeLoyaltyTier(yearlySpend) {
    if (yearlySpend >= 30000) {
      return { name: "Legend", icon: "🏆", threshold: 30000 };
    }

    if (yearlySpend >= 10000) {
      return { name: "Master", icon: "🥈", threshold: 10000 };
    }

    if (yearlySpend >= 2500) {
      return { name: "Apprentice", icon: "🥉", threshold: 2500 };
    }

    return { name: "None", icon: "—", threshold: 0 };
  },

  getForgeNextTier(yearlySpend) {
    if (yearlySpend < 2500) {
      return { name: "Apprentice", icon: "🥉", threshold: 2500 };
    }

    if (yearlySpend < 10000) {
      return { name: "Master", icon: "🥈", threshold: 10000 };
    }

    if (yearlySpend < 30000) {
      return { name: "Legend", icon: "🏆", threshold: 30000 };
    }

    return null;
  },

  getForgeLoyaltyState() {
    const totals = ForgeCart.getTotals();
    const userLoyalty = ForgeLoyalty.getCurrentUserLoyalty();

    return {
      joined: userLoyalty.joined,
      yearlySpend: userLoyalty.yearlySpend,
      availablePoints: userLoyalty.availablePoints,
      redeemPoints: this.selectedRedeemPoints || 0,
      orderSubtotal: totals.subtotal,
      delivery: totals.delivery,
      taxes: totals.taxes,
      orderTotal: totals.total,
    };
  },

  renderCheckoutLoyaltyBlocks() {
    const summaries = document.querySelectorAll(".fp-order-summary");
    if (!summaries.length) return;

    const loyalty = this.getForgeLoyaltyState();
    const currentPath = window.location.pathname;
    const currentTier = this.getForgeLoyaltyTier(loyalty.yearlySpend);
    const nextTier = this.getForgeNextTier(loyalty.yearlySpend);
    const spendMore = nextTier
      ? Math.max(nextTier.threshold - loyalty.yearlySpend, 0)
      : 0;
    const orderPoints = Math.floor(loyalty.orderTotal);

    const maxRedeemablePoints =
      Math.floor(
        Math.min(loyalty.availablePoints, Math.floor(loyalty.orderTotal) * 100) /
          100
      ) * 100;

    const canRedeemOnPayment =
      currentPath === "/payment" &&
      loyalty.joined &&
      loyalty.availablePoints >= 100 &&
      loyalty.redeemPoints > 0;

    const redeemedPoints = canRedeemOnPayment
      ? Math.min(loyalty.redeemPoints, maxRedeemablePoints)
      : 0;

    const pointsDiscount = canRedeemOnPayment
      ? Math.floor(redeemedPoints / 100)
      : 0;

    const finalTotal = Math.max(loyalty.orderTotal - pointsDiscount, 0);

    const progressPercent = nextTier
      ? Math.min((loyalty.yearlySpend / nextTier.threshold) * 100, 100)
      : 100;

    const loyaltyBlockHTML = `
      <div class="fp-loyalty-box">
        <div class="fp-loyalty-head">
          <span class="fp-loyalty-icon">${currentTier.icon}</span>
          <div>
            <strong>Forge Plumbers Points</strong>
            <p>Earn 1 point for every $1 spent.</p>
          </div>
        </div>

        <div class="fp-loyalty-row">
          <span>Current Status</span>
          <strong>${currentTier.name}</strong>
        </div>

        <div class="fp-loyalty-row">
          <span>Next Tier</span>
          <strong>${
            nextTier
              ? `Spend ${formatForgeMoney(spendMore)} more to reach ${
                  nextTier.icon
                } ${nextTier.name}`
              : "You’ve reached the highest tier"
          }</strong>
        </div>

        <div class="fp-loyalty-progress">
          <span style="width:${progressPercent}%"></span>
        </div>

        <div class="fp-loyalty-points">
          ${
            loyalty.joined
              ? `Total points earned on this order: <strong>${orderPoints} pts</strong>`
              : `Potential points you can earn on this order: <strong>${orderPoints} pts</strong>`
          }
        </div>

        ${
          !loyalty.joined
            ? `<a href="/plumbers-points" class="fp-loyalty-link" data-link>
                Join Plumbers Points Program now to start earning points
              </a>`
            : ""
        }
      </div>
    `;

    summaries.forEach((summary) => {
      summary.querySelector(".fp-loyalty-box")?.remove();
      summary.querySelector(".fp-summary-points-discount")?.remove();
      summary.querySelector(".fp-summary-primary-auto")?.remove();

      const totalRow = summary.querySelector(".fp-summary-total-row");
      const totalStrong = totalRow?.querySelector("strong");

      if (totalStrong) {
        totalStrong.textContent = formatForgeMoney(loyalty.orderTotal);
      }

      if (currentPath === "/payment" && pointsDiscount > 0 && totalRow) {
        totalRow.insertAdjacentHTML(
          "beforebegin",
          `
            <div class="fp-summary-row fp-summary-points-discount">
              <span>Points Discount</span>
              <strong>−${formatForgeMoney(pointsDiscount)}</strong>
            </div>
          `
        );

        if (totalStrong) totalStrong.textContent = formatForgeMoney(finalTotal);
      }

      const primaryButton = summary.querySelector(
        ".fp-confirm-btn, .fp-pay-now-btn"
      );

      if (primaryButton) {
        primaryButton.insertAdjacentHTML("beforebegin", loyaltyBlockHTML);
      } else {
        summary.insertAdjacentHTML("beforeend", loyaltyBlockHTML);

        const autoButtonHTML =
          this.getCheckoutSummaryAutoButtonHTML(currentPath);

        if (autoButtonHTML) {
          summary.insertAdjacentHTML("beforeend", autoButtonHTML);
        }
      }
    });

    this.renderPaymentPointsPanel({
      loyalty,
      currentTier,
      redeemedPoints,
      pointsDiscount,
      finalTotal,
      orderPoints,
      maxRedeemablePoints,
    });
  },

  getCheckoutSummaryAutoButtonHTML(path) {
    if (path === "/cart") {
      return `<a href="/checkout" data-link class="fp-confirm-btn fp-summary-primary-auto">Process Checkout ›</a>`;
    }

    if (path === "/extra_info") {
      return `<a href="/payment" data-link class="fp-confirm-btn fp-summary-primary-auto">Continue Checkout ›</a>`;
    }

    return "";
  },

  renderPaymentPointsPanel({
    loyalty,
    currentTier,
    redeemedPoints,
    pointsDiscount,
    finalTotal,
    orderPoints,
    maxRedeemablePoints,
  }) {
    const paymentMain = document.querySelector(
      "#checkoutStepPayment .fp-checkout-main"
    );

    if (!paymentMain) return;

    paymentMain.querySelector(".fp-use-points-panel")?.remove();

    if (!loyalty.joined || loyalty.availablePoints < 100) return;

    const earnedAfterOrder = Math.floor(finalTotal);
    const newBalance =
      loyalty.availablePoints - redeemedPoints + earnedAfterOrder;

    const pointsNote =
      redeemedPoints > 0
        ? `✓ ${redeemedPoints.toLocaleString()} pts applied — ${formatForgeMoney(
            pointsDiscount
          )} discount added`
        : `No points applied yet. Points can only be redeemed in blocks of 100.`;

    const panelHTML = `
      <section class="fp-use-points-panel">
        <div class="fp-use-points-card">
          <h3>💰 Use Your Points</h3>

          <div class="fp-use-points-balance">
            <span>Available Balance:</span>
            <strong>${loyalty.availablePoints.toLocaleString()} pts = ${formatForgeMoney(
      loyalty.availablePoints / 100
    )}</strong>
          </div>

          <div class="fp-use-points-apply">
            <h4>Apply points to this order</h4>
            <p>Redeem in blocks of 100 points. Every 100 pts = $1 off.</p>

            <div class="fp-use-points-quick">
              <button type="button" data-points-use="1000">Use 1000 pts</button>
              <button type="button" data-points-use="2000">Use 2000 pts</button>
              <button type="button" data-points-use="half">Use 50%</button>
              <button type="button" data-points-use="max">Use Max</button>
              <button type="button" data-points-use="clear" class="clear">Clear</button>
            </div>

            <div class="fp-use-points-inline">
              <input
                class="fp-use-points-input"
                id="checkoutRedeemPointsInput"
                type="number"
                min="0"
                step="100"
                value="${redeemedPoints}"
              />

              <div class="fp-use-points-result">
                = ${formatForgeMoney(pointsDiscount)} off
              </div>

              <button type="button" id="checkoutApplyPointsButton">Apply</button>
            </div>

            <div class="fp-use-points-note ${
              redeemedPoints > 0 ? "success" : "neutral"
            }">
              ${pointsNote}
            </div>
          </div>

          <div class="fp-use-points-summary">
            ${
              redeemedPoints > 0
                ? `
                  <div class="fp-use-points-summary-row discount">
                    <span>🏷 Plumber Points Discount (${redeemedPoints.toLocaleString()} pts)</span>
                    <strong>−${formatForgeMoney(pointsDiscount)}</strong>
                  </div>
                `
                : ""
            }

            <div class="fp-use-points-summary-row">
              <span>GST (10%)</span>
              <strong>${formatForgeMoney(loyalty.taxes)}</strong>
            </div>

            <div class="fp-use-points-summary-total">
              <span>Total</span>
              <strong>${formatForgeMoney(finalTotal)}</strong>
            </div>
          </div>

          <div class="fp-use-points-earned">
            <strong>After payment you'll earn:</strong>
            +${orderPoints} pts on ${formatForgeMoney(
      loyalty.orderTotal
    )} gross<br />
            <strong>Points redeemed:</strong> -${redeemedPoints.toLocaleString()} pts
            &nbsp; | &nbsp;
            <strong>New balance:</strong> ${newBalance.toLocaleString()} pts
          </div>
        </div>
      </section>
    `;

    const paymentBox = paymentMain.querySelector(".fp-payment-box");

    if (paymentBox) {
      paymentBox.insertAdjacentHTML("afterend", panelHTML);
    } else {
      paymentMain.insertAdjacentHTML("beforeend", panelHTML);
    }

    this.bindPaymentPointsPanel({
      loyalty,
      maxRedeemablePoints,
    });
  },

  bindPaymentPointsPanel({ loyalty, maxRedeemablePoints }) {
    const input = document.querySelector("#checkoutRedeemPointsInput");
    const applyButton = document.querySelector("#checkoutApplyPointsButton");
    const quickButtons = document.querySelectorAll("[data-points-use]");

    if (!input) return;

    const applyPoints = (points) => {
      const rawPoints = Math.max(0, Number(points) || 0);
      const roundedPoints = Math.floor(rawPoints / 100) * 100;

      const cleanPoints = Math.max(
        0,
        Math.min(roundedPoints, maxRedeemablePoints)
      );

      this.selectedRedeemPoints = cleanPoints;
      this.renderCheckoutLoyaltyBlocks();
    };

    quickButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const value = button.dataset.pointsUse;

        if (value === "max") {
          applyPoints(maxRedeemablePoints);
          return;
        }

        if (value === "half") {
          applyPoints(Math.floor(maxRedeemablePoints / 2));
          return;
        }

        if (value === "clear") {
          applyPoints(0);
          return;
        }

        applyPoints(value);
      });
    });

    applyButton?.addEventListener("click", () => {
      applyPoints(input.value);
    });

    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        applyPoints(input.value);
      }
    });

    input.addEventListener("change", () => {
      applyPoints(input.value);
    });
  },
};

/* Backwards-compatible global wrappers for main.js during migration */
window.initCheckoutFlow = function () {
  return window.ForgeCheckoutPage.initCheckoutFlow();
};

window.getForgeLoyaltyTier = function (yearlySpend) {
  return window.ForgeCheckoutPage.getForgeLoyaltyTier(yearlySpend);
};

window.getForgeNextTier = function (yearlySpend) {
  return window.ForgeCheckoutPage.getForgeNextTier(yearlySpend);
};

window.getForgeLoyaltyState = function () {
  return window.ForgeCheckoutPage.getForgeLoyaltyState();
};

window.renderCheckoutLoyaltyBlocks = function () {
  return window.ForgeCheckoutPage.renderCheckoutLoyaltyBlocks();
};

window.getCheckoutSummaryAutoButtonHTML = function (path) {
  return window.ForgeCheckoutPage.getCheckoutSummaryAutoButtonHTML(path);
};

window.renderPaymentPointsPanel = function (data) {
  return window.ForgeCheckoutPage.renderPaymentPointsPanel(data);
};