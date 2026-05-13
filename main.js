/* =====================================================
  FORGE PLUMBING AUSTRALIA
  Main JS - cleaned routing and page initialisation
===================================================== */

console.log("FORGE MAIN.JS IS RUNNING");

/* ===================== ROUTES ===================== */

const routes = {
  "/": "/home.html",
  "/home": "/home.html",
  "/products": "/pages/products.html",
  "/product-detail": "/pages/product-detail.html",
  "/login": "/pages/login.html",
  "/signup": "/pages/signup.html",
  "/cart": "/pages/cart.html",
  "/checkout": "/pages/cart.html",
  "/extra_info": "/pages/cart.html",
  "/payment": "/pages/cart.html",
  "/plumbers-points": "/pages/plumbers-points.html",
  "/points-store": "/pages/points-store.html",
  "/refer-a-mate": "/pages/refer-a-mate.html",
  "/account": "/pages/account.html",
  "/account-details": "/pages/account-details.html",
  "/saved-lists": "/pages/saved-lists.html",
  "/order-detail": "/pages/order-detail.html",
  "/about": "/pages/about.html",
  "/about-us": "/pages/about.html",
  "/team": "/pages/team.html",
  "/blog": "/pages/blog.html",
  "/blog-detail": "/pages/blog-detail.html",
  "/blog-admin": "/pages/blog-admin.html",
  "/contact": "/pages/contact.html",
  "/returns": "/pages/returns.html",
  "/privacy": "/pages/privacy.html",
  "/warranty": "/pages/warranty.html",
  "/faq": "/pages/faq.html",
};

/* ===================== GLOBAL STATE ===================== */

let heroCarouselTimer = null;
let moreSliderTimer = null;

/* ===================== LOAD HTML FILES ===================== */

async function loadHTML(targetSelector, filePath) {
  const target = document.querySelector(targetSelector);
  if (!target) return console.error(`Target not found: ${targetSelector}`);

  try {
    const response = await fetch(filePath);
    if (!response.ok) throw new Error(`Could not load ${filePath}`);

    target.innerHTML = await response.text();
    console.log(`Loaded: ${filePath}`);
  } catch (error) {
    console.error(error);
    target.innerHTML = `
      <section style="padding:40px;background:#fff3f3;color:#b00020;">
        <h2>Could not load ${escapeHTML(filePath)}</h2>
        <p>Check that the file exists at the expected path.</p>
      </section>
    `;
  }
}

/* ===================== PAGE LOADER ===================== */

async function loadPage() {
  const path = window.location.pathname;

  /* Protect logged-in pages */
  if (!ForgeAuth.requireLogin(path)) {
    await loadHTML("#app", "/pages/login.html");
    initLoginPage();
    initPasswordToggles();
    updateAuthLinks();
    syncHeaderSearchInput();
    window.scrollTo(0, 0);
    return;
  }

  const pagePath = routes[path] || routes["/"];

  clearPageTimers();

  console.log("Current path:", path);
  console.log("Loading page:", pagePath);

  await loadHTML("#app", pagePath);
  window.scrollTo(0, 0);
  initCountUpStats();

  if (path === "/" || path === "/home") {
    initHeroCarousel();
    initMoreFromForgeSlider();
  }

  if (path === "/products") {
    await ForgeProducts.initProductsPage();
  }

  if (path === "/product-detail") {
    await ForgeProductDetail.initProductDetailPage();
  }

  if (path === "/signup") {
    initSignupPage();
  }

  if (path === "/login") {
    initLoginPage();
  }

  if (path === "/account") {
    ForgeAccount.initAccountPage();
  }

  if (path === "/account-details") {
    ForgeAccount.initAccountDetailsPage();
  }

  if (path === "/saved-lists") {
    ForgeSavedLists.initSavedListsPage();
  }

  if (path === "/order-detail") {
    ForgeAccount.initOrderDetailPage();
  }

  if (["/cart", "/checkout", "/extra_info", "/payment"].includes(path)) {
    initCheckoutFlow();
  }

  if (path === "/plumbers-points") {
    initPlumbersPointsPage();
  }

  if (path === "/points-store") {
    ForgePointsStore.initPointsStorePage();
  }

  if (path === "/blog" || path === "/blog-detail") {
    window.ForgeBlog?.init?.();
  }

  if (path === "/blog-admin") {
    window.ForgeBlogAdmin?.init?.();
  }

  if (path === "/team") {
    window.ForgeTeam?.init?.();
  }

  initPasswordToggles();
  initSmoothScrollButtons();
  updateAuthLinks();
  syncHeaderSearchInput();
  ForgeCart.updateCartCount();
}

function clearPageTimers() {
  if (heroCarouselTimer) clearInterval(heroCarouselTimer);
  if (moreSliderTimer) clearInterval(moreSliderTimer);

  heroCarouselTimer = null;
  moreSliderTimer = null;
}

/* ===================== INTERNAL LINK HANDLER ===================== */

function initInternalLinks() {
  document.body.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-link]");
    if (!link) return;

    const href = link.getAttribute("href");

    if (
      !href ||
      href.startsWith("http") ||
      href.startsWith("mailto:") ||
      href.startsWith("tel:") ||
      href.startsWith("#")
    ) {
      return;
    }

    event.preventDefault();
    window.history.pushState({}, "", href);
    loadPage();
  });
}

/* ===================== HERO CAROUSEL ===================== */

function initHeroCarousel() {
  const track = document.querySelector("#carouselTrack");
  const slides = document.querySelectorAll(".fp-slide");
  const dots = document.querySelectorAll(".fp-dot");
  const prevBtn = document.querySelector("#prevBtn");
  const nextBtn = document.querySelector("#nextBtn");

  if (!track || slides.length === 0) return;

  let currentSlide = 0;
  const totalSlides = slides.length;

  function goToSlide(index) {
    currentSlide = (index + totalSlides) % totalSlides;
    track.style.transform = `translateX(-${currentSlide * 100}%)`;

    dots.forEach((dot, dotIndex) => {
      dot.classList.toggle("active", dotIndex === currentSlide);
    });
  }

  function nextSlide() {
    goToSlide(currentSlide + 1);
  }

  function resetTimer() {
    if (heroCarouselTimer) clearInterval(heroCarouselTimer);
    heroCarouselTimer = setInterval(nextSlide, 5000);
  }

  nextBtn?.addEventListener("click", () => {
    nextSlide();
    resetTimer();
  });

  prevBtn?.addEventListener("click", () => {
    goToSlide(currentSlide - 1);
    resetTimer();
  });

  dots.forEach((dot, index) => {
    dot.addEventListener("click", () => {
      goToSlide(index);
      resetTimer();
    });
  });

  goToSlide(0);
  resetTimer();
}

/* ===================== MORE FROM FORGE SLIDER ===================== */

function initMoreFromForgeSlider() {
  const morePages = document.getElementById("morePages");
  const morePagination = document.getElementById("morePagination");

  if (!morePages) return;

  const pageCount = morePages.querySelectorAll(".fp-more-page").length;
  if (pageCount <= 1) return;

  let currentPage = 0;
  let isDragging = false;
  let dragStartX = 0;
  let touchStartX = 0;

  function goToPage(pageNumber) {
    currentPage = ((pageNumber % pageCount) + pageCount) % pageCount;
    morePages.style.transform = `translateX(-${currentPage * 100}%)`;

    morePagination?.querySelectorAll(".fp-more-dash").forEach((dash, index) => {
      dash.classList.toggle("active", index === currentPage);
    });
  }

  function stopMoreAuto() {
    if (moreSliderTimer) clearInterval(moreSliderTimer);
    moreSliderTimer = null;
  }

  function startMoreAuto() {
    stopMoreAuto();
    moreSliderTimer = setInterval(() => goToPage(currentPage + 1), 5000);
  }

  if (morePagination) {
    morePagination.innerHTML = "";

    for (let index = 0; index < pageCount; index++) {
      const dash = document.createElement("button");
      dash.className = `fp-more-dash${index === 0 ? " active" : ""}`;
      dash.type = "button";
      dash.setAttribute("aria-label", `More from Forge page ${index + 1}`);
      dash.addEventListener("click", () => {
        stopMoreAuto();
        goToPage(index);
        startMoreAuto();
      });
      morePagination.appendChild(dash);
    }
  }

  morePages.addEventListener("mousedown", (event) => {
    isDragging = true;
    dragStartX = event.pageX;
    morePages.classList.add("dragging");
    stopMoreAuto();
    event.preventDefault();
  });

  window.addEventListener("mouseup", (event) => {
    if (!isDragging) return;

    isDragging = false;
    morePages.classList.remove("dragging");

    const diff = dragStartX - event.pageX;
    if (Math.abs(diff) > 60) goToPage(currentPage + (diff > 0 ? 1 : -1));
    startMoreAuto();
  });

  morePages.addEventListener("mousemove", (event) => {
    if (isDragging) event.preventDefault();
  });

  morePages.addEventListener(
    "touchstart",
    (event) => {
      touchStartX = event.touches[0].clientX;
      stopMoreAuto();
    },
    { passive: true }
  );

  morePages.addEventListener(
    "touchend",
    (event) => {
      const diff = touchStartX - event.changedTouches[0].clientX;
      if (Math.abs(diff) > 50) goToPage(currentPage + (diff > 0 ? 1 : -1));
      startMoreAuto();
    },
    { passive: true }
  );

  goToPage(0);
  startMoreAuto();
}

/* ===================== INIT SITE ===================== */

window.ForgeApp = {
  loadPage,
};

window.addEventListener("popstate", loadPage);

async function initSite() {
  await loadHTML("#site-header", "/header.html");
  initDispatchShipDay();
  initStickyHeader();
  initMobileHeaderMenu();
  initHeaderSearch();
  syncHeaderSearchInput();
  updateAuthLinks();

  await loadPage();
  await loadHTML("#site-footer", "/footer.html");

  initInternalLinks();
  ForgeCart.updateCartCount();
}

ForgeStore.seedDemoData();
initSite();
