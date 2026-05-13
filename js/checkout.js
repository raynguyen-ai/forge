/* =====================================================
  FORGE CHECKOUT
  Mock checkout data, delivery address, extra info and order creation
===================================================== */

window.ForgeCheckout = {
  extraInfoStatusTimer: null,

  getCheckoutData() {
    return ForgeStore.get(ForgeStore.keys.checkout, {
      deliveryMethod: "Shipping",
      address: null,
      purchaseOrderNumber: "",
      customerServiceNote: "",
      redeemPoints: 0,
    });
  },

  saveCheckoutData(data) {
    ForgeStore.set(ForgeStore.keys.checkout, {
      ...this.getCheckoutData(),
      ...data,
    });
  },

  initCheckoutPage() {
    this.renderDeliveryAddressArea();
    this.renderPaymentAddressConfirm();
    this.bindDeliveryMethod();
    this.initExtraInfo();
    this.renderSummaryExtraInfo();
    this.renderInteractivePointsPanel();
    this.bindPaymentButton();
  },

  getCurrentAddress() {
    const checkoutData = this.getCheckoutData();
    const user = ForgeAuth.getCurrentUser();

    return checkoutData.address || user?.address || null;
  },

  renderDeliveryAddressArea() {
    const area = document.querySelector("#checkoutAddressArea");
    if (!area) return;

    const address = this.getCurrentAddress();

    if (!address || !address.street) {
      area.innerHTML = `
        <button class="fp-add-address-card" type="button" id="addCheckoutAddressButton">
          <span>+</span>
          Add address
        </button>
      `;

      this.bindAddressButtons();
      return;
    }

    area.innerHTML = `
      <div class="fp-saved-address-card">
        <div>
          <strong>Delivery address</strong>
          <p>
            ${this.escapeHTML(address.street)}<br />
            ${this.escapeHTML(address.suburb)} ${this.escapeHTML(
      address.state
    )} ${this.escapeHTML(address.postcode)}<br />
            ${this.escapeHTML(address.country || "Australia")}
          </p>
        </div>

        <button type="button" id="editCheckoutAddressButton">
          ✎ Edit
        </button>
      </div>
    `;

    this.bindAddressButtons();
  },

  renderPaymentAddressConfirm() {
    const area = document.querySelector("#paymentAddressConfirm");
    if (!area) return;

    const address = this.getCurrentAddress();

    if (!address || !address.street) {
      area.innerHTML = `
        <div class="fp-address-confirm warning">
          <strong>Delivery &amp; Billing:</strong>
          <span>No delivery address added yet.</span>
          <a href="/checkout" data-link>+ Add address</a>
        </div>
      `;
      return;
    }

    area.innerHTML = `
      <div class="fp-address-confirm">
        <strong>Delivery &amp; Billing:</strong>
        <span>
          ${this.escapeHTML(address.street)}, 
          ${this.escapeHTML(address.suburb)} ${this.escapeHTML(
      address.state
    )} ${this.escapeHTML(address.postcode)}, 
          ${this.escapeHTML(address.country || "Australia")}
        </span>
        <a href="/checkout" data-link>✎ Edit</a>
      </div>
    `;
  },

  bindAddressButtons() {
    const addButton = document.querySelector("#addCheckoutAddressButton");
    const editButton = document.querySelector("#editCheckoutAddressButton");

    addButton?.addEventListener("click", () => this.renderAddressForm());
    editButton?.addEventListener("click", () => this.renderAddressForm());
  },

  renderAddressForm() {
    const area = document.querySelector("#checkoutAddressArea");
    if (!area) return;

    const address = this.getCurrentAddress() || {
      street: "",
      suburb: "",
      state: "",
      postcode: "",
      country: "Australia",
    };

    area.innerHTML = `
      <div class="fp-address-form-card">
        <div class="fp-address-form-head">
          <strong>Delivery address</strong>
          <span>Save this address to your Forge account for faster checkout.</span>
        </div>

        <div class="fp-address-form-grid">
          <label>
            <span>Street address</span>
            <input id="checkoutStreet" type="text" value="${this.escapeHTML(
              address.street || ""
            )}" />
          </label>

          <label>
            <span>Suburb</span>
            <input id="checkoutSuburb" type="text" value="${this.escapeHTML(
              address.suburb || ""
            )}" />
          </label>

          <label>
            <span>State</span>
            <select id="checkoutState">
              ${this.renderStateOptions(address.state)}
            </select>
          </label>

          <label>
            <span>Postcode</span>
            <input id="checkoutPostcode" type="text" inputmode="numeric" value="${this.escapeHTML(
              address.postcode || ""
            )}" />
          </label>

          <label>
            <span>Country</span>
            <input id="checkoutCountry" type="text" value="${this.escapeHTML(
              address.country || "Australia"
            )}" />
          </label>
        </div>

        <div class="fp-address-form-error" id="checkoutAddressError"></div>

        <div class="fp-address-form-actions">
          <button type="button" class="fp-blue-btn" id="saveCheckoutAddressButton">
            Save address
          </button>

          <button type="button" class="fp-dark-btn" id="cancelCheckoutAddressButton">
            Cancel
          </button>
        </div>
      </div>
    `;

    document
      .querySelector("#saveCheckoutAddressButton")
      ?.addEventListener("click", () => this.saveAddressFromForm());

    document
      .querySelector("#cancelCheckoutAddressButton")
      ?.addEventListener("click", () => this.renderDeliveryAddressArea());
  },

  saveAddressFromForm() {
    const street = document.querySelector("#checkoutStreet")?.value.trim();
    const suburb = document.querySelector("#checkoutSuburb")?.value.trim();
    const state = document.querySelector("#checkoutState")?.value.trim();
    const postcode = document.querySelector("#checkoutPostcode")?.value.trim();
    const country = document.querySelector("#checkoutCountry")?.value.trim();

    const errorBox = document.querySelector("#checkoutAddressError");

    if (!street || !suburb || !state || !postcode) {
      if (errorBox) {
        errorBox.textContent =
          "Please complete street, suburb, state and postcode.";
        errorBox.classList.add("show");
      }
      return;
    }

    const address = {
      street,
      suburb,
      state,
      postcode,
      country: country || "Australia",
    };

    this.saveCheckoutData({ address });

    const user = ForgeAuth.getCurrentUser();
    if (user) {
      const users = ForgeAuth.getUsers();
      const index = users.findIndex((item) => item.id === user.id);

      if (index >= 0) {
        users[index].address = address;
        ForgeAuth.saveUsers(users);
      }
    }

    this.renderDeliveryAddressArea();
    this.renderPaymentAddressConfirm();
  },

  bindDeliveryMethod() {
    document
      .querySelectorAll('input[name="deliveryMethod"]')
      .forEach((input) => {
        input.addEventListener("change", () => {
          const label = input.closest(".fp-delivery-option");
          const method =
            label?.querySelector("strong")?.textContent.trim() || "Shipping";

          document.querySelectorAll(".fp-delivery-option").forEach((option) => {
            option.classList.remove("active");
          });

          label?.classList.add("active");
          this.saveCheckoutData({ deliveryMethod: method });
        });
      });
  },

  initExtraInfo() {
    const poInput = document.querySelector("#checkoutPurchaseOrder");
    const noteInput = document.querySelector("#checkoutCustomerNote");
    const statusBox = document.querySelector("#checkoutExtraInfoStatus");

    if (!poInput && !noteInput) return;

    const checkoutData = this.getCheckoutData();

    if (poInput) {
      poInput.value = checkoutData.purchaseOrderNumber || "";
    }

    if (noteInput) {
      noteInput.value = checkoutData.customerServiceNote || "";
    }

    const saveExtraInfo = () => {
      this.saveCheckoutData({
        purchaseOrderNumber: poInput?.value.trim() || "",
        customerServiceNote: noteInput?.value.trim() || "",
      });

      this.renderSummaryExtraInfo();

      if (statusBox) {
        statusBox.textContent = "Saved automatically";
        statusBox.classList.add("show");

        clearTimeout(this.extraInfoStatusTimer);
        this.extraInfoStatusTimer = setTimeout(() => {
          statusBox.classList.remove("show");
        }, 1400);
      }
    };

    poInput?.addEventListener("input", saveExtraInfo);
    noteInput?.addEventListener("input", saveExtraInfo);
  },

  renderSummaryExtraInfo() {
    const summaries = document.querySelectorAll(".fp-order-summary");
    if (!summaries.length) return;

    const checkoutData = this.getCheckoutData();
    const poNumber = checkoutData.purchaseOrderNumber || "";
    const note = checkoutData.customerServiceNote || "";

    summaries.forEach((summary) => {
      summary.querySelector(".fp-summary-extra-info")?.remove();

      if (!poNumber && !note) return;

      const extraInfoHTML = `
        <div class="fp-summary-extra-info">
          <div class="fp-summary-extra-head">
            Extra Info
          </div>

          ${
            poNumber
              ? `
                <div class="fp-summary-extra-row">
                  <span>Purchase Order Number</span>
                  <strong>${this.escapeHTML(poNumber)}</strong>
                </div>
              `
              : ""
          }

          ${
            note
              ? `
                <div class="fp-summary-extra-row">
                  <span>Notes for Forge Customer Service</span>
                  <p>${this.escapeHTML(note)}</p>
                </div>
              `
              : ""
          }
        </div>
      `;

      const promoButton = summary.querySelector(".fp-promo-link");
      const primaryButton = summary.querySelector(
        ".fp-confirm-btn, .fp-pay-now-btn, .fp-summary-primary-auto"
      );
      const loyaltyBox = summary.querySelector(".fp-loyalty-box");

      if (promoButton) {
        promoButton.insertAdjacentHTML("beforebegin", extraInfoHTML);
      } else if (loyaltyBox) {
        loyaltyBox.insertAdjacentHTML("beforebegin", extraInfoHTML);
      } else if (primaryButton) {
        primaryButton.insertAdjacentHTML("beforebegin", extraInfoHTML);
      } else {
        summary.insertAdjacentHTML("beforeend", extraInfoHTML);
      }
    });
  },

  getMaxRedeemablePoints(orderTotal, availablePoints) {
    const total = Math.max(0, Number(orderTotal) || 0);
    const balance = Math.max(0, Math.floor(Number(availablePoints) || 0));

    return Math.min(balance, Math.floor(total * 100));
  },

  clampRedeemPoints(requestedPoints, orderTotal, availablePoints) {
    const cleaned = Math.max(0, Math.floor(Number(requestedPoints) || 0));
    const maxRedeemable = this.getMaxRedeemablePoints(
      orderTotal,
      availablePoints
    );

    return Math.min(cleaned, maxRedeemable);
  },

  getPaymentPointsState() {
    const user = ForgeAuth.getCurrentUser();
    const checkoutData = this.getCheckoutData();
    const totals = ForgeCart.getTotals();

    const loyalty = user?.loyalty || {
      joined: false,
      yearlySpend: 0,
      availablePoints: 0,
      lifetimePoints: 0,
    };

    const yearlySpend = Number(loyalty.yearlySpend || 0);
    const availablePoints = Number(loyalty.availablePoints || 0);
    const currentTier = ForgeLoyalty.getTier(yearlySpend);
    const requestedPoints = Number(checkoutData.redeemPoints || 0);
    const orderTotalBeforePoints = Number(totals.total || 0);

    const canRedeem =
      Boolean(loyalty.joined) &&
      currentTier.name !== "None" &&
      availablePoints >= 100;

    const maxRedeemablePoints = canRedeem
      ? this.getMaxRedeemablePoints(orderTotalBeforePoints, availablePoints)
      : 0;

    const redeemedPoints = canRedeem
      ? this.clampRedeemPoints(
          requestedPoints,
          orderTotalBeforePoints,
          availablePoints
        )
      : 0;

    const pointsDiscount = redeemedPoints / 100;
    const finalTotal = Math.max(orderTotalBeforePoints - pointsDiscount, 0);
    const orderPoints = ForgeLoyalty.calculateEarnedPoints(totals.total);

    return {
      loyalty,
      currentTier,
      totals,
      availablePoints,
      requestedPoints,
      canRedeem,
      maxRedeemablePoints,
      redeemedPoints,
      pointsDiscount,
      finalTotal,
      orderPoints,
    };
  },

  renderInteractivePointsPanel() {
    if (window.location.pathname !== "/payment") return;

    const paymentMain = document.querySelector(
      "#checkoutStepPayment .fp-checkout-main"
    );

    if (!paymentMain) return;

    paymentMain.querySelector(".fp-use-points-panel")?.remove();

    const state = this.getPaymentPointsState();

    if (!state.loyalty.joined || state.currentTier.name === "None") {
      this.updatePaymentSummaryForPoints();
      return;
    }

    const panelHTML = `
      <section class="fp-use-points-panel">
        <div class="fp-use-points-card">
          <h3>💰 Use Your Points</h3>

          <div class="fp-use-points-balance">
            <span>Available Balance:</span>
            <strong>${state.availablePoints.toLocaleString()} pts = ${this.formatMoney(
      state.availablePoints / 100
    )}</strong>
          </div>

          <div class="fp-use-points-apply">
            <h4>Apply points to this order</h4>
            <p>
              Enter points to redeem. 100 pts = $1 discount.
              ${
                state.maxRedeemablePoints > 0
                  ? `Max for this order: ${state.maxRedeemablePoints.toLocaleString()} pts.`
                  : ""
              }
            </p>

            <div class="fp-use-points-inline">
              <input
                type="number"
                min="0"
                step="100"
                max="${state.maxRedeemablePoints}"
                id="redeemPointsInput"
                value="${Number(state.redeemedPoints || 0)}"
                class="fp-use-points-real-input"
              />

              <div class="fp-use-points-result" id="redeemPointsValue">
                = ${this.formatMoney(state.pointsDiscount)} off
              </div>

              <button type="button" id="applyRedeemPointsButton">Apply</button>
            </div>

            <div class="fp-use-points-shortcuts">
              <button type="button" data-redeem-points="500">Use 500 pts</button>
              <button type="button" data-redeem-points="1000">Use 1,000 pts</button>
              <button type="button" data-redeem-points="${
                state.maxRedeemablePoints
              }">
                Use max
              </button>
              <button type="button" id="clearRedeemPointsButton">Clear</button>
            </div>

            <div class="fp-use-points-note" id="redeemPointsNote">
              ${
                state.redeemedPoints > 0
                  ? `✓ ${state.redeemedPoints.toLocaleString()} pts applied — ${this.formatMoney(
                      state.pointsDiscount
                    )} discount added`
                  : `No points applied yet.`
              }
            </div>
          </div>

          <div class="fp-use-points-summary">
            <div class="fp-use-points-summary-row discount">
              <span>🏷 Plumber Points Discount</span>
              <strong id="redeemPointsDiscountText">−${this.formatMoney(
                state.pointsDiscount
              )}</strong>
            </div>

            <div class="fp-use-points-summary-row">
              <span>GST (10%)</span>
              <strong>${this.formatMoney(state.totals.taxes)}</strong>
            </div>

            <div class="fp-use-points-summary-total">
              <span>Total after points</span>
              <strong id="redeemFinalTotalText">${this.formatMoney(
                state.finalTotal
              )}</strong>
            </div>
          </div>

          <div class="fp-use-points-earned" id="redeemPointsEarnedText">
            <strong>After payment you'll earn:</strong>
            +${state.orderPoints.toLocaleString()} pts on ${this.formatMoney(
      state.totals.total
    )} gross<br />
            <strong>Points redeemed:</strong> -${state.redeemedPoints.toLocaleString()} pts
            &nbsp; | &nbsp;
            <strong>Estimated new balance:</strong>
            ${(
              state.availablePoints -
              state.redeemedPoints +
              state.orderPoints
            ).toLocaleString()} pts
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

    this.bindPointsRedemptionControls();
    this.updatePaymentSummaryForPoints();
  },

  bindPointsRedemptionControls() {
    const input = document.querySelector("#redeemPointsInput");
    const applyButton = document.querySelector("#applyRedeemPointsButton");
    const clearButton = document.querySelector("#clearRedeemPointsButton");

    if (!input || input.dataset.bound === "true") return;

    input.dataset.bound = "true";

    const applyInputValue = () => {
      const rawValue = Math.max(Number(input.value || 0), 0);
      this.applyRedeemPoints(rawValue);
    };

    applyButton?.addEventListener("click", applyInputValue);
    input.addEventListener("change", applyInputValue);

    document.querySelectorAll("[data-redeem-points]").forEach((button) => {
      button.addEventListener("click", () => {
        const value = Number(button.dataset.redeemPoints || 0);
        input.value = value;
        this.applyRedeemPoints(value);
      });
    });

    clearButton?.addEventListener("click", () => {
      input.value = 0;
      this.applyRedeemPoints(0);
    });
  },

  applyRedeemPoints(points) {
    const state = this.getPaymentPointsState();
    const input = document.querySelector("#redeemPointsInput");
    const note = document.querySelector("#redeemPointsNote");

    if (!state.canRedeem) {
      this.saveCheckoutData({ redeemPoints: 0 });

      if (input) input.value = 0;
      if (note) {
        note.textContent =
          "You need at least 100 pts and an active tier to redeem points.";
      }

      this.renderInteractivePointsPanel();
      return;
    }

    const cappedPoints = this.clampRedeemPoints(
      points,
      state.totals.total,
      state.availablePoints
    );

    this.saveCheckoutData({
      redeemPoints: cappedPoints,
    });

    this.renderInteractivePointsPanel();
  },

  updatePaymentSummaryForPoints() {
    if (window.location.pathname !== "/payment") return;

    const summary = document.querySelector(
      "#checkoutStepPayment .fp-order-summary"
    );

    if (!summary) return;

    const state = this.getPaymentPointsState();

    summary.querySelector(".fp-summary-points-discount")?.remove();

    const totalRow = summary.querySelector(".fp-summary-total-row");
    const totalStrong = totalRow?.querySelector("strong");

    if (totalStrong) {
      totalStrong.textContent = this.formatMoney(state.totals.total);
    }

    if (state.pointsDiscount > 0 && totalRow) {
      totalRow.insertAdjacentHTML(
        "beforebegin",
        `
          <div class="fp-summary-row fp-summary-points-discount">
            <span>Points Discount</span>
            <strong>−${this.formatMoney(state.pointsDiscount)}</strong>
          </div>
        `
      );

      if (totalStrong) {
        totalStrong.textContent = this.formatMoney(state.finalTotal);
      }
    }
  },

  bindPaymentButton() {
    const payButton = document.querySelector(".fp-pay-now-btn");
    if (!payButton || payButton.dataset.bound === "true") return;

    payButton.dataset.bound = "true";

    payButton.addEventListener("click", () => {
      this.handlePayNow();
    });
  },

  handlePayNow() {
    const items = ForgeCart.getItems();
    const address = this.getCurrentAddress();

    if (!items.length) {
      this.showPaymentError(
        "Your cart is empty. Please add products before placing an order."
      );
      return;
    }

    if (!address || !address.street) {
      this.showPaymentError(
        "Please add a delivery address before placing your order."
      );
      return;
    }

    const result = this.createMockOrder();

    if (!result.success) {
      this.showPaymentError(result.message || "Order could not be created.");
      return;
    }

    ForgeCart.updateCartCount();
    this.renderOrderConfirmation(result.order);
  },

  getLoyaltyTransaction(totals) {
    const user = ForgeAuth.getCurrentUser();
    const checkoutData = this.getCheckoutData();
    const loyalty = user?.loyalty || {
      joined: false,
      yearlySpend: 0,
      availablePoints: 0,
      lifetimePoints: 0,
    };

    const yearlySpend = Number(loyalty.yearlySpend || 0);
    const availablePoints = Number(loyalty.availablePoints || 0);
    const currentTier = ForgeLoyalty.getTier(yearlySpend);
    const requestedRedeemPoints = Number(checkoutData.redeemPoints || 0);

    const canRedeem =
      loyalty.joined &&
      currentTier.name !== "None" &&
      availablePoints >= 100 &&
      requestedRedeemPoints > 0;

    const redeemedPoints = canRedeem
      ? this.clampRedeemPoints(
          requestedRedeemPoints,
          totals.total,
          availablePoints
        )
      : 0;

    const pointsDiscount = redeemedPoints / 100;
    const finalTotal = Math.max(Number(totals.total || 0) - pointsDiscount, 0);
    const earnedPoints = ForgeLoyalty.calculateEarnedPoints(totals.total);

    return {
      joined: Boolean(loyalty.joined),
      tierBeforeOrder: currentTier.name,
      yearlySpendBeforeOrder: yearlySpend,
      availablePointsBeforeOrder: availablePoints,
      redeemedPoints,
      pointsDiscount,
      earnedPoints,
      finalTotal,
    };
  },

  applyLoyaltyTransaction(loyaltyTransaction) {
    const user = ForgeAuth.getCurrentUser();
    if (!user || !loyaltyTransaction) return;

    const users = ForgeAuth.getUsers();
    const index = users.findIndex((item) => item.id === user.id);

    if (index < 0) return;

    const existingLoyalty = users[index].loyalty || {
      joined: true,
      yearlySpend: 0,
      availablePoints: 0,
      lifetimePoints: 0,
    };

    const nextYearlySpend =
      Number(existingLoyalty.yearlySpend || 0) +
      Number(loyaltyTransaction.finalTotal || 0);

    const nextAvailablePoints =
      Number(existingLoyalty.availablePoints || 0) -
      Number(loyaltyTransaction.redeemedPoints || 0) +
      Number(loyaltyTransaction.earnedPoints || 0);

    const nextLifetimePoints =
      Number(existingLoyalty.lifetimePoints || 0) +
      Number(loyaltyTransaction.earnedPoints || 0);

    users[index].loyalty = {
      ...existingLoyalty,
      joined: true,
      yearlySpend: Math.max(nextYearlySpend, 0),
      availablePoints: Math.max(nextAvailablePoints, 0),
      lifetimePoints: Math.max(nextLifetimePoints, 0),
    };

    ForgeAuth.saveUsers(users);
  },

  showPaymentError(message) {
    const paymentMain = document.querySelector(
      "#checkoutStepPayment .fp-checkout-main"
    );

    if (!paymentMain) return;

    let errorBox = paymentMain.querySelector(".fp-payment-error");

    if (!errorBox) {
      errorBox = document.createElement("div");
      errorBox.className = "fp-payment-error";
      paymentMain.prepend(errorBox);
    }

    errorBox.textContent = message;
    errorBox.classList.add("show");
  },

  renderOrderConfirmation(order) {
    const paymentPanel = document.querySelector("#checkoutStepPayment");
    if (!paymentPanel) return;

    const totals = order.totals;
    const checkout = order.checkout;
    const address = checkout.address || this.getCurrentAddress();
    const loyalty = order.loyalty || null;

    paymentPanel.innerHTML = `
      <div class="fp-order-confirmation">
        <div class="fp-order-confirmation-card">
          <div class="fp-order-success-icon">✓</div>

          <p class="fp-order-kicker">Order placed</p>
          <h1>Thanks — your Forge order has been received.</h1>

          <p>
            Your mock order has been saved to this browser’s localStorage for testing.
            In the real Forge site, this would create an order in Odoo/Vodoo and trigger the customer confirmation workflow.
          </p>

          <div class="fp-order-confirmation-grid">
            <div>
              <span>Order Number</span>
              <strong>${this.escapeHTML(order.id)}</strong>
            </div>

            <div>
              <span>Order Total</span>
              <strong>${this.formatMoney(
                loyalty?.finalTotal ?? totals.total
              )}</strong>
            </div>

            <div>
              <span>Delivery Method</span>
              <strong>${this.escapeHTML(
                checkout.deliveryMethod || "Shipping"
              )}</strong>
            </div>

            <div>
              <span>Status</span>
              <strong>${this.escapeHTML(order.status)}</strong>
            </div>
          </div>

          ${
            loyalty
              ? `
                <div class="fp-order-confirmation-notes">
                  <p><strong>Points earned:</strong> +${Number(
                    loyalty.earnedPoints || 0
                  ).toLocaleString()} pts</p>
                  ${
                    loyalty.redeemedPoints > 0
                      ? `<p><strong>Points redeemed:</strong> -${Number(
                          loyalty.redeemedPoints
                        ).toLocaleString()} pts (${this.formatMoney(
                          loyalty.pointsDiscount
                        )} off)</p>`
                      : ""
                  }
                </div>
              `
              : ""
          }

          <div class="fp-order-confirmation-address">
            <strong>Delivery address</strong>
            <p>
              ${this.escapeHTML(address?.street || "")}<br />
              ${this.escapeHTML(address?.suburb || "")} ${this.escapeHTML(
      address?.state || ""
    )} ${this.escapeHTML(address?.postcode || "")}<br />
              ${this.escapeHTML(address?.country || "Australia")}
            </p>
          </div>

          ${
            checkout.purchaseOrderNumber || checkout.customerServiceNote
              ? `
                <div class="fp-order-confirmation-notes">
                  ${
                    checkout.purchaseOrderNumber
                      ? `<p><strong>PO Number:</strong> ${this.escapeHTML(
                          checkout.purchaseOrderNumber
                        )}</p>`
                      : ""
                  }

                  ${
                    checkout.customerServiceNote
                      ? `<p><strong>Customer Service Notes:</strong> ${this.escapeHTML(
                          checkout.customerServiceNote
                        )}</p>`
                      : ""
                  }
                </div>
              `
              : ""
          }

          <div class="fp-order-confirmation-actions">
            <a href="/account" data-link class="fp-blue-btn">View My Account</a>
            <a href="/products" data-link class="fp-dark-btn">Continue Shopping</a>
          </div>
        </div>
      </div>
    `;
  },

  renderStateOptions(selectedState) {
    const states = [
      "South Australia",
      "Victoria",
      "New South Wales",
      "Queensland",
      "Western Australia",
      "Tasmania",
      "Australian Capital Territory",
      "Northern Territory",
    ];

    return `
      <option value="">Select state / territory</option>
      ${states
        .map(
          (state) => `
            <option value="${this.escapeHTML(state)}" ${
            state === selectedState ? "selected" : ""
          }>
              ${this.escapeHTML(state)}
            </option>
          `
        )
        .join("")}
    `;
  },

  createMockOrder() {
    const user = ForgeAuth.getCurrentUser();
    const items = ForgeCart.getItems();
    const totals = ForgeCart.getTotals();

    if (!user || items.length === 0) {
      return {
        success: false,
        message: "No user or cart items found.",
      };
    }

    const loyaltyTransaction = this.getLoyaltyTransaction(totals);

    const order = {
      id: `FP-${Date.now().toString().slice(-5)}`,
      userId: user.id,
      createdAt: new Date().toISOString(),
      items,
      totals: {
        ...totals,
        finalTotal: loyaltyTransaction.finalTotal,
      },
      checkout: this.getCheckoutData(),
      loyalty: loyaltyTransaction,
      status: "Placed",
    };

    const orders = ForgeStore.get(ForgeStore.keys.orders, []);
    orders.unshift(order);
    ForgeStore.set(ForgeStore.keys.orders, orders);

    this.applyLoyaltyTransaction(loyaltyTransaction);

    ForgeCart.clearCart();

    return {
      success: true,
      order,
    };
  },

  formatMoney(value) {
    return `$${Number(value || 0).toFixed(2)}`;
  },

  escapeHTML(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  },
};
