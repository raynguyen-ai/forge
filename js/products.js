/* =====================================================
  FORGE PRODUCTS MODULE
  Product data, product listing page, product cards
===================================================== */

window.ForgeProducts = {
  allProducts: [],
  allCategories: [],
  productDataPromise: null,

  async loadProductData() {
    if (this.productDataPromise) return this.productDataPromise;

    this.productDataPromise = Promise.all([
      fetch("/products.json"),
      fetch("/categories.json"),
    ])
      .then(async ([productsResponse, categoriesResponse]) => {
        if (!productsResponse.ok) {
          throw new Error("Could not load products.json");
        }

        if (!categoriesResponse.ok) {
          throw new Error("Could not load categories.json");
        }

        this.allProducts = await productsResponse.json();
        this.allCategories = await categoriesResponse.json();

        return {
          products: this.allProducts,
          categories: this.allCategories,
        };
      })
      .catch((error) => {
        this.productDataPromise = null;
        throw error;
      });

    return this.productDataPromise;
  },

  getAllProducts() {
    return this.allProducts || [];
  },

  getAllCategories() {
    return this.allCategories || [];
  },

  getProductById(productId) {
    return this.getAllProducts().find(
      (product) => Number(product.id) === Number(productId)
    );
  },

  getProductsByCategory(categoryId) {
    return this.getAllProducts().filter(
      (product) => product.category === categoryId
    );
  },

  getProductsBySubcategory(subcategoryId) {
    return this.getAllProducts().filter(
      (product) => product.subcategory === subcategoryId
    );
  },

  getRelatedProducts(product, limit = 4) {
    if (!product) return [];

    return this.getAllProducts()
      .filter(
        (item) =>
          item.id !== product.id &&
          (item.category === product.category ||
            item.subcategory === product.subcategory)
      )
      .slice(0, limit);
  },

  async initProductsPage() {
    const productsGrid = document.querySelector("#productsGrid");
    if (!productsGrid) return;

    try {
      await this.loadProductData();
      this.renderCategoryFilters();
      this.applyProductQueryParams();
      this.bindProductControls();
      this.bindProductCardActions();
      this.bindBrowseCategoryCards();
      this.bindMobileFilterToggle();
      this.updateProductsHeading();
      this.renderBrowseCategoryCards();
      this.renderProducts();
    } catch (error) {
      console.error(error);
      productsGrid.innerHTML = `
        <div class="fp-products-empty">
          <h3>Products could not be loaded.</h3>
          <p>Please check products.json and categories.json.</p>
        </div>
      `;
    }
  },

  renderCategoryFilters() {
    const mainCategoryFilters = document.querySelector("#mainCategoryFilters");
    const subcategoryFilters = document.querySelector("#subcategoryFilters");
    const allProducts = this.getAllProducts();
    const allCategories = this.getAllCategories();

    if (!mainCategoryFilters || !subcategoryFilters) return;

    mainCategoryFilters.innerHTML = `
      <label>
        <input type="radio" name="category" value="all" class="product-category-filter" checked />
        <span>All Products</span>
        <em>${allProducts.length}</em>
      </label>
    `;

    allCategories
      .filter((category) => category.id !== "loyalty-products")
      .forEach((category) => {
        const count = allProducts.filter(
          (product) => product.category === category.id
        ).length;

        mainCategoryFilters.insertAdjacentHTML(
          "beforeend",
          `
            <label>
              <input type="radio" name="category" value="${escapeHTML(
                category.id
              )}" class="product-category-filter" />
              <span>${escapeHTML(category.name)}</span>
              <em>${count}</em>
            </label>
          `
        );
      });

    this.renderSubcategoryFilters("all");
  },

  renderBrowseCategoryCards() {
    const section = document.querySelector("#browseCategoriesSection");
    const titleEl = document.querySelector("#browseCategoriesTitle");
    const cardsEl = document.querySelector("#browseCategoryCards");

    if (!section || !titleEl || !cardsEl) return;

    const params = new URLSearchParams(window.location.search);
    const searchParam = (
      document.querySelector("#productsSearch")?.value ||
      params.get("search") ||
      ""
    )
      .trim()
      .toLowerCase();

    const selectedCategory = document.querySelector(
      ".product-category-filter:checked"
    );

    const selectedSubcategory = document.querySelector(
      ".product-subcategory-filter:checked"
    );

    const categoryValue = selectedCategory?.value || "all";
    const subcategoryValue = selectedSubcategory?.value || "all";

    const allProducts = this.getAllProducts();
    const allCategories = this.getAllCategories().filter(
      (category) => category.id !== "loyalty-products"
    );

    let cards = [];
    let title = "Browse Categories";

    if (searchParam) {
      title = "Related Categories";

      const matchedCategoryMap = new Map();

      allCategories.forEach((category) => {
        const categoryName = String(category.name || "").toLowerCase();
        const categoryMatches = categoryName.includes(searchParam);

        if (categoryMatches) {
          matchedCategoryMap.set(`cat:${category.id}`, {
            type: "category",
            categoryId: category.id,
            subcategoryId: "",
            name: category.name,
            active: category.id === categoryValue,
          });
        }

        category.subcategories?.forEach((subcategory) => {
          const subcategoryName = String(subcategory.name || "").toLowerCase();

          const hasMatchingProduct = allProducts.some((product) => {
            const productText = [
              product.name,
              product.sku,
              product.categoryLabel,
              product.subcategoryLabel,
              product.size,
            ]
              .join(" ")
              .toLowerCase();

            return (
              product.subcategory === subcategory.id &&
              productText.includes(searchParam)
            );
          });

          if (subcategoryName.includes(searchParam) || hasMatchingProduct) {
            matchedCategoryMap.set(`sub:${subcategory.id}`, {
              type: "subcategory",
              categoryId: category.id,
              subcategoryId: subcategory.id,
              name: subcategory.name,
              active: subcategory.id === subcategoryValue,
            });
          }
        });
      });

      cards = Array.from(matchedCategoryMap.values()).slice(0, 10);
    } else if (categoryValue !== "all") {
      const activeCategory = allCategories.find(
        (category) => category.id === categoryValue
      );

      title = activeCategory
        ? `Browse ${activeCategory.name}`
        : "Browse Categories";

      cards =
        activeCategory?.subcategories?.map((subcategory) => ({
          type: "subcategory",
          categoryId: activeCategory.id,
          subcategoryId: subcategory.id,
          name: subcategory.name,
          active: subcategory.id === subcategoryValue,
        })) || [];
    } else {
      cards = allCategories.map((category) => ({
        type: "category",
        categoryId: category.id,
        subcategoryId: "",
        name: category.name,
        active: false,
      }));
    }

    if (!cards.length) {
      section.style.display = "none";
      return;
    }

    section.style.display = "";
    titleEl.textContent = title;

    cardsEl.innerHTML = cards
      .map((card) => {
        return `
          <button
            type="button"
            class="fp-browse-category-card${card.active ? " active" : ""}"
            data-browse-category="${escapeHTML(card.categoryId)}"
            data-browse-subcategory="${escapeHTML(card.subcategoryId || "")}"
          >
            <div class="fp-browse-category-image">
              ${this.getBrowseCategoryVisualHTML(card)}
            </div>

            <span>${escapeHTML(card.name)}</span>
          </button>
        `;
      })
      .join("");
  },

  getBrowseCategoryVisualHTML(card) {
    const allProducts = this.getAllProducts();

    const matchedProduct = allProducts.find((product) => {
      if (card.subcategoryId) {
        return product.subcategory === card.subcategoryId;
      }

      return product.category === card.categoryId;
    });

    const image = getProductImages(matchedProduct || {})[0];

    if (image) {
      return `
        <img
          src="${escapeHTML(image)}"
          alt="${escapeHTML(card.name)}"
          loading="lazy"
        />
      `;
    }

    return `<span>${getProductIcon(
      matchedProduct?.imageType || card.categoryId
    )}</span>`;
  },

  bindBrowseCategoryCards() {
    const cardsEl = document.querySelector("#browseCategoryCards");
    if (!cardsEl || cardsEl.dataset.bound === "true") return;

    cardsEl.dataset.bound = "true";

    cardsEl.addEventListener("click", (event) => {
      const card = event.target.closest(".fp-browse-category-card");
      if (!card) return;

      event.preventDefault();

      const categoryId = card.dataset.browseCategory;
      const subcategoryId = card.dataset.browseSubcategory;

      if (!categoryId) return;

      const categoryInput = document.querySelector(
        `.product-category-filter[value="${safeCssValue(categoryId)}"]`
      );

      if (categoryInput) {
        categoryInput.checked = true;
      }

      this.renderSubcategoryFilters(categoryId);

      if (subcategoryId) {
        const subcategoryInput = document.querySelector(
          `.product-subcategory-filter[value="${safeCssValue(subcategoryId)}"]`
        );

        if (subcategoryInput) {
          subcategoryInput.checked = true;
        }
      }

      const searchInput = document.querySelector("#productsSearch");
      if (searchInput) searchInput.value = "";

      let nextUrl = `/products?category=${encodeURIComponent(categoryId)}`;

      if (subcategoryId) {
        nextUrl += `&subcategory=${encodeURIComponent(subcategoryId)}`;
      }

      window.history.replaceState({}, "", nextUrl);

      this.updateProductsHeading();
      this.renderBrowseCategoryCards();
      this.renderProducts();
    });
  },

  applyProductQueryParams() {
    const params = new URLSearchParams(window.location.search);
    const categoryParam = params.get("category");
    const subcategoryParam = params.get("subcategory");
    const filterParam = params.get("filter");
    const searchParam = params.get("search");

    const inStockFilter = document.querySelector("#filterInStock");
    const specialsFilter = document.querySelector("#filterSpecials");
    const clearanceFilter = document.querySelector("#filterClearance");
    const searchInput = document.querySelector("#productsSearch");

    if (searchParam && searchInput) {
      searchInput.value = searchParam;
    }

    if (categoryParam) {
      const categoryInput = document.querySelector(
        `.product-category-filter[value="${safeCssValue(categoryParam)}"]`
      );

      if (categoryInput) {
        categoryInput.checked = true;
        this.renderSubcategoryFilters(categoryParam);
      }
    }

    if (subcategoryParam) {
      const subcategoryInput = document.querySelector(
        `.product-subcategory-filter[value="${safeCssValue(subcategoryParam)}"]`
      );

      if (subcategoryInput) subcategoryInput.checked = true;
    }

    if (filterParam === "specials" && specialsFilter) {
      specialsFilter.checked = true;
    }

    if (filterParam === "clearance" && clearanceFilter) {
      clearanceFilter.checked = true;
    }

    if (filterParam === "in-stock" && inStockFilter) {
      inStockFilter.checked = true;
    }
  },

  renderSubcategoryFilters(categoryId) {
    const subcategoryFilters = document.querySelector("#subcategoryFilters");
    const allProducts = this.getAllProducts();
    const allCategories = this.getAllCategories().filter(
      (category) => category.id !== "loyalty-products"
    );

    if (!subcategoryFilters) return;

    let subcategories = [];

    if (categoryId === "all") {
      subcategories = allCategories.flatMap((category) =>
        category.subcategories.map((subcategory) => ({
          ...subcategory,
          parentId: category.id,
          parentName: category.name,
        }))
      );
    } else {
      const activeCategory = allCategories.find(
        (category) => category.id === categoryId
      );

      subcategories =
        activeCategory?.subcategories.map((subcategory) => ({
          ...subcategory,
          parentId: activeCategory.id,
          parentName: activeCategory.name,
        })) || [];
    }

    subcategoryFilters.innerHTML = `
      <label>
        <input type="radio" name="subcategory" value="all" class="product-subcategory-filter" checked />
        <span>All Subcategories</span>
      </label>
    `;

    subcategories.forEach((subcategory) => {
      const count = allProducts.filter(
        (product) => product.subcategory === subcategory.id
      ).length;

      subcategoryFilters.insertAdjacentHTML(
        "beforeend",
        `
          <label>
            <input type="radio" name="subcategory" value="${escapeHTML(
              subcategory.id
            )}" class="product-subcategory-filter" />
            <span>${escapeHTML(subcategory.name)}</span>
            <em>${count}</em>
          </label>
        `
      );
    });

    this.bindSubcategoryControls();
  },

  bindProductControls() {
    const searchInput = document.querySelector("#productsSearch");
    const sortSelect = document.querySelector("#productsSort");
    const categoryFilters = document.querySelectorAll(
      ".product-category-filter"
    );
    const statusFilters = document.querySelectorAll(".product-status-filter");
    const clearButton = document.querySelector("#clearProductFilters");

    searchInput?.addEventListener("input", () => {
      this.updateProductsHeading();
      this.renderBrowseCategoryCards();
      this.renderProducts();
    });

    sortSelect?.addEventListener("change", () => this.renderProducts());

    categoryFilters.forEach((filter) => {
      filter.addEventListener("change", () => {
        this.renderSubcategoryFilters(filter.value);
        this.updateProductsHeading();
        this.renderBrowseCategoryCards();
        this.renderProducts();

        if (window.location.pathname === "/products") {
          const nextUrl =
            filter.value === "all"
              ? "/products"
              : `/products?category=${encodeURIComponent(filter.value)}`;

          window.history.replaceState({}, "", nextUrl);
        }
      });
    });

    statusFilters.forEach((filter) => {
      filter.addEventListener("change", () => {
        this.updateProductsHeading();
        this.renderBrowseCategoryCards();
        this.renderProducts();
      });
    });

    clearButton?.addEventListener("click", () => {
      if (searchInput) searchInput.value = "";
      if (sortSelect) sortSelect.value = "featured";

      const allCategory = document.querySelector(
        '.product-category-filter[value="all"]'
      );
      if (allCategory) allCategory.checked = true;

      statusFilters.forEach((filter) => {
        filter.checked = false;
      });

      this.renderSubcategoryFilters("all");
      this.updateProductsHeading();
      this.renderBrowseCategoryCards();
      this.renderProducts();

      if (window.location.pathname === "/products") {
        window.history.replaceState({}, "", "/products");
      }
    });
  },

  bindMobileFilterToggle() {
    const sidebar = document.querySelector(".fp-filter-sidebar");
    const toggleButton = document.querySelector("#toggleProductFilters");

    if (!sidebar || !toggleButton || toggleButton.dataset.bound === "true") {
      return;
    }

    toggleButton.dataset.bound = "true";

    function setCollapsed(isCollapsed) {
      sidebar.classList.toggle("is-collapsed", isCollapsed);
      toggleButton.textContent = isCollapsed ? "Show filters" : "Hide filters";
      toggleButton.setAttribute(
        "aria-expanded",
        isCollapsed ? "false" : "true"
      );
    }

    function syncMobileDefault() {
      const isMobile = window.innerWidth <= 680;

      if (!isMobile) {
        setCollapsed(false);
        return;
      }

      if (sidebar.dataset.userToggled !== "true") {
        setCollapsed(true);
      }
    }

    toggleButton.addEventListener("click", () => {
      const isCurrentlyCollapsed = sidebar.classList.contains("is-collapsed");

      sidebar.dataset.userToggled = "true";
      setCollapsed(!isCurrentlyCollapsed);
    });

    window.addEventListener("resize", syncMobileDefault);

    syncMobileDefault();
  },

  bindProductCardActions() {
    const productGrids = document.querySelectorAll(
      "#productsGrid, #relatedProductsGrid"
    );

    if (!productGrids.length) return;

    productGrids.forEach((productsGrid) => {
      if (productsGrid.dataset.actionsBound === "true") return;

      productsGrid.dataset.actionsBound = "true";

      productsGrid.addEventListener("click", (event) => {
        const tierButton = event.target.closest(".fp-price-tier");
        const qtyButton = event.target.closest(".fp-qty-control button");
        const addButton = event.target.closest(".fp-product-add");
        const addListButton = event.target.closest(".fp-add-list");
        const loggedOutCartButton = event.target.closest(".fp-product-cart");
        const productImage = event.target.closest(".fp-product-image");

        if (tierButton) {
          event.preventDefault();
          event.stopPropagation();

          const card = tierButton.closest(".fp-product-card");
          const qtyInput = card?.querySelector(".fp-qty-control input");
          if (!qtyInput) return;

          const tierQty = Number(tierButton.dataset.tierQty || 1);
          qtyInput.value = Math.max(tierQty, 1);
          qtyInput.dispatchEvent(new Event("change", { bubbles: true }));

          return;
        }

        if (qtyButton) {
          event.preventDefault();
          event.stopPropagation();

          const qtyControl = qtyButton.closest(".fp-qty-control");
          const input = qtyControl?.querySelector("input");
          if (!input) return;

          const currentQty = Math.max(Number(input.value) || 1, 1);
          const isDecrease = qtyButton.textContent.trim() === "−";

          input.value = isDecrease
            ? Math.max(currentQty - 1, 1)
            : currentQty + 1;

          return;
        }

        if (productImage) {
          const card = productImage.closest(".fp-product-card");
          const cardLink = card?.querySelector(".fp-product-card-link");
          const href = cardLink?.getAttribute("href");

          if (!href) return;

          event.preventDefault();
          event.stopPropagation();

          window.history.pushState({}, "", href);
          window.ForgeApp?.loadPage?.();
          return;
        }

        if (loggedOutCartButton) {
          event.preventDefault();
          event.stopPropagation();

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

        if (addListButton) {
          event.preventDefault();
          event.stopPropagation();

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

          const productId = Number(addListButton.dataset.productId);
          const product = this.getProductById(productId);

          if (!product) return;

          const result = ForgeSavedLists.addProduct(product);

          if (!result.success) {
            addListButton.textContent = "Login Required";

            setTimeout(() => {
              addListButton.textContent = "+ Add to List";
            }, 1200);

            return;
          }

          addListButton.textContent = result.alreadySaved
            ? "Already Saved"
            : "Saved";

          addListButton.classList.add("saved");

          setTimeout(() => {
            addListButton.textContent = "+ Add to List";
            addListButton.classList.remove("saved");
          }, 1300);

          return;
        }

        if (addButton) {
          event.preventDefault();
          event.stopPropagation();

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

          const productId = Number(addButton.dataset.productId);
          const product = this.getProductById(productId);

          if (!product) return;

          const card = addButton.closest(".fp-product-card");
          const qtyInput = card?.querySelector(".fp-qty-control input");
          const qty = Math.max(Number(qtyInput?.value) || 1, 1);

          ForgeCart.addItem(product, qty);

          addButton.textContent = "ADDED";
          addButton.classList.add("added");

          setTimeout(() => {
            addButton.textContent = "ADD";
            addButton.classList.remove("added");
          }, 1200);
        }
      });
    });
  },

  bindSubcategoryControls() {
    const subcategoryFilters = document.querySelectorAll(
      ".product-subcategory-filter"
    );

    subcategoryFilters.forEach((filter) => {
      if (filter.dataset.bound === "true") return;

      filter.dataset.bound = "true";

      filter.addEventListener("change", () => {
        this.updateProductsHeading();
        this.renderBrowseCategoryCards();
        this.renderProducts();

        const selectedCategory = document.querySelector(
          ".product-category-filter:checked"
        );
        const categoryValue = selectedCategory?.value || "all";

        if (window.location.pathname === "/products") {
          let nextUrl = "/products";

          if (categoryValue !== "all") {
            nextUrl += `?category=${encodeURIComponent(categoryValue)}`;

            if (filter.value !== "all") {
              nextUrl += `&subcategory=${encodeURIComponent(filter.value)}`;
            }
          } else if (filter.value !== "all") {
            nextUrl += `?subcategory=${encodeURIComponent(filter.value)}`;
          }

          window.history.replaceState({}, "", nextUrl);
        }
      });
    });
  },

  getFilteredProducts() {
    const searchInput = document.querySelector("#productsSearch");
    const sortSelect = document.querySelector("#productsSort");

    const selectedCategory = document.querySelector(
      ".product-category-filter:checked"
    );
    const selectedSubcategory = document.querySelector(
      ".product-subcategory-filter:checked"
    );

    const inStockFilter = document.querySelector("#filterInStock");
    const specialsFilter = document.querySelector("#filterSpecials");
    const clearanceFilter = document.querySelector("#filterClearance");

    const searchTerm = (searchInput?.value || "").trim().toLowerCase();
    const sortValue = sortSelect?.value || "featured";
    const categoryValue = selectedCategory?.value || "all";
    const subcategoryValue = selectedSubcategory?.value || "all";

    let products = [...this.getAllProducts()].filter(
      (product) => product.category !== "loyalty-products"
    );

    if (categoryValue !== "all") {
      products = products.filter(
        (product) => product.category === categoryValue
      );
    }

    if (subcategoryValue !== "all") {
      products = products.filter(
        (product) => product.subcategory === subcategoryValue
      );
    }

    if (inStockFilter?.checked) {
      products = products.filter((product) => product.inStock);
    }

    if (specialsFilter?.checked) {
      products = products.filter((product) => product.isSpecial);
    }

    if (clearanceFilter?.checked) {
      products = products.filter((product) => product.isClearance);
    }

    if (searchTerm) {
      products = products.filter((product) => {
        return (
          product.name.toLowerCase().includes(searchTerm) ||
          product.sku.toLowerCase().includes(searchTerm) ||
          product.categoryLabel.toLowerCase().includes(searchTerm) ||
          product.subcategoryLabel.toLowerCase().includes(searchTerm) ||
          String(product.size || "")
            .toLowerCase()
            .includes(searchTerm)
        );
      });
    }

    products.sort((a, b) => {
      if (sortValue === "name-asc") return a.name.localeCompare(b.name);
      if (sortValue === "name-desc") return b.name.localeCompare(a.name);
      if (sortValue === "price-asc") return a.priceFrom - b.priceFrom;
      if (sortValue === "price-desc") return b.priceFrom - a.priceFrom;
      return Number(b.featured) - Number(a.featured);
    });

    return products;
  },

  updateProductsHeading() {
    const pageTitle = document.querySelector("#productsPageTitle");
    const pageSubtitle = document.querySelector("#productsPageSubtitle");
    const breadcrumbCurrent = document.querySelector(
      "#productsBreadcrumbCurrent"
    );

    const selectedCategory = document.querySelector(
      ".product-category-filter:checked"
    );
    const selectedSubcategory = document.querySelector(
      ".product-subcategory-filter:checked"
    );

    const categoryValue = selectedCategory?.value || "all";
    const subcategoryValue = selectedSubcategory?.value || "all";
    const allProducts = this.getAllProducts();
    const allCategories = this.getAllCategories();

    let title = "Shop Products";
    let subtitle =
      "Browse Forge’s range of trade plumbing supplies. Login or register to unlock trade pricing.";
    let breadcrumb = "All Categories";

    if (subcategoryValue !== "all") {
      const productMatch = allProducts.find(
        (product) => product.subcategory === subcategoryValue
      );

      if (productMatch) {
        title = productMatch.subcategoryLabel;
        subtitle = `${productMatch.categoryLabel} products for licensed plumbers. Login or register to unlock trade pricing.`;
        breadcrumb = productMatch.subcategoryLabel;
      }
    } else if (categoryValue !== "all") {
      const categoryMatch = allCategories.find(
        (category) => category.id === categoryValue
      );

      if (categoryMatch) {
        title = categoryMatch.name;
        subtitle = `${categoryMatch.name} products for licensed plumbers. Login or register to unlock trade pricing.`;
        breadcrumb = categoryMatch.name;
      }
    }

    if (pageTitle) pageTitle.textContent = title;
    if (pageSubtitle) pageSubtitle.textContent = subtitle;
    if (breadcrumbCurrent) breadcrumbCurrent.textContent = breadcrumb;
  },

  renderProducts() {
    const productsGrid = document.querySelector("#productsGrid");
    const productsCount = document.querySelector("#productsCount");
    if (!productsGrid) return;

    const products = this.getFilteredProducts();

    if (productsCount) productsCount.textContent = products.length;

    if (products.length === 0) {
      productsGrid.innerHTML = `
        <div class="fp-products-empty">
          <h3>No products found.</h3>
          <p>Try clearing filters or searching another product name.</p>
        </div>
      `;
      return;
    }

    productsGrid.innerHTML = products
      .map((product) =>
        isCustomerLoggedIn()
          ? this.createLoggedInProductCard(product)
          : this.createLoggedOutProductCard(product)
      )
      .join("");
  },

  createLoggedOutProductCard(product) {
    const rewardBadge =
      product.category === "loyalty-products"
        ? `<span class="fp-product-badge reward">Rewards</span>`
        : "";

    const specialBadge =
      product.isSpecial && product.category !== "loyalty-products"
        ? `<span class="fp-product-badge">Special</span>`
        : "";

    const clearanceBadge = product.isClearance
      ? `<span class="fp-product-badge clearance">Clearance</span>`
      : "";

    const stockText = product.inStock ? "In stock" : "Out of stock";
    const stockClass = product.inStock ? "in-stock" : "out-stock";
    const sizeText = product.size
      ? `<span>${escapeHTML(product.size)}</span>`
      : "";

    return `
      <article class="fp-product-card logged-out">
        <a href="/product-detail?id=${encodeURIComponent(
          product.id
        )}" class="fp-product-card-link" data-link aria-label="${escapeHTML(
      product.name
    )}"></a>

        <div class="fp-product-image ${escapeHTML(product.imageType)} ${
      getProductImages(product).length ? "has-real-product-image" : ""
    }">
          ${rewardBadge}
          ${specialBadge}
          ${clearanceBadge}

          <button class="fp-wishlist" type="button" aria-label="Add to wishlist">
            ♡
          </button>

          ${getProductVisualHTML(product)}
        </div>

        <div class="fp-product-body">
          <div class="fp-product-meta">
            <span>${escapeHTML(product.subcategoryLabel)}</span>
            ${sizeText}
          </div>

          <h3>${escapeHTML(product.name)}</h3>
          <p>SKU: ${escapeHTML(product.sku)}</p>
        </div>

        <div class="fp-product-stock ${stockClass}">
          ${stockText}
        </div>

        <div class="fp-product-gate">
          <a href="/login" data-link>Login</a>
          <span>|</span>
          <a href="/signup" data-link>Register</a>
          <span>to see price</span>
        </div>

        <button class="fp-product-cart" type="button">
          🛒 Add to Cart
        </button>
      </article>
    `;
  },

  createLoggedInProductCard(product) {
    const rewardBadge =
      product.category === "loyalty-products"
        ? `<span class="fp-product-badge reward">Rewards</span>`
        : "";

    const specialBadge =
      product.isSpecial && product.category !== "loyalty-products"
        ? `<span class="fp-product-badge">Special</span>`
        : "";

    const clearanceBadge = product.isClearance
      ? `<span class="fp-product-badge clearance">Clearance</span>`
      : "";

    const stockText = product.inStock ? "In stock" : "Out of stock";
    const stockClass = product.inStock ? "in-stock" : "out-stock";
    const sizeText = product.size
      ? `<span>${escapeHTML(product.size)}</span>`
      : "";

    const tiers = product.tiers
      .map((tier) => {
        const tierQty = Number(String(tier.qty || "1").replace(/\D/g, "")) || 1;

        return `
          <button
            type="button"
            class="fp-price-tier"
            data-tier-qty="${tierQty}"
            aria-label="Set quantity to ${tierQty}"
          >
            <span>${escapeHTML(tier.qty)}</span>
            <strong>$${Number(tier.price).toFixed(2)}</strong>
          </button>
        `;
      })
      .join("");

    return `
      <article class="fp-product-card logged-in">
        <a href="/product-detail?id=${encodeURIComponent(
          product.id
        )}" class="fp-product-card-link" data-link aria-label="${escapeHTML(
      product.name
    )}"></a>

        <div class="fp-product-image ${escapeHTML(product.imageType)} ${
      getProductImages(product).length ? "has-real-product-image" : ""
    }">
          ${rewardBadge}
          ${specialBadge}
          ${clearanceBadge}

          <button class="fp-wishlist" type="button" aria-label="Add to wishlist">
            ♡
          </button>

          ${getProductVisualHTML(product)}
        </div>

        <div class="fp-product-body">
          <div class="fp-product-meta">
            <span>${escapeHTML(product.subcategoryLabel)}</span>
            ${sizeText}
          </div>

          <h3>${escapeHTML(product.name)}</h3>
          <p>SKU: ${escapeHTML(product.sku)}</p>
        </div>

        <div class="fp-product-stock ${stockClass}">
          ${stockText}
        </div>

        <div class="fp-price-block">
          <div class="fp-price-from">
            <span>From</span>
            <strong>$${Number(product.priceFrom).toFixed(2)}</strong>
            <em>ex GST</em>
          </div>

          <div class="fp-price-tiers">
            ${tiers}
          </div>
        </div>

        <div class="fp-product-actions">
          <div class="fp-qty-control">
            <button type="button" aria-label="Decrease quantity">−</button>
            <input type="number" value="1" min="1" aria-label="Quantity" />
            <button type="button" aria-label="Increase quantity">+</button>
          </div>

          <button
            class="fp-product-add"
            type="button"
            data-product-id="${product.id}"
            ${product.inStock ? "" : "disabled"}
          >
            ADD
          </button>
        </div>

        <button
          class="fp-add-list"
          type="button"
          data-product-id="${product.id}"
        >
          + Add to List
        </button>
      </article>
    `;
  },
};

/* =====================================================
  Backwards-compatible global helpers
  Used by main.js product-detail related products for now.
===================================================== */

window.initProductsPage = function () {
  return window.ForgeProducts.initProductsPage();
};

window.bindProductCardActions = function () {
  return window.ForgeProducts.bindProductCardActions();
};

window.createLoggedInProductCard = function (product) {
  return window.ForgeProducts.createLoggedInProductCard(product);
};

window.createLoggedOutProductCard = function (product) {
  return window.ForgeProducts.createLoggedOutProductCard(product);
};