/* =====================================================
  FORGE CART
  Mock user-specific cart logic + cart/checkout UI rendering
===================================================== */

window.ForgeCart = {
  checkoutRefreshHandler: null,
  miniCartBound: false,

  getCartKey() {
    const user = ForgeAuth?.getCurrentUser?.();

    if (!user) {
      return null;
    }

    return `${ForgeStore.keys.cart}_${user.id}`;
  },

  getItems() {
    const cartKey = this.getCartKey();

    if (!cartKey) {
      return [];
    }

    return ForgeStore.get(cartKey, []);
  },

  saveItems(items) {
    const cartKey = this.getCartKey();

    if (!cartKey) {
      return;
    }

    ForgeStore.set(cartKey, items);
    this.updateCartCount();
    this.renderMiniCartDrawer();
  },

  getCount() {
    return this.getItems().reduce((total, item) => total + Number(item.qty), 0);
  },

  addItem(product, qty = 1) {
    const cartKey = this.getCartKey();

    if (!cartKey) {
      return {
        success: false,
        message: "Please log in before adding products to cart.",
      };
    }

    const items = this.getItems();
    const existingItem = items.find(
      (item) => Number(item.id) === Number(product.id)
    );

    const productImage =
      typeof getProductImages === "function"
        ? getProductImages(product)[0]
        : "";

    if (existingItem) {
      existingItem.qty += Number(qty);
    } else {
      items.push({
        id: product.id,
        name: product.name,
        sku: product.sku,
        price: product.priceFrom,
        qty: Number(qty),
        imageType: product.imageType,
        image: productImage || "",
        category: product.category,
      });
    }

    this.saveItems(items);

    return {
      success: true,
      items,
    };
  },

  removeItem(productId) {
    const items = this.getItems().filter(
      (item) => Number(item.id) !== Number(productId)
    );

    this.saveItems(items);
  },

  clearCart() {
    this.saveItems([]);
    this.refreshCheckoutUI();
  },

  getTotals() {
    const items = this.getItems();

    const subtotal = items.reduce(
      (total, item) => total + Number(item.price) * Number(item.qty),
      0
    );

    const delivery = subtotal >= 200 || subtotal === 0 ? 0 : 20;
    const taxes = subtotal * 0.1;
    const total = subtotal + delivery + taxes;

    return {
      subtotal,
      delivery,
      taxes,
      total,
    };
  },

  updateCartCount() {
    const count = ForgeAuth?.isLoggedIn?.() ? this.getCount() : 0;

    document
      .querySelectorAll(".fp-cart-count, .fp-mobile-cart em")
      .forEach((el) => {
        el.textContent = count;
      });

    document.querySelectorAll(".fp-mobile-menu-footer a span").forEach((el) => {
      const parentText = el.parentElement?.textContent?.toLowerCase() || "";

      if (parentText.includes("my cart")) {
        el.textContent = `(${count})`;
      }
    });
  },

  setCheckoutRefreshHandler(callback) {
    this.checkoutRefreshHandler =
      typeof callback === "function" ? callback : null;
  },

  refreshCheckoutUI() {
    this.renderReviewItems();
    this.renderOrderSummaries();
    this.renderMiniCartDrawer();

    if (this.checkoutRefreshHandler) {
      this.checkoutRefreshHandler();
    }
  },

  renderReviewItems() {
    const cartItemsList = document.querySelector("#cartItemsList");
    if (!cartItemsList) return;

    const items = this.getItems();

    if (!items.length) {
      cartItemsList.innerHTML = `
        <div class="fp-cart-empty">
          <h3>Your cart is empty.</h3>
          <p>Add products to your cart to start checkout.</p>
          <a href="/products" data-link class="fp-blue-btn">Shop Products</a>
        </div>
      `;

      const checkoutButton = document.querySelector("#cartCheckoutButton");
      if (checkoutButton) {
        checkoutButton.classList.add("disabled");
        checkoutButton.setAttribute("aria-disabled", "true");
        checkoutButton.setAttribute("href", "/products");
      }

      return;
    }

    const checkoutButton = document.querySelector("#cartCheckoutButton");
    if (checkoutButton) {
      checkoutButton.classList.remove("disabled");
      checkoutButton.removeAttribute("aria-disabled");
      checkoutButton.setAttribute("href", "/checkout");
    }

    cartItemsList.innerHTML = items
      .map((item) => {
        const lineTotal = Number(item.price) * Number(item.qty);

        return `
          <div class="fp-cart-line" data-cart-id="${item.id}">
            <div class="fp-cart-product-simple">
              <div class="fp-cart-thumb ${this.escapeHTML(item.imageType)}">
                ${this.getCartThumbHTML(item)}
              </div>

              <div>
                <h3>${this.escapeHTML(item.name)}</h3>
                <span class="fp-size-pill">SKU: ${this.escapeHTML(
                  item.sku
                )}</span>

                <div class="fp-cart-links">
                  <button
                    type="button"
                    class="fp-cart-remove"
                    data-cart-id="${item.id}"
                  >
                    Remove
                  </button>

                  <button type="button">Save for Later</button>
                </div>
              </div>
            </div>

            <div class="fp-cart-qty-simple">
              <button
                type="button"
                class="fp-cart-qty-minus"
                data-cart-id="${item.id}"
              >
                −
              </button>

              <input
                type="number"
                value="${Number(item.qty)}"
                min="1"
                data-cart-id="${item.id}"
                class="fp-cart-qty-input"
              />

              <button
                type="button"
                class="fp-cart-qty-plus"
                data-cart-id="${item.id}"
              >
                +
              </button>
            </div>

            <div class="fp-cart-line-price">
              <strong>${this.formatMoney(lineTotal)}</strong>
              <span>(Units)</span>
            </div>
          </div>
        `;
      })
      .join("");
  },

  bindReviewActions() {
    const cartItemsList = document.querySelector("#cartItemsList");
    if (!cartItemsList || cartItemsList.dataset.actionsBound === "true") return;

    cartItemsList.dataset.actionsBound = "true";

    cartItemsList.addEventListener("click", (event) => {
      const minusButton = event.target.closest(".fp-cart-qty-minus");
      const plusButton = event.target.closest(".fp-cart-qty-plus");
      const removeButton = event.target.closest(".fp-cart-remove");

      if (minusButton || plusButton) {
        const productId = Number(
          (minusButton || plusButton).getAttribute("data-cart-id")
        );

        const items = this.getItems();
        const item = items.find(
          (cartItem) => Number(cartItem.id) === productId
        );

        if (!item) return;

        if (minusButton) item.qty = Math.max(Number(item.qty) - 1, 1);
        if (plusButton) item.qty = Number(item.qty) + 1;

        this.saveItems(items);
        this.refreshCheckoutUI();
        return;
      }

      if (removeButton) {
        const productId = Number(removeButton.getAttribute("data-cart-id"));

        this.removeItem(productId);
        this.refreshCheckoutUI();
      }
    });

    cartItemsList.addEventListener("change", (event) => {
      const input = event.target.closest(".fp-cart-qty-input");
      if (!input) return;

      const productId = Number(input.getAttribute("data-cart-id"));
      const nextQty = Math.max(Number(input.value) || 1, 1);

      const items = this.getItems();
      const item = items.find((cartItem) => Number(cartItem.id) === productId);

      if (!item) return;

      item.qty = nextQty;

      this.saveItems(items);
      this.refreshCheckoutUI();
    });
  },

  renderOrderSummaries() {
    const summaries = document.querySelectorAll(".fp-order-summary");
    if (!summaries.length) return;

    const totals = this.getTotals();
    const itemCount = this.getCount();

    summaries.forEach((summary) => {
      const summaryIntro = summary.querySelector("p");
      if (summaryIntro) {
        summaryIntro.textContent = `${itemCount} item(s) - ${this.formatMoney(
          totals.total
        )}`;
      }

      const rows = summary.querySelectorAll(".fp-summary-row");

      rows.forEach((row) => {
        const label = row
          .querySelector("span")
          ?.textContent.trim()
          .toLowerCase();

        const value = row.querySelector("strong");
        if (!value) return;

        if (label === "subtotal") {
          value.textContent = this.formatMoney(totals.subtotal);
        }

        if (label === "delivery") {
          value.textContent = this.formatMoney(totals.delivery);
        }

        if (label === "taxes") {
          value.textContent = this.formatMoney(totals.taxes);
        }
      });

      const totalStrong = summary.querySelector(".fp-summary-total-row strong");
      if (totalStrong) {
        totalStrong.textContent = this.formatMoney(totals.total);
      }
    });
  },

  /* =====================================================
    MINI CART DRAWER
  ===================================================== */

  initMiniCartDrawer() {
    if (this.miniCartBound) return;

    this.miniCartBound = true;
    this.ensureMiniCartDrawer();

    document.addEventListener(
      "click",
      (event) => {
        const cartTrigger = event.target.closest(
          '[data-cart-drawer-trigger], .fp-cart-icon, .fp-mobile-cart, a[href="/cart"]'
        );

        if (!cartTrigger) return;

        const shouldOpenDrawer =
          cartTrigger.matches("[data-cart-drawer-trigger]") ||
          cartTrigger.classList.contains("fp-cart-icon") ||
          cartTrigger.classList.contains("fp-mobile-cart") ||
          cartTrigger.getAttribute("href") === "/cart";

        if (!shouldOpenDrawer) return;

        event.preventDefault();
        event.stopPropagation();

        if (!ForgeAuth?.isLoggedIn?.()) {
          window.history.pushState(
            {},
            "",
            `/login?redirect=${encodeURIComponent("/cart")}`
          );
          window.ForgeApp?.loadPage?.();
          return;
        }

        this.openMiniCartDrawer();
      },
      true
    );

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        this.closeMiniCartDrawer();
      }
    });
  },

  ensureMiniCartDrawer() {
    if (document.querySelector("#miniCartDrawer")) return;

    document.body.insertAdjacentHTML(
      "beforeend",
      `
        <div class="fp-mini-cart-shell" id="miniCartShell">
          <div class="fp-mini-cart-backdrop" data-mini-cart-close></div>

          <aside
            class="fp-mini-cart"
            id="miniCartDrawer"
            aria-label="Mini cart"
            aria-hidden="true"
          >
            <div class="fp-mini-cart-content" id="miniCartContent"></div>
          </aside>
        </div>
      `
    );

    const shell = document.querySelector("#miniCartShell");

    shell?.addEventListener("click", (event) => {
      const closeButton = event.target.closest("[data-mini-cart-close]");
      const qtyMinus = event.target.closest(".fp-mini-cart-qty-minus");
      const qtyPlus = event.target.closest(".fp-mini-cart-qty-plus");
      const removeButton = event.target.closest(".fp-mini-cart-remove");
      const clearButton = event.target.closest(".fp-mini-cart-clear");
      const internalLink = event.target.closest("a[data-link]");

      if (closeButton) {
        event.preventDefault();
        this.closeMiniCartDrawer();
        return;
      }

      if (internalLink) {
        this.closeMiniCartDrawer();
        return;
      }

      if (clearButton) {
        event.preventDefault();
        this.clearCart();
        this.refreshCheckoutUI();
        return;
      }

      if (qtyMinus || qtyPlus) {
        event.preventDefault();

        const productId = Number(
          (qtyMinus || qtyPlus).getAttribute("data-cart-id")
        );

        const items = this.getItems();
        const item = items.find(
          (cartItem) => Number(cartItem.id) === productId
        );

        if (!item) return;

        if (qtyMinus) item.qty = Math.max(Number(item.qty) - 1, 1);
        if (qtyPlus) item.qty = Number(item.qty) + 1;

        this.saveItems(items);
        this.refreshCheckoutUI();
        return;
      }

      if (removeButton) {
        event.preventDefault();

        const productId = Number(removeButton.getAttribute("data-cart-id"));

        this.removeItem(productId);
        this.refreshCheckoutUI();
      }
    });

    shell?.addEventListener("change", (event) => {
      const input = event.target.closest(".fp-mini-cart-qty-input");
      if (!input) return;

      const productId = Number(input.getAttribute("data-cart-id"));
      const nextQty = Math.max(Number(input.value) || 1, 1);

      const items = this.getItems();
      const item = items.find((cartItem) => Number(cartItem.id) === productId);

      if (!item) return;

      item.qty = nextQty;

      this.saveItems(items);
      this.refreshCheckoutUI();
    });
  },

  openMiniCartDrawer() {
    this.ensureMiniCartDrawer();
    this.renderMiniCartDrawer();

    const drawer = document.querySelector("#miniCartDrawer");
    const shell = document.querySelector("#miniCartShell");

    shell?.classList.add("is-open");
    drawer?.setAttribute("aria-hidden", "false");
    document.body.classList.add("fp-mini-cart-open");
  },

  closeMiniCartDrawer() {
    const drawer = document.querySelector("#miniCartDrawer");
    const shell = document.querySelector("#miniCartShell");

    shell?.classList.remove("is-open");
    drawer?.setAttribute("aria-hidden", "true");
    document.body.classList.remove("fp-mini-cart-open");
  },

  renderMiniCartDrawer() {
    const content = document.querySelector("#miniCartContent");
    if (!content) return;

    const items = this.getItems();
    const totals = this.getTotals();
    const itemCount = this.getCount();
    const shippingThreshold = 200;
    const remaining = Math.max(shippingThreshold - totals.subtotal, 0);
    const progress = Math.min((totals.subtotal / shippingThreshold) * 100, 100);
    const hasFreeShipping = totals.subtotal >= shippingThreshold;
    const shipDay = this.getMiniCartShipDay();

    content.innerHTML = `
      <div class="fp-mini-cart-head">
        <div>
          <span class="fp-mini-cart-icon">🛒</span>
          <strong>Your Cart</strong>
          ${
            items.length
              ? `<button type="button" class="fp-mini-cart-clear">(Clear Cart)</button>`
              : ""
          }
        </div>

        <button
          type="button"
          class="fp-mini-cart-close"
          data-mini-cart-close
          aria-label="Close cart"
        >
          ×
        </button>
      </div>

      <div class="fp-mini-cart-body">
        ${
          items.length
            ? this.getMiniCartItemsHTML(items)
            : this.getMiniCartEmptyHTML()
        }
      </div>

      ${
        items.length
          ? `
            <div class="fp-mini-cart-summary">
              <div class="fp-mini-cart-dispatch">
                <div class="fp-mini-cart-truck">🚚</div>
                <div>
                  <strong>SAME DAY DISPATCH</strong>
                  <span>WILL SHIP ON <b>${this.escapeHTML(shipDay)}</b></span>
                </div>
              </div>

              <div class="fp-mini-cart-shipping">
                ${
                  hasFreeShipping
                    ? `<p>Congratulations, you’ve unlocked Free Shipping!</p>`
                    : `<p>Spend <strong>${this.formatMoney(
                        remaining
                      )}</strong> more for free shipping! <a href="/delivery-returns" data-link>Learn More</a></p>`
                }

                <div class="fp-mini-cart-progress">
                  <span style="width:${progress}%"></span>
                </div>
              </div>

              ${this.getMiniCartLoyaltyHTML(totals)}

              <div class="fp-mini-cart-totals">
                <div>
                  <span>Subtotal</span>
                  <strong>${this.formatMoney(totals.subtotal)}</strong>
                </div>

                <div>
                  <span>Shipping</span>
                  <strong>${this.formatMoney(totals.delivery)}</strong>
                </div>

                <div>
                  <span>Taxes</span>
                  <strong>${this.formatMoney(totals.taxes)}</strong>
                </div>
              </div>

              <a href="/cart" class="fp-mini-cart-promo" data-link>
                Apply promo code
              </a>

              <a href="/cart" class="fp-mini-cart-proceed" data-link>
                <span>
                  <em>${itemCount} item${itemCount === 1 ? "" : "s"}</em>
                  <strong>${this.formatMoney(totals.total)}</strong>
                </span>

                <b>Proceed ›</b>
              </a>
            </div>
          `
          : ""
      }
    `;
  },

  getMiniCartItemsHTML(items) {
    return items
      .map((item) => {
        const lineTotal = Number(item.price) * Number(item.qty);

        return `
        <div class="fp-mini-cart-line" data-cart-id="${item.id}">
        <div class="fp-mini-cart-thumb ${this.escapeHTML(item.imageType)}">
          ${this.getCartThumbHTML(item)}
        </div>
      
        <div class="fp-mini-cart-info">
          <h3>${this.escapeHTML(item.name)}</h3>
      
          <div class="fp-mini-cart-row">
            <div class="fp-mini-cart-controls">
              <div class="fp-mini-cart-qty">
                <button
                  type="button"
                  class="fp-mini-cart-qty-minus"
                  data-cart-id="${item.id}"
                >
                  −
                </button>
      
                <input
                  type="number"
                  value="${Number(item.qty)}"
                  min="1"
                  data-cart-id="${item.id}"
                  class="fp-mini-cart-qty-input"
                />
      
                <button
                  type="button"
                  class="fp-mini-cart-qty-plus"
                  data-cart-id="${item.id}"
                >
                  +
                </button>
              </div>
      
              <button
                type="button"
                class="fp-mini-cart-remove"
                data-cart-id="${item.id}"
                aria-label="Remove item"
              >
                Remove
              </button>
            </div>
      
            <div class="fp-mini-cart-price">
              <strong>${this.formatMoney(lineTotal)}</strong>
              <span>(Units)</span>
            </div>
          </div>
        </div>
      </div>
                 
        `;
      })
      .join("");
  },

  getMiniCartEmptyHTML() {
    return `
      <div class="fp-mini-cart-empty">
        <div>🛒</div>
        <h3>Your cart is empty.</h3>
        <p>Add products to your cart to start building your order.</p>
        <a href="/products" class="fp-mini-cart-empty-btn" data-link>
          Shop Products
        </a>
      </div>
    `;
  },

  getMiniCartLoyaltyHTML(totals) {
    const user = ForgeAuth?.getCurrentUser?.();
    const isJoined = Boolean(user?.loyalty?.joined);
    const potentialPoints = Math.floor(Number(totals.subtotal || 0));

    if (!ForgeAuth?.isLoggedIn?.()) {
      return "";
    }

    if (!isJoined) {
      return `
        <div class="fp-mini-cart-loyalty not-joined">
          <strong>Forge Plumbers Points</strong>
          <p>Join now and you could earn <b>${potentialPoints} pts</b> on this order.</p>
          <a href="/plumbers-points" data-link>Join Plumbers Points Program</a>
        </div>
      `;
    }

    const yearlySpend = Number(user?.loyalty?.yearlySpend || 0);
    const nextTierSpend = 2500;
    const remainingToApprentice = Math.max(nextTierSpend - yearlySpend, 0);
    const progress = Math.min((yearlySpend / nextTierSpend) * 100, 100);
    const currentStatus = yearlySpend >= nextTierSpend ? "Apprentice" : "None";

    return `
      <div class="fp-mini-cart-loyalty">
        <div class="fp-mini-cart-loyalty-head">
          <strong>Forge Plumbers Points</strong>
          <span>Earn 1 point for every $1 spent.</span>
        </div>

        <div class="fp-mini-cart-loyalty-row">
          <span>Current Status</span>
          <strong>${this.escapeHTML(currentStatus)}</strong>
        </div>

        <div class="fp-mini-cart-loyalty-row">
          <span>Next Tier</span>
          <strong>${
            remainingToApprentice > 0
              ? `Spend ${this.formatMoney(
                  remainingToApprentice
                )} more to reach Apprentice`
              : "Apprentice reached"
          }</strong>
        </div>

        <div class="fp-mini-cart-loyalty-progress">
          <span style="width:${progress}%"></span>
        </div>

        <div class="fp-mini-cart-loyalty-potential">
          Potential points you can earn on this order:
          <b>${potentialPoints} pts</b>
        </div>
      </div>
    `;
  },

  getMiniCartShipDay() {
    const existingDay = document.querySelector(".fp-dispatch-day")?.textContent;

    if (existingDay) {
      return existingDay.trim().toUpperCase();
    }

    const now = new Date();
    const day = now.getDay();
    const hour = now.getHours();

    const dayNames = [
      "SUNDAY",
      "MONDAY",
      "TUESDAY",
      "WEDNESDAY",
      "THURSDAY",
      "FRIDAY",
      "SATURDAY",
    ];

    let shipDayIndex = day;

    const isWeekend = day === 0 || day === 6;
    const isFridayAfterCutoff = day === 5 && hour >= 15;
    const isAfterCutoff = hour >= 15;

    if (isWeekend || isFridayAfterCutoff) {
      shipDayIndex = 1;
    } else if (isAfterCutoff) {
      shipDayIndex = day + 1;
    }

    return dayNames[shipDayIndex];
  },

  getCartThumbHTML(item) {
    const product = ForgeProducts?.getProductById?.(item.id);
    const productImage =
      product && typeof getProductImages === "function"
        ? getProductImages(product)[0]
        : "";

    const image = item.image || productImage || "";

    if (image) {
      return `
        <img
          src="${this.escapeHTML(image)}"
          alt="${this.escapeHTML(item.name || "Forge product")}"
          loading="lazy"
        />
      `;
    }

    return `
      <div class="fp-product-visual ${this.escapeHTML(item.imageType)}">
        <span>${this.getProductIcon(item.imageType)}</span>
      </div>
    `;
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
};

/* Auto-bind mini cart drawer globally */
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    window.ForgeCart.initMiniCartDrawer();
  });
} else {
  window.ForgeCart.initMiniCartDrawer();
}
