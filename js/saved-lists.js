/* =====================================================
  FORGE SAVED LISTS
  User-specific saved product list stored in localStorage
===================================================== */

window.ForgeSavedLists = {
  getListKey() {
    const user = ForgeAuth?.getCurrentUser?.();

    if (!user) {
      return null;
    }

    return `forgeSavedList_${user.id}`;
  },

  getItems() {
    const listKey = this.getListKey();

    if (!listKey) {
      return [];
    }

    return ForgeStore.get(listKey, []);
  },

  saveItems(items) {
    const listKey = this.getListKey();

    if (!listKey) {
      return;
    }

    ForgeStore.set(listKey, items);
  },

  addProduct(product) {
    const listKey = this.getListKey();

    if (!listKey) {
      return {
        success: false,
        message: "Please log in before saving products.",
      };
    }

    const items = this.getItems();
    const existingItem = items.find(
      (item) => Number(item.id) === Number(product.id)
    );

    if (existingItem) {
      return {
        success: true,
        alreadySaved: true,
        items,
      };
    }

    items.unshift({
      id: product.id,
      name: product.name,
      sku: product.sku,
      price: product.priceFrom || product.price || 0,
      imageType: product.imageType,
      category: product.category,
      savedAt: new Date().toISOString(),
    });

    this.saveItems(items);

    return {
      success: true,
      alreadySaved: false,
      items,
    };
  },

  removeProduct(productId) {
    const items = this.getItems().filter(
      (item) => Number(item.id) !== Number(productId)
    );

    this.saveItems(items);
    this.renderSavedListsPage();
  },

  clearList() {
    this.saveItems([]);
    this.renderSavedListsPage();
  },

  initSavedListsPage() {
    const page = document.querySelector(".saved-lists-page");
    if (!page) return;

    const user = ForgeAuth.getCurrentUser();

    if (!user) {
      window.history.replaceState({}, "", "/login?redirect=/saved-lists");
      return;
    }

    this.renderSavedListsPage();
    this.bindSavedListActions();
  },

  renderSavedListsPage() {
    const listArea = document.querySelector("#savedListItems");
    const countLabel = document.querySelector("#savedListCount");

    if (!listArea) return;

    const items = this.getItems();

    if (countLabel) {
      countLabel.textContent = `${items.length} item${
        items.length === 1 ? "" : "s"
      }`;
    }

    if (!items.length) {
      listArea.innerHTML = `
          <div class="saved-list-empty">
            <h3>No saved products yet.</h3>
            <p>
              Start saving products from the product listing or product detail
              page.
            </p>
            <a href="/products" data-link class="acct-btn">
              Browse Products
            </a>
          </div>
        `;
      return;
    }

    listArea.innerHTML = items
      .map((item) => {
        return `
            <div class="saved-list-row" data-saved-id="${this.escapeHTML(
              item.id
            )}">
              <div class="saved-list-thumb ${this.escapeHTML(
                item.imageType || ""
              )}">
                ${this.getProductIcon(item.imageType)}
              </div>
  
              <div class="saved-list-info">
                <strong>${this.escapeHTML(item.name)}</strong>
                <span>
                  SKU: ${this.escapeHTML(item.sku || "—")}
                  ${
                    item.price
                      ? ` · From ${this.formatMoney(item.price)} ex GST`
                      : ""
                  }
                </span>
              </div>
  
              <div class="saved-list-actions">
                <button
                  type="button"
                  class="saved-list-add-cart"
                  data-saved-cart="${this.escapeHTML(item.id)}"
                >
                  Add to Cart
                </button>
  
                <button
                  type="button"
                  class="saved-list-remove"
                  data-saved-remove="${this.escapeHTML(item.id)}"
                >
                  Remove
                </button>
              </div>
            </div>
          `;
      })
      .join("");
  },

  bindSavedListActions() {
    const listArea = document.querySelector("#savedListItems");
    const clearButton = document.querySelector("#clearSavedListButton");

    if (listArea && listArea.dataset.bound !== "true") {
      listArea.dataset.bound = "true";

      listArea.addEventListener("click", (event) => {
        const addButton = event.target.closest("[data-saved-cart]");
        const removeButton = event.target.closest("[data-saved-remove]");

        if (addButton) {
          const productId = Number(addButton.dataset.savedCart);
          const item = this.getItems().find(
            (savedItem) => Number(savedItem.id) === productId
          );

          if (!item) return;

          ForgeCart.addItem(
            {
              id: item.id,
              name: item.name,
              sku: item.sku,
              priceFrom: item.price,
              imageType: item.imageType,
              category: item.category,
            },
            1
          );

          ForgeCart.updateCartCount();

          addButton.textContent = "Added";
          addButton.classList.add("added");

          setTimeout(() => {
            addButton.textContent = "Add to Cart";
            addButton.classList.remove("added");
          }, 1200);

          return;
        }

        if (removeButton) {
          const productId = Number(removeButton.dataset.savedRemove);
          this.removeProduct(productId);
        }
      });
    }

    if (clearButton && clearButton.dataset.bound !== "true") {
      clearButton.dataset.bound = "true";

      clearButton.addEventListener("click", () => {
        this.clearList();
      });
    }
  },

  formatMoney(value) {
    return `$${Number(value || 0).toFixed(2)}`;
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
