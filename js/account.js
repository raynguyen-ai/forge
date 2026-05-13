/* =====================================================
  FORGE ACCOUNT
  Dynamic account dashboard + order detail + account details
===================================================== */

window.ForgeAccount = {
  initAccountPage() {
    const page = document.querySelector(".acct-page");
    if (!page) return;

    const user = ForgeAuth.getCurrentUser();

    if (!user) {
      window.history.replaceState({}, "", "/login?redirect=/account");
      return;
    }

    this.renderUser(user);
    this.renderLoyalty(user);
    this.renderOrders(user);
    this.renderSavedListsTile();
    this.renderActivity(user);
    this.bindLogout();
    this.bindAccountScrollLinks();
    this.bindJoinLoyaltyFromAccount();
  },

  initAccountDetailsPage() {
    const page = document.querySelector(".account-details-page");
    if (!page) return;

    const user = ForgeAuth.getCurrentUser();

    if (!user) {
      window.history.replaceState({}, "", "/login?redirect=/account-details");
      return;
    }

    this.populateAccountDetailsForm(user);
    this.renderAccountDetailsPreviewFromForm();
    this.bindAccountDetailsForm();
    this.bindAccountDetailsLivePreview();
  },

  initOrderDetailPage() {
    const page = document.querySelector(".order-detail-page");
    if (!page) return;

    const user = ForgeAuth.getCurrentUser();

    if (!user) {
      window.history.replaceState({}, "", "/login?redirect=/order-detail");
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const orderId = params.get("id");

    const orders = this.getUserOrders(user);
    const order = orders.find((item) => String(item.id) === String(orderId));

    if (!order) {
      this.renderOrderNotFound();
      return;
    }

    this.renderOrderDetail(order);
    this.bindOrderAgain(order);
  },

  renderUser(user) {
    const firstName = user.firstName || "Customer";
    const lastName = user.lastName || "";
    const fullName = `${firstName} ${lastName}`.trim();
    const businessName = user.businessName || "Business account";
    const initials =
      `${firstName[0] || ""}${lastName[0] || ""}`.toUpperCase() || "U";

    const address = user.address || {};

    this.setText("#accountHeroTitle", `Welcome back, ${firstName}.`);
    this.setText("#accountAvatar", initials);
    this.setText("#accountContactName", fullName);
    this.setText("#accountBusinessName", businessName);
    this.setText("#accountPhone", `📞 ${user.phone || "—"}`);
    this.setText("#accountEmail", `✉️ ${user.email || "—"}`);

    const hasAddress =
      address.street || address.suburb || address.state || address.postcode;

    const addressHTML = hasAddress
      ? `📍 ${this.escapeHTML(address.street || "")}<br />
         ${this.escapeHTML(address.suburb || "")} ${this.escapeHTML(
          address.state || ""
        )} ${this.escapeHTML(address.postcode || "")}<br />
         ${this.escapeHTML(address.country || "Australia")}`
      : "📍 No address saved";

    const addressBlock = document.querySelector("#accountAddressBlock");
    if (addressBlock) addressBlock.innerHTML = addressHTML;
  },

  renderLoyalty(user) {
    const loyalty = ForgeLoyalty.getCurrentUserLoyalty();

    if (!loyalty.joined) {
      this.renderLoyaltyJoinCTA();
      return;
    }

    const yearlySpend = Number(loyalty.yearlySpend || 0);
    const availablePoints = Number(loyalty.availablePoints || 0);
    const currentTier = ForgeLoyalty.getTier(yearlySpend);
    const nextTier = ForgeLoyalty.getNextTier(yearlySpend);

    const pointsValue = ForgeLoyalty.calculatePointsValue(availablePoints);
    const spendMore = nextTier
      ? Math.max(nextTier.threshold - yearlySpend, 0)
      : 0;

    const progressPercent = nextTier
      ? Math.min((yearlySpend / nextTier.threshold) * 100, 100)
      : 100;

    this.setText("#accountTierName", `${currentTier.icon} ${currentTier.name}`);
    this.setText("#accountTierNote", "Valid until 15 Jan 2027");

    this.setText(
      "#accountAvailablePoints",
      `${availablePoints.toLocaleString()} pts`
    );

    this.setText(
      "#accountPointsValue",
      `${this.formatMoney(pointsValue)} checkout value`
    );

    this.setText(
      "#accountNextTierLabel",
      nextTier ? `Spend to reach ${nextTier.name}` : "Highest tier reached"
    );

    this.setText(
      "#accountSpendToNext",
      nextTier ? this.formatMoney(spendMore) : "Legend"
    );

    this.setText(
      "#accountYearlySpend",
      `Current yearly spend: ${this.formatMoney(yearlySpend)}`
    );

    this.setText(
      "#accountProgressTitle",
      nextTier ? `Progress to ${nextTier.name}` : "Legend status reached"
    );

    this.setText("#accountProgressPercent", `${Math.round(progressPercent)}%`);

    this.setText(
      "#accountProgressStart",
      `${currentTier.name} ${this.formatMoney(currentTier.threshold)}`
    );

    this.setText(
      "#accountProgressEnd",
      nextTier
        ? `${nextTier.name} ${this.formatMoney(nextTier.threshold)}`
        : "Top tier"
    );

    const progressBar = document.querySelector("#accountProgressBar");
    if (progressBar) progressBar.style.width = `${progressPercent}%`;

    this.setText(
      "#accountProgressAlert",
      nextTier
        ? `Spend ${this.formatMoney(
            spendMore
          )} more before 15 Jan 2027 to reach ${nextTier.name} status.`
        : "You’ve reached the highest Forge Plumbers Points status."
    );

    this.setText(
      "#accountMiniPoints",
      `${availablePoints.toLocaleString()} pts`
    );
    this.setText("#accountMiniTier", currentTier.name);
    this.setText("#accountMiniValue", this.formatMoney(pointsValue));
  },

  renderLoyaltyJoinCTA() {
    this.setText("#accountTierName", "Not joined");
    this.setText("#accountTierNote", "Join free to start earning points");

    this.setText("#accountAvailablePoints", "—");
    this.setText("#accountPointsValue", "Join to unlock checkout value");

    this.setText("#accountNextTierLabel", "Forge Plumbers Points");
    this.setText("#accountSpendToNext", "Not joined");
    this.setText("#accountYearlySpend", "Earn 1 point per $1 ex GST spent");

    this.setText("#accountProgressTitle", "Join Forge Plumbers Points");
    this.setText("#accountProgressPercent", "0%");
    this.setText("#accountProgressStart", "Not joined");
    this.setText("#accountProgressEnd", "Start earning");

    const progressBar = document.querySelector("#accountProgressBar");
    if (progressBar) progressBar.style.width = "0%";

    const alert = document.querySelector("#accountProgressAlert");
    if (alert) {
      alert.innerHTML = `
        <div class="acct-join-points-card">
          <div>
            <strong>Start earning Forge Plumbers Points</strong>
            <span>
              Join free and earn 1 point for every $1 ex GST spent. Redeem
              points at checkout or in the Points Store.
            </span>
          </div>

          <button type="button" id="accountJoinPointsButton">
            Join Plumbers Points
          </button>
        </div>
      `;
    }

    this.setText("#accountMiniPoints", "—");
    this.setText("#accountMiniTier", "Not joined");
    this.setText("#accountMiniValue", "$0.00");
  },

  renderOrders(user) {
    const orders = this.getUserOrders(user);
    const ordersList = document.querySelector("#accountOrdersList");

    this.setText(
      "#accountOrdersTileText",
      orders.length
        ? `${orders.length} saved mock order${
            orders.length === 1 ? "" : "s"
          } in this browser.`
        : "No mock orders yet."
    );

    if (!ordersList) return;

    if (!orders.length) {
      ordersList.innerHTML = `
        <div class="acct-activity-row">
          <div>
            <strong>No orders yet</strong>
            <span>Orders placed through this prototype will appear here.</span>
          </div>
          <em>$0.00</em>
        </div>
      `;
      return;
    }

    ordersList.innerHTML = orders
      .map((order) => {
        const total = order.totals?.total || 0;
        const date = this.formatDate(order.createdAt);

        const itemCount = Array.isArray(order.items)
          ? order.items.reduce((sum, item) => sum + Number(item.qty || 0), 0)
          : 0;

        return `
          <a href="/order-detail?id=${encodeURIComponent(
            order.id
          )}" data-link class="acct-activity-row acct-order-link">
            <div>
              <strong>Order #${this.escapeHTML(order.id)}</strong>
              <span>${date} · ${itemCount} item(s) · ${this.escapeHTML(
          order.status || "Placed"
        )}</span>
            </div>
            <em>${this.formatMoney(total)}</em>
          </a>
        `;
      })
      .join("");
  },

  renderSavedListsTile() {
    const savedItems = window.ForgeSavedLists?.getItems?.() || [];

    const count = savedItems.length;

    this.setText(
      "#accountSavedListsTileText",
      count
        ? `${count} saved product${count === 1 ? "" : "s"} ready to reorder.`
        : "No saved products yet."
    );
  },

  renderActivity(user) {
    const activityList = document.querySelector("#accountActivityList");
    if (!activityList) return;

    const loyalty = ForgeLoyalty.getCurrentUserLoyalty();

    if (!loyalty.joined) {
      activityList.innerHTML = `
        <div class="acct-activity-row">
          <div>
            <strong>Join Plumbers Points to start earning</strong>
            <span>Once joined, points from eligible Forge orders will appear here.</span>
          </div>
          <em>—</em>
        </div>
      `;
      return;
    }

    const orders = this.getUserOrders(user);

    if (!orders.length) {
      activityList.innerHTML = `
        <div class="acct-activity-row">
          <div>
            <strong>No points activity yet</strong>
            <span>Place an order to start earning Forge Plumbers Points.</span>
          </div>
          <em class="positive">+0 pts</em>
        </div>
      `;
      return;
    }

    const rows = orders.slice(0, 5).map((order) => {
      const orderTotal = Number(order.totals?.total || 0);
      const earnedPoints = ForgeLoyalty.calculateEarnedPoints(orderTotal);
      const date = this.formatDate(order.createdAt);

      return `
        <div class="acct-activity-row">
          <div>
            <strong>Order #${this.escapeHTML(order.id)}</strong>
            <span>Earned from completed order · ${date}</span>
          </div>
          <em class="positive">+${earnedPoints.toLocaleString()} pts</em>
        </div>
      `;
    });

    activityList.innerHTML = rows.join("");
  },

  populateAccountDetailsForm(user) {
    const address = user.address || {};

    this.setValue("#accountFirstName", user.firstName || "");
    this.setValue("#accountLastName", user.lastName || "");
    this.setValue("#accountBusinessNameInput", user.businessName || "");
    this.setValue("#accountLicenceNumber", user.licenceNumber || "");
    this.setValue("#accountEmailInput", user.email || "");
    this.setValue("#accountPhoneInput", user.phone || "");

    this.setValue("#accountStreet", address.street || "");
    this.setValue("#accountSuburb", address.suburb || "");
    this.setValue("#accountState", address.state || "");
    this.setValue("#accountPostcode", address.postcode || "");
    this.setValue("#accountCountry", address.country || "Australia");
  },

  bindAccountDetailsLivePreview() {
    const form = document.querySelector("#accountDetailsForm");
    if (!form || form.dataset.previewBound === "true") return;

    form.dataset.previewBound = "true";

    form.querySelectorAll("input, select").forEach((field) => {
      field.addEventListener("input", () =>
        this.renderAccountDetailsPreviewFromForm()
      );
      field.addEventListener("change", () =>
        this.renderAccountDetailsPreviewFromForm()
      );
    });
  },

  renderAccountDetailsPreviewFromForm() {
    const firstName = this.getValue("#accountFirstName") || "Customer";
    const lastName = this.getValue("#accountLastName") || "";
    const fullName = `${firstName} ${lastName}`.trim();
    const businessName =
      this.getValue("#accountBusinessNameInput") || "Business account";
    const email = this.getValue("#accountEmailInput") || "—";
    const phone = this.getValue("#accountPhoneInput") || "—";

    const initials =
      `${firstName[0] || ""}${lastName[0] || ""}`.toUpperCase() || "U";

    this.setText("#accountDetailsAvatar", initials);
    this.setText("#accountDetailsPreviewName", fullName);
    this.setText("#accountDetailsPreviewBusiness", businessName);
    this.setText("#accountDetailsPreviewEmail", `✉️ ${email}`);
    this.setText("#accountDetailsPreviewPhone", `📞 ${phone}`);

    const street = this.getValue("#accountStreet");
    const suburb = this.getValue("#accountSuburb");
    const state = this.getValue("#accountState");
    const postcode = this.getValue("#accountPostcode");
    const country = this.getValue("#accountCountry") || "Australia";

    const hasAddress = street || suburb || state || postcode;

    const addressHTML = hasAddress
      ? `📍 ${this.escapeHTML(street)}<br />
         ${this.escapeHTML(suburb)} ${this.escapeHTML(state)} ${this.escapeHTML(
          postcode
        )}<br />
         ${this.escapeHTML(country)}`
      : "📍 No address saved";

    const addressPreview = document.querySelector(
      "#accountDetailsPreviewAddress"
    );
    if (addressPreview) addressPreview.innerHTML = addressHTML;
  },

  bindAccountDetailsForm() {
    const form = document.querySelector("#accountDetailsForm");
    if (!form || form.dataset.bound === "true") return;

    form.dataset.bound = "true";

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      this.saveAccountDetailsForm();
    });
  },

  saveAccountDetailsForm() {
    const user = ForgeAuth.getCurrentUser();
    if (!user) return;

    const firstName = this.getValue("#accountFirstName").trim();
    const lastName = this.getValue("#accountLastName").trim();
    const businessName = this.getValue("#accountBusinessNameInput").trim();
    const licenceNumber = this.getValue("#accountLicenceNumber").trim();
    const email = this.getValue("#accountEmailInput").trim();
    const phone = this.getValue("#accountPhoneInput").trim();

    const street = this.getValue("#accountStreet").trim();
    const suburb = this.getValue("#accountSuburb").trim();
    const state = this.getValue("#accountState").trim();
    const postcode = this.getValue("#accountPostcode").trim();
    const country = this.getValue("#accountCountry").trim() || "Australia";

    if (!firstName || !lastName || !businessName || !email || !phone) {
      this.showAccountDetailsStatus(
        "Please complete first name, last name, business name, email and phone.",
        "error"
      );
      return;
    }

    const hasAnyAddress = street || suburb || state || postcode;
    const hasCompleteAddress = street && suburb && state && postcode;

    if (hasAnyAddress && !hasCompleteAddress) {
      this.showAccountDetailsStatus(
        "Please complete street, suburb, state and postcode for the delivery address.",
        "error"
      );
      return;
    }

    const nextAddress = hasCompleteAddress
      ? {
          street,
          suburb,
          state,
          postcode,
          country,
        }
      : null;

    const users = ForgeAuth.getUsers();
    const index = users.findIndex((item) => item.id === user.id);

    if (index < 0) {
      this.showAccountDetailsStatus(
        "User account could not be found.",
        "error"
      );
      return;
    }

    users[index] = {
      ...users[index],
      firstName,
      lastName,
      businessName,
      licenceNumber,
      email,
      phone,
      address: nextAddress,
    };

    ForgeAuth.saveUsers(users);

    if (nextAddress) {
      const checkoutData = ForgeStore.get(ForgeStore.keys.checkout, {});
      ForgeStore.set(ForgeStore.keys.checkout, {
        ...checkoutData,
        address: nextAddress,
      });
    }

    this.renderAccountDetailsPreviewFromForm();

    this.showAccountDetailsStatus(
      "Account details saved. Your dashboard and checkout address will now use these details.",
      "success"
    );
  },

  showAccountDetailsStatus(message, type = "success") {
    const status = document.querySelector("#accountDetailsStatus");
    if (!status) return;

    status.textContent = message;
    status.classList.remove("success", "error", "show");
    status.classList.add(type, "show");

    clearTimeout(status._timer);
    status._timer = setTimeout(() => {
      status.classList.remove("show");
    }, 2600);
  },

  renderOrderNotFound() {
    this.setText("#orderDetailTitle", "Order not found");
    this.setText(
      "#orderDetailSubtitle",
      "This order does not exist in the current browser storage."
    );

    const itemsArea = document.querySelector("#orderDetailItems");
    if (itemsArea) {
      itemsArea.innerHTML = `
        <div class="acct-activity-row">
          <div>
            <strong>No order found</strong>
            <span>Go back to your account dashboard and select a saved order.</span>
          </div>
        </div>
      `;
    }

    const summaryArea = document.querySelector("#orderDetailSummary");
    if (summaryArea) {
      summaryArea.innerHTML = `<p>No order summary available.</p>`;
    }

    const statusArea = document.querySelector("#orderDetailStatus");
    if (statusArea) {
      statusArea.innerHTML = `
        <div class="order-detail-status-pill">Not found</div>
        <p>No matching mock order was found in localStorage.</p>
      `;
    }
  },

  renderOrderDetail(order) {
    const itemCount = Array.isArray(order.items)
      ? order.items.reduce((sum, item) => sum + Number(item.qty || 0), 0)
      : 0;

    this.setText("#orderDetailTitle", `Order #${order.id}`);
    this.setText(
      "#orderDetailSubtitle",
      `${this.formatDate(order.createdAt)} · ${itemCount} item(s) · ${
        order.status || "Placed"
      }`
    );

    this.renderOrderDetailItems(order);
    this.renderOrderDetailCheckoutInfo(order);
    this.renderOrderDetailSummary(order);
    this.renderOrderDetailStatus(order);
  },

  renderOrderDetailItems(order) {
    const area = document.querySelector("#orderDetailItems");
    if (!area) return;

    if (!Array.isArray(order.items) || !order.items.length) {
      area.innerHTML = `
        <div class="acct-activity-row">
          <div>
            <strong>No items found</strong>
            <span>This mock order has no saved item lines.</span>
          </div>
        </div>
      `;
      return;
    }

    area.innerHTML = order.items
      .map((item) => {
        const qty = Number(item.qty || 0);
        const price = Number(item.price || 0);
        const lineTotal = qty * price;

        return `
          <div class="order-detail-item">
            <div class="order-detail-thumb ${this.escapeHTML(
              item.imageType || ""
            )}">
              <span>${this.getProductIcon(item.imageType)}</span>
            </div>

            <div class="order-detail-item-main">
              <strong>${this.escapeHTML(item.name)}</strong>
              <span>SKU: ${this.escapeHTML(item.sku || "—")}</span>
            </div>

            <div class="order-detail-item-meta">
              <span>${qty} × ${this.formatMoney(price)}</span>
              <strong>${this.formatMoney(lineTotal)}</strong>
            </div>
          </div>
        `;
      })
      .join("");
  },

  renderOrderDetailCheckoutInfo(order) {
    const area = document.querySelector("#orderDetailCheckoutInfo");
    if (!area) return;

    const checkout = order.checkout || {};
    const address = checkout.address || {};

    area.innerHTML = `
      <div>
        <span>Delivery Method</span>
        <strong>${this.escapeHTML(
          checkout.deliveryMethod || "Shipping"
        )}</strong>
      </div>

      <div>
        <span>Delivery Address</span>
        <strong>
          ${this.escapeHTML(address.street || "No address saved")}<br />
          ${this.escapeHTML(address.suburb || "")} ${this.escapeHTML(
      address.state || ""
    )} ${this.escapeHTML(address.postcode || "")}<br />
          ${this.escapeHTML(address.country || "Australia")}
        </strong>
      </div>

      <div>
        <span>Purchase Order Number</span>
        <strong>${this.escapeHTML(checkout.purchaseOrderNumber || "—")}</strong>
      </div>

      <div>
        <span>Notes for Forge Customer Service</span>
        <strong>${this.escapeHTML(checkout.customerServiceNote || "—")}</strong>
      </div>
    `;
  },

  renderOrderDetailSummary(order) {
    const area = document.querySelector("#orderDetailSummary");
    if (!area) return;

    const totals = order.totals || {};

    area.innerHTML = `
      <div class="order-detail-summary-row">
        <span>Subtotal</span>
        <strong>${this.formatMoney(totals.subtotal)}</strong>
      </div>

      <div class="order-detail-summary-row">
        <span>Delivery</span>
        <strong>${this.formatMoney(totals.delivery)}</strong>
      </div>

      <div class="order-detail-summary-row">
        <span>Taxes</span>
        <strong>${this.formatMoney(totals.taxes)}</strong>
      </div>

      <div class="order-detail-summary-total">
        <span>Total</span>
        <strong>${this.formatMoney(totals.finalTotal ?? totals.total)}</strong>
      </div>
    `;
  },

  renderOrderDetailStatus(order) {
    const area = document.querySelector("#orderDetailStatus");
    if (!area) return;

    const earnedPoints =
      order.loyalty?.earnedPoints ||
      ForgeLoyalty.calculateEarnedPoints(order.totals?.total || 0);

    area.innerHTML = `
      <div class="order-detail-status-pill">
        ${this.escapeHTML(order.status || "Placed")}
      </div>

      <p>
        This mock order was saved in localStorage for staging and testing.
      </p>

      <div class="order-detail-points">
        <span>Estimated points earned</span>
        <strong>+${Number(earnedPoints || 0).toLocaleString()} pts</strong>
      </div>
    `;
  },

  bindOrderAgain(order) {
    const button = document.querySelector("#orderAgainButton");
    if (!button || button.dataset.bound === "true") return;

    button.dataset.bound = "true";

    button.addEventListener("click", () => {
      if (!order || !Array.isArray(order.items) || !order.items.length) return;

      order.items.forEach((item) => {
        ForgeCart.addItem(
          {
            id: item.id,
            name: item.name,
            sku: item.sku,
            priceFrom: item.price,
            imageType: item.imageType,
            category: item.category,
          },
          Number(item.qty || 1)
        );
      });

      ForgeCart.updateCartCount();

      window.location.href = "/cart";
    });
  },

  bindAccountScrollLinks() {
    const ordersTile = document.querySelector("#accountOrdersTile");
    const ordersPanel = document.querySelector("#accountOrdersPanel");

    if (!ordersTile || !ordersPanel || ordersTile.dataset.bound === "true")
      return;

    ordersTile.dataset.bound = "true";

    ordersTile.addEventListener("click", (event) => {
      event.preventDefault();

      ordersPanel.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });

      window.history.replaceState({}, "", "/account#accountOrdersPanel");
    });
  },

  bindJoinLoyaltyFromAccount() {
    const button = document.querySelector("#accountJoinPointsButton");
    if (!button || button.dataset.bound === "true") return;

    button.dataset.bound = "true";

    button.addEventListener("click", () => {
      const result = ForgeLoyalty.joinProgram();

      if (!result.success) {
        window.history.pushState({}, "", "/login?redirect=/account");
        window.ForgeApp?.loadPage?.();
        return;
      }

      const user = ForgeAuth.getCurrentUser();

      if (user) {
        this.renderLoyalty(user);
        this.renderActivity(user);
      }
    });
  },

  bindLogout() {
    const logoutButton = document.querySelector("#accountLogoutButton");
    if (!logoutButton || logoutButton.dataset.bound === "true") return;

    logoutButton.dataset.bound = "true";

    logoutButton.addEventListener("click", () => {
      ForgeAuth.logout();
      window.location.href = "/login";
    });
  },

  getUserOrders(user) {
    const orders = ForgeStore.get(ForgeStore.keys.orders, []);
    return orders.filter((order) => order.userId === user.id);
  },

  setValue(selector, value) {
    const el = document.querySelector(selector);
    if (el) el.value = value;
  },

  getValue(selector) {
    const el = document.querySelector(selector);
    return el ? String(el.value || "") : "";
  },

  setText(selector, value) {
    const el = document.querySelector(selector);
    if (el) el.textContent = value;
  },

  formatMoney(value) {
    return `$${Number(value || 0).toFixed(2)}`;
  },

  formatDate(value) {
    if (!value) return "Unknown date";

    try {
      return new Date(value).toLocaleDateString("en-AU", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return "Unknown date";
    }
  },

  getProductIcon(imageType) {
    const icons = {
      copper: "⟡",
      fitting: "◆",
      pvc: "◯",
      rubber: "◼",
      valve: "◉",
      tapware: "◌",
      accessory: "◇",
      pump: "▣",
      fixing: "✦",
      tool: "⌁",
      consumable: "●",
      poly: "⬡",
      pex: "⬢",
      gift: "🎁",
      homeware: "⌂",
      outdoor: "△",
      merch: "★",
    };

    return icons[imageType] || "◆";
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