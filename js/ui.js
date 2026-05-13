/* =====================================================
  FORGE UI MODULE
  Header, mobile menu, shared UI behaviours
===================================================== */

window.ForgeUI = {
  initHeaderSearch() {
    const searchForm = document.querySelector(".fp-header-search");
    if (!searchForm || searchForm.dataset.bound === "true") return;

    searchForm.dataset.bound = "true";

    const input = searchForm.querySelector(
      'input[type="search"], input[type="text"], input'
    );

    if (!searchForm.querySelector("#headerSearchSuggestions")) {
      searchForm.insertAdjacentHTML(
        "beforeend",
        `<div class="fp-search-suggestions" id="headerSearchSuggestions"></div>`
      );
    }

    input?.addEventListener("input", async () => {
      const searchTerm = input.value.trim();

      if (!searchTerm) {
        this.hideHeaderSearchSuggestions();
        return;
      }

      try {
        await ForgeProducts.loadProductData();
        this.renderHeaderSearchSuggestions(searchTerm);
      } catch (error) {
        console.error(error);
        this.hideHeaderSearchSuggestions();
      }
    });

    input?.addEventListener("focus", async () => {
      const searchTerm = input.value.trim();

      if (!searchTerm) return;

      try {
        await ForgeProducts.loadProductData();
        this.renderHeaderSearchSuggestions(searchTerm);
      } catch (error) {
        console.error(error);
      }
    });

    searchForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const searchTerm = input?.value.trim() || "";

      this.hideHeaderSearchSuggestions();

      if (!searchTerm) {
        window.history.pushState({}, "", "/products");
        window.ForgeApp?.loadPage?.();
        return;
      }

      window.history.pushState(
        {},
        "",
        `/products?search=${encodeURIComponent(searchTerm)}`
      );

      window.ForgeApp?.loadPage?.();
    });

    searchForm.addEventListener("click", (event) => {
      const categoryItem = event.target.closest("[data-search-category]");
      const productItem = event.target.closest("[data-search-product]");

      if (categoryItem) {
        event.preventDefault();

        const categoryId = categoryItem.dataset.searchCategory;
        const subcategoryId = categoryItem.dataset.searchSubcategory;

        this.hideHeaderSearchSuggestions();

        let nextUrl = `/products?category=${encodeURIComponent(categoryId)}`;

        if (subcategoryId) {
          nextUrl += `&subcategory=${encodeURIComponent(subcategoryId)}`;
        }

        window.history.pushState({}, "", nextUrl);
        window.ForgeApp?.loadPage?.();
        return;
      }

      if (productItem) {
        event.preventDefault();

        const productId = productItem.dataset.searchProduct;

        this.hideHeaderSearchSuggestions();

        window.history.pushState(
          {},
          "",
          `/product-detail?id=${encodeURIComponent(productId)}`
        );

        window.ForgeApp?.loadPage?.();
      }
    });

    document.addEventListener("click", (event) => {
      if (!event.target.closest(".fp-header-search")) {
        this.hideHeaderSearchSuggestions();
      }
    });

    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        this.hideHeaderSearchSuggestions();
      }
    });
  },

  renderHeaderSearchSuggestions(searchTerm) {
    const suggestions = document.querySelector("#headerSearchSuggestions");
    if (!suggestions) return;

    const term = searchTerm.trim().toLowerCase();

    if (!term) {
      this.hideHeaderSearchSuggestions();
      return;
    }

    const allProducts = ForgeProducts.getAllProducts();
    const matchedCategories = this.getMatchedSearchCategories(term).slice(0, 6);

    const matchedProducts = allProducts
      .filter((product) => {
        return (
          String(product.name || "")
            .toLowerCase()
            .includes(term) ||
          String(product.sku || "")
            .toLowerCase()
            .includes(term) ||
          String(product.categoryLabel || "")
            .toLowerCase()
            .includes(term) ||
          String(product.subcategoryLabel || "")
            .toLowerCase()
            .includes(term) ||
          String(product.size || "")
            .toLowerCase()
            .includes(term)
        );
      })
      .slice(0, 8);

    if (!matchedCategories.length && !matchedProducts.length) {
      suggestions.innerHTML = `
        <div class="fp-search-empty">
          No results found for <strong>${escapeHTML(searchTerm)}</strong>
        </div>
      `;

      suggestions.classList.add("show");
      return;
    }

    const categoriesHTML = matchedCategories.length
      ? `
        <div class="fp-search-section">
          <div class="fp-search-section-title">
            <span class="blue-dot"></span>
            Categories
          </div>

          <div class="fp-search-category-row">
            ${matchedCategories
              .map((item) => {
                return `
                  <button
                    type="button"
                    class="fp-search-category-card"
                    data-search-category="${escapeHTML(item.categoryId)}"
                    data-search-subcategory="${escapeHTML(
                      item.subcategoryId || ""
                    )}"
                  >
                    <div class="fp-search-category-image">
                      ${this.getSearchCategoryVisualHTML(item)}
                    </div>

                    <span>${this.highlightSearchTerm(
                      item.name,
                      searchTerm
                    )}</span>
                  </button>
                `;
              })
              .join("")}
          </div>
        </div>
      `
      : "";

    const productsHTML = matchedProducts.length
      ? `
        <div class="fp-search-section">
          <div class="fp-search-section-title">
            <span class="green-dot"></span>
            Products
          </div>

          <div class="fp-search-product-list">
            ${matchedProducts
              .map((product) => {
                return `
                  <button
                    type="button"
                    class="fp-search-product-row"
                    data-search-product="${escapeHTML(product.id)}"
                  >
                    <div class="fp-search-product-thumb">
                      ${this.getSearchProductThumbHTML(product)}
                    </div>

                    <div>
                      <strong>${this.highlightSearchTerm(
                        product.name,
                        searchTerm
                      )}</strong>

                      <p>
                        Category: ${this.highlightSearchTerm(
                          product.subcategoryLabel ||
                            product.categoryLabel ||
                            "—",
                          searchTerm
                        )}
                      </p>

                      ${
                        isCustomerLoggedIn()
                          ? `<em class="fp-search-product-price">
                              From $${Number(product.priceFrom || 0).toFixed(
                                2
                              )} ex GST
                            </em>`
                          : ""
                      }
                    </div>
                  </button>
                `;
              })
              .join("")}
          </div>
        </div>
      `
      : "";

    suggestions.innerHTML = categoriesHTML + productsHTML;
    suggestions.classList.add("show");
  },

  getMatchedSearchCategories(term) {
    const results = [];
    const allProducts = ForgeProducts.getAllProducts();
    const allCategories = ForgeProducts.getAllCategories();

    allCategories.forEach((category) => {
      const categoryName = String(category.name || "");
      const categoryMatches = categoryName.toLowerCase().includes(term);

      if (categoryMatches) {
        const firstProduct = allProducts.find(
          (product) => product.category === category.id
        );

        results.push({
          name: categoryName,
          categoryId: category.id,
          subcategoryId: "",
          image: getProductImages(firstProduct || {})[0],
          imageType: firstProduct?.imageType || category.id,
        });
      }

      category.subcategories?.forEach((subcategory) => {
        const subcategoryName = String(subcategory.name || "");
        const subcategoryMatches = subcategoryName.toLowerCase().includes(term);

        if (!subcategoryMatches) return;

        const firstProduct = allProducts.find(
          (product) => product.subcategory === subcategory.id
        );

        results.push({
          name: subcategoryName,
          categoryId: category.id,
          subcategoryId: subcategory.id,
          image: getProductImages(firstProduct || {})[0],
          imageType: firstProduct?.imageType || category.id,
        });
      });
    });

    return results;
  },

  getSearchCategoryVisualHTML(item) {
    if (item.image) {
      return `
        <img
          src="${escapeHTML(item.image)}"
          alt="${escapeHTML(item.name)}"
          loading="lazy"
        />
      `;
    }

    return `<span>${getProductIcon(item.imageType)}</span>`;
  },

  getSearchProductThumbHTML(product) {
    const image = getProductImages(product)[0];

    if (image) {
      return `
        <img
          src="${escapeHTML(image)}"
          alt="${escapeHTML(product.name || "Forge product")}"
          loading="lazy"
        />
      `;
    }

    return `<span>${getProductIcon(product.imageType)}</span>`;
  },

  hideHeaderSearchSuggestions() {
    const suggestions = document.querySelector("#headerSearchSuggestions");
    if (!suggestions) return;

    suggestions.classList.remove("show");
    suggestions.innerHTML = "";
  },

  highlightSearchTerm(text, searchTerm) {
    const safeText = escapeHTML(text || "");
    const safeTerm = escapeHTML(searchTerm || "");

    if (!safeTerm) return safeText;

    const regex = new RegExp(`(${escapeRegExp(safeTerm)})`, "gi");

    return safeText.replace(regex, "<mark>$1</mark>");
  },

  syncHeaderSearchInput() {
    const searchInput = document.querySelector(
      '.fp-header-search input[type="search"], .fp-header-search input[type="text"], .fp-header-search input'
    );

    if (!searchInput) return;

    const params = new URLSearchParams(window.location.search);
    const searchParam = params.get("search");

    if (window.location.pathname === "/products" && searchParam) {
      searchInput.value = searchParam;
    } else {
      searchInput.value = "";
      this.hideHeaderSearchSuggestions();
    }
  },

  initMobileHeaderMenu() {
    const toggleButton = document.querySelector(".fp-mobile-menu-toggle");
    const closeButton = document.querySelector(".fp-mobile-menu-close");
    const backdrop = document.querySelector(".fp-mobile-menu-backdrop");
    const mobileMenu = document.querySelector(".fp-mobile-menu");

    if (!toggleButton || !mobileMenu) return;

    function openMenu() {
      document.body.classList.add("fp-mobile-menu-open");
    }

    function closeMenu() {
      document.body.classList.remove("fp-mobile-menu-open");
    }

    toggleButton.addEventListener("click", openMenu);
    closeButton?.addEventListener("click", closeMenu);
    backdrop?.addEventListener("click", closeMenu);

    mobileMenu.querySelectorAll("a[data-link]").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeMenu();
      }
    });
  },

  initDispatchShipDay() {
    const dayElements = document.querySelectorAll(".fp-dispatch-day");
    if (!dayElements.length) return;

    const now = new Date();
    const day = now.getDay(); // 0 Sunday, 1 Monday, ... 6 Saturday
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
      shipDayIndex = 1; // Monday
    } else if (isAfterCutoff) {
      shipDayIndex = day + 1;
    }

    const shipDay = dayNames[shipDayIndex];

    dayElements.forEach((element) => {
      element.textContent = shipDay;
    });
  },

  initStickyHeader() {
    const header = document.querySelector(".fp-site-header");
    if (!header || header.dataset.stickyBound === "true") return;

    header.dataset.stickyBound = "true";

    const spacer = document.querySelector("#fpHeaderSpacer");
    if (spacer) spacer.remove();

    function updateStickyHeader() {
      const isDesktop = window.innerWidth > 768;
      const scrollY = window.scrollY || window.pageYOffset;

      header.classList.remove("fp-header-is-fixed", "fp-header-is-visible");

      if (!isDesktop) {
        header.classList.remove("fp-header-is-sticky");
        return;
      }

      header.classList.toggle("fp-header-is-sticky", scrollY > 10);
    }

    updateStickyHeader();

    window.addEventListener("scroll", updateStickyHeader, { passive: true });
    window.addEventListener("resize", updateStickyHeader);
  },

  initCountUpStats() {
    const counters = document.querySelectorAll(".fp-count-up");
    if (!counters.length) return;

    function formatNumber(value, decimals) {
      if (decimals > 0) {
        return value.toFixed(decimals);
      }

      return Math.floor(value).toLocaleString("en-AU");
    }

    function runCounter(counter) {
      if (counter.dataset.counted === "true") return;

      counter.dataset.counted = "true";

      const target = Number(counter.dataset.count || 0);
      const prefix = counter.dataset.prefix || "";
      const suffix = counter.dataset.suffix || "";
      const decimals = Number(counter.dataset.decimals || 0);
      const duration = 1400;
      const startTime = performance.now();

      function tick(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = target * eased;

        counter.textContent = `${prefix}${formatNumber(
          current,
          decimals
        )}${suffix}`;

        if (progress < 1) {
          requestAnimationFrame(tick);
        } else {
          counter.textContent = `${prefix}${formatNumber(
            target,
            decimals
          )}${suffix}`;
        }
      }

      requestAnimationFrame(tick);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            runCounter(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.35,
      }
    );

    counters.forEach((counter) => observer.observe(counter));
  },

  initSmoothScrollButtons() {
    document.querySelectorAll("[data-scroll-target]").forEach((button) => {
      if (button.dataset.bound === "true") return;

      button.dataset.bound = "true";

      button.addEventListener("click", () => {
        const targetId = button.dataset.scrollTarget;
        const target = document.getElementById(targetId);

        if (!target) return;

        const headerOffset =
          document.querySelector("#site-header")?.offsetHeight || 0;

        const targetTop =
          target.getBoundingClientRect().top +
          window.scrollY -
          headerOffset -
          18;

        window.scrollTo({
          top: Math.max(targetTop, 0),
          behavior: "smooth",
        });
      });
    });
  },

  initPasswordToggles() {
    document.querySelectorAll("[data-password-toggle]").forEach((button) => {
      if (button.dataset.bound === "true") return;

      button.dataset.bound = "true";

      button.addEventListener("click", () => {
        const inputId = button.dataset.passwordToggle;
        const input = document.getElementById(inputId);

        if (!input) return;

        const isHidden = input.type === "password";

        input.type = isHidden ? "text" : "password";

        button.classList.toggle("is-visible", isHidden);
        button.setAttribute(
          "aria-label",
          isHidden ? "Hide password" : "Show password"
        );
      });
    });
  },

  updateAuthLinks() {
    const user = ForgeAuth.getCurrentUser();
    const isLoggedIn = Boolean(user);

    function getInitials(currentUser) {
      if (!currentUser) return "";

      const firstName = String(currentUser.firstName || "").trim();
      const lastName = String(currentUser.lastName || "").trim();
      const businessName = String(currentUser.businessName || "").trim();
      const email = String(currentUser.email || "").trim();

      if (firstName || lastName) {
        const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`
          .trim()
          .toUpperCase();

        return initials || "A";
      }

      if (businessName) {
        const initials = businessName
          .split(" ")
          .filter(Boolean)
          .slice(0, 2)
          .map((word) => word.charAt(0))
          .join("")
          .toUpperCase();

        return initials || "A";
      }

      return email.charAt(0).toUpperCase() || "A";
    }

    function formatPoints(value) {
      return Number(value || 0).toLocaleString("en-AU");
    }

    document
      .querySelectorAll('.fp-header-icon[aria-label="Account"]')
      .forEach((link) => {
        link.setAttribute("href", isLoggedIn ? "/account" : "/login");

        if (!isLoggedIn) {
          link.classList.remove("fp-header-account-pill");
          link.innerHTML = `<i class="dri dri-user"></i>`;
          return;
        }

        const initials = getInitials(user);
        const loyalty = user.loyalty || {};
        const hasJoinedPoints = Boolean(loyalty.joined);
        const availablePoints = Number(loyalty.availablePoints || 0);

        link.classList.add("fp-header-account-pill");

        link.innerHTML = `
          <span class="fp-header-account-initial">${escapeHTML(initials)}</span>
          ${
            hasJoinedPoints
              ? `<span class="fp-header-points-balance">${formatPoints(
                  availablePoints
                )} points</span>`
              : ""
          }
        `;
      });

    document.querySelectorAll(".fp-mobile-menu-footer a").forEach((link) => {
      const text = link.textContent.toLowerCase();

      if (text.includes("my account")) {
        link.setAttribute("href", isLoggedIn ? "/account" : "/login");

        if (!isLoggedIn) {
          link.innerHTML = "👤 My Account";
          return;
        }

        const initials = getInitials(user);
        const loyalty = user.loyalty || {};
        const hasJoinedPoints = Boolean(loyalty.joined);
        const availablePoints = Number(loyalty.availablePoints || 0);

        link.innerHTML = hasJoinedPoints
          ? `👤 My Account <span>${escapeHTML(initials)} · ${formatPoints(
              availablePoints
            )} pts</span>`
          : `👤 My Account <span>${escapeHTML(initials)}</span>`;
      }
    });
  },
};

/* Backwards-compatible global wrappers for main.js during migration */
window.initHeaderSearch = function () {
  return window.ForgeUI.initHeaderSearch();
};

window.syncHeaderSearchInput = function () {
  return window.ForgeUI.syncHeaderSearchInput();
};

window.initMobileHeaderMenu = function () {
  return window.ForgeUI.initMobileHeaderMenu();
};

window.initDispatchShipDay = function () {
  return window.ForgeUI.initDispatchShipDay();
};

window.initStickyHeader = function () {
  return window.ForgeUI.initStickyHeader();
};

window.initCountUpStats = function () {
  return window.ForgeUI.initCountUpStats();
};

window.initSmoothScrollButtons = function () {
  return window.ForgeUI.initSmoothScrollButtons();
};

window.initPasswordToggles = function () {
  return window.ForgeUI.initPasswordToggles();
};

window.updateAuthLinks = function () {
  return window.ForgeUI.updateAuthLinks();
};
