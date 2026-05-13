/* =====================================================
  FORGE PRODUCT DETAIL MODULE
  Product detail page, image gallery, PDP add-to-cart
===================================================== */

window.ForgeProductDetail = {
  async initProductDetailPage() {
    const page = document.querySelector(".fp-pdp-page");
    if (!page) return;

    try {
      await ForgeProducts.loadProductData();

      const params = new URLSearchParams(window.location.search);
      const productId = Number(params.get("id")) || 1;
      const product =
        ForgeProducts.getProductById(productId) ||
        ForgeProducts.getAllProducts()[0];

      this.renderProductDetail(product);
      this.renderProductDetailGallery(product);
      this.bindProductDetailActions(product);
      this.bindProductDetailGallery(product);
      this.renderRelatedProducts(product);

      ForgeProducts.bindProductCardActions();
    } catch (error) {
      console.error(error);
      page.innerHTML = `
          <div class="fp-products-empty">
            <h3>Product could not be loaded.</h3>
            <p>Please check products.json.</p>
          </div>
        `;
    }
  },

  renderProductDetail(product) {
    const breadcrumbName = document.querySelector("#pdpBreadcrumbName");
    const mainImage = document.querySelector("#pdpMainImage");
    const productVisual = document.querySelector("#pdpProductVisual");
    const productIcon = document.querySelector("#pdpProductIcon");
    const specialBadge = document.querySelector("#pdpSpecialBadge");
    const category = document.querySelector("#pdpCategory");
    const size = document.querySelector("#pdpSize");
    const stock = document.querySelector("#pdpStock");
    const title = document.querySelector("#pdpTitle");
    const sku = document.querySelector("#pdpSku");
    const summary = document.querySelector("#pdpSummary");
    const loggedOutPanel = document.querySelector("#pdpLoggedOutPanel");
    const loggedInPanel = document.querySelector("#pdpLoggedInPanel");
    const priceFrom = document.querySelector("#pdpPriceFrom");
    const priceTiers = document.querySelector("#pdpPriceTiers");
    const description = document.querySelector("#pdpDescription");
    const specCategory = document.querySelector("#pdpSpecCategory");
    const specSubcategory = document.querySelector("#pdpSpecSubcategory");
    const specSize = document.querySelector("#pdpSpecSize");
    const specStock = document.querySelector("#pdpSpecStock");

    const hasRealImage = getProductImages(product).length > 0;

    if (breadcrumbName) breadcrumbName.textContent = product.name;
    if (category) category.textContent = product.subcategoryLabel;
    if (size) size.textContent = product.size || "Trade product";
    if (title) title.textContent = product.name;
    if (sku) sku.textContent = `SKU: ${product.sku}`;

    if (summary) {
      summary.textContent = `${product.name} from Forge’s ${product.categoryLabel} range. Built for licensed plumbers who want trade pricing, fast ordering and reliable dispatch.`;
    }

    if (description) {
      description.textContent = `${product.name} is part of the ${product.subcategoryLabel} range. This mock detail page can later connect to the real Forge backend for specifications, variants, downloadable documents, stock level and live pricing.`;
    }

    if (mainImage) {
      mainImage.className = hasRealImage
        ? "fp-pdp-main-image has-real-image"
        : `fp-pdp-main-image ${escapeHTML(product.imageType)}`;
    }

    if (productVisual) {
      productVisual.className = hasRealImage
        ? "fp-product-visual has-real-image"
        : `fp-product-visual ${escapeHTML(product.imageType || "")}`;

      productVisual.innerHTML = getProductImageOnlyHTML(product);
    }

    if (productIcon && !hasRealImage) {
      productIcon.textContent = getProductIcon(product.imageType);
    }

    if (specialBadge) {
      specialBadge.classList.remove("clearance", "reward");

      if (product.category === "loyalty-products") {
        specialBadge.textContent = "Rewards";
        specialBadge.classList.add("reward");
        specialBadge.style.display = "inline-flex";
      } else if (product.isSpecial) {
        specialBadge.textContent = "Special";
        specialBadge.style.display = "inline-flex";
      } else if (product.isClearance) {
        specialBadge.textContent = "Clearance";
        specialBadge.classList.add("clearance");
        specialBadge.style.display = "inline-flex";
      } else {
        specialBadge.style.display = "none";
      }
    }

    if (stock) {
      stock.textContent = product.inStock ? "In stock" : "Out of stock";
      stock.classList.toggle("in-stock", product.inStock);
      stock.classList.toggle("out-stock", !product.inStock);
    }

    if (loggedOutPanel) {
      loggedOutPanel.style.display = isCustomerLoggedIn() ? "none" : "flex";
    }

    if (loggedInPanel) {
      loggedInPanel.style.display = isCustomerLoggedIn() ? "block" : "none";
    }

    const pdpActions = document.querySelector("#pdpActions");

    if (pdpActions) {
      pdpActions.style.display = isCustomerLoggedIn() ? "flex" : "none";
    }

    if (priceFrom) {
      priceFrom.textContent = `$${Number(product.priceFrom).toFixed(2)}`;
    }

    if (priceTiers) {
      priceTiers.innerHTML = product.tiers
        .map(
          (tier) => `
              <div class="fp-price-tier">
                <span>${escapeHTML(tier.qty)}</span>
                <strong>$${Number(tier.price).toFixed(2)}</strong>
              </div>
            `
        )
        .join("");
    }

    if (specCategory) specCategory.textContent = product.categoryLabel;
    if (specSubcategory) specSubcategory.textContent = product.subcategoryLabel;
    if (specSize) specSize.textContent = product.size || "N/A";
    if (specStock) {
      specStock.textContent = product.inStock ? "In stock" : "Out of stock";
    }
  },

  renderProductDetailGallery(product) {
    const thumbs = document.querySelector("#pdpImageThumbs");
    const images = getProductImages(product);

    if (!thumbs) return;

    if (images.length <= 1) {
      thumbs.innerHTML = "";
      thumbs.style.display = "none";
      return;
    }

    thumbs.style.display = "grid";

    thumbs.innerHTML = images
      .map(
        (image, index) => `
            <button
              class="${index === 0 ? "active" : ""}"
              type="button"
              data-pdp-image-index="${index}"
              aria-label="View product image ${index + 1}"
            >
              <img
                src="${escapeHTML(image)}"
                alt="${escapeHTML(product.name || "Forge product")} image ${
          index + 1
        }"
                loading="lazy"
              />
            </button>
          `
      )
      .join("");
  },

  bindProductDetailGallery(product) {
    const thumbs = document.querySelector("#pdpImageThumbs");
    const productVisual = document.querySelector("#pdpProductVisual");
    const images = getProductImages(product);

    if (!thumbs || !productVisual || images.length <= 1) return;

    function setActiveImage(button) {
      const imageIndex = Number(button.dataset.pdpImageIndex) || 0;

      productVisual.innerHTML = getProductImageOnlyHTML(product, imageIndex);

      thumbs.querySelectorAll("button").forEach((item) => {
        item.classList.toggle("active", item === button);
      });
    }

    thumbs.addEventListener("mouseover", (event) => {
      const button = event.target.closest("[data-pdp-image-index]");
      if (!button) return;

      setActiveImage(button);
    });

    thumbs.addEventListener("focusin", (event) => {
      const button = event.target.closest("[data-pdp-image-index]");
      if (!button) return;

      setActiveImage(button);
    });

    thumbs.addEventListener("click", (event) => {
      const button = event.target.closest("[data-pdp-image-index]");
      if (!button) return;

      setActiveImage(button);
    });
  },

  bindProductDetailActions(product) {
    const qtyMinus = document.querySelector("#pdpQtyMinus");
    const qtyPlus = document.querySelector("#pdpQtyPlus");
    const qtyInput = document.querySelector("#pdpQtyInput");
    const addButton = document.querySelector("#pdpAddToCart");
    const addListButton = document.querySelector(".fp-pdp-add-list");
    const statusBox = document.querySelector("#pdpCartStatus");

    if (!addButton || !qtyInput) return;

    function setQty(value) {
      qtyInput.value = Math.max(Number(value) || 1, 1);
    }

    function showStatus(message, type = "success") {
      if (!statusBox) return;

      statusBox.textContent = message;
      statusBox.classList.remove("success", "error");
      statusBox.classList.add("show", type);

      clearTimeout(statusBox._timer);
      statusBox._timer = setTimeout(() => {
        statusBox.classList.remove("show", "success", "error");
        statusBox.textContent = "";
      }, 1800);
    }

    qtyMinus?.addEventListener("click", () => {
      setQty(Number(qtyInput.value) - 1);
    });

    qtyPlus?.addEventListener("click", () => {
      setQty(Number(qtyInput.value) + 1);
    });

    qtyInput.addEventListener("change", () => {
      setQty(qtyInput.value);
    });

    addButton.addEventListener("click", () => {
      if (!isCustomerLoggedIn()) {
        window.history.pushState(
          {},
          "",
          `/login?redirect=${encodeURIComponent(
            window.location.pathname + window.location.search
          )}`
        );

        window.ForgeApp?.loadPage?.();
        return;
      }

      if (!product.inStock) {
        showStatus("This product is currently out of stock.", "error");
        return;
      }

      const qty = Math.max(Number(qtyInput.value) || 1, 1);

      ForgeCart.addItem(product, qty);

      addButton.textContent = "Added";
      addButton.classList.add("added");

      showStatus(`${qty} × ${product.name} added to cart.`, "success");

      setTimeout(() => {
        addButton.textContent = "Add to Cart";
        addButton.classList.remove("added");
      }, 1300);
    });

    addListButton?.addEventListener("click", () => {
      if (!isCustomerLoggedIn()) {
        window.history.pushState(
          {},
          "",
          `/login?redirect=${encodeURIComponent(
            window.location.pathname + window.location.search
          )}`
        );

        window.ForgeApp?.loadPage?.();
        return;
      }

      const result = ForgeSavedLists.addProduct(product);

      if (!result.success) {
        showStatus(result.message || "Product could not be saved.", "error");
        return;
      }

      addListButton.textContent = result.alreadySaved
        ? "Already Saved"
        : "Saved";

      addListButton.classList.add("saved");

      showStatus(
        result.alreadySaved
          ? `${product.name} is already in your saved list.`
          : `${product.name} added to your saved list.`,
        "success"
      );

      setTimeout(() => {
        addListButton.textContent = "+ Add to List";
        addListButton.classList.remove("saved");
      }, 1400);
    });
  },

  renderRelatedProducts(product) {
    const relatedGrid = document.querySelector("#relatedProductsGrid");
    if (!relatedGrid) return;

    const related = ForgeProducts.getRelatedProducts(product, 4);

    relatedGrid.innerHTML = related
      .map((item) =>
        isCustomerLoggedIn()
          ? ForgeProducts.createLoggedInProductCard(item)
          : ForgeProducts.createLoggedOutProductCard(item)
      )
      .join("");
  },
};
