/* =====================================================
  FORGE PLUMBING AUSTRALIA
  Shared Utility Helpers
===================================================== */

function isCustomerLoggedIn() {
  return ForgeAuth?.isLoggedIn?.() || false;
}

function formatForgeMoney(value) {
  return `$${Number(value).toFixed(2)}`;
}

function getProductImages(product) {
  if (Array.isArray(product.images) && product.images.length) {
    return product.images.filter(Boolean);
  }

  if (product.image) {
    return [product.image];
  }

  return [];
}

function getProductVisualHTML(product) {
  const images = getProductImages(product);
  const primaryImage = images[0];
  const hoverImage = images[1];

  if (primaryImage) {
    return `
        <div class="fp-product-visual has-real-image ${
          hoverImage ? "has-hover-image" : ""
        }">
          <img
            class="fp-product-primary-img"
            src="${escapeHTML(primaryImage)}"
            alt="${escapeHTML(product.name || "Forge product")}"
            loading="lazy"
          />
  
          ${
            hoverImage
              ? `
                <img
                  class="fp-product-hover-img"
                  src="${escapeHTML(hoverImage)}"
                  alt="${escapeHTML(product.name || "Forge product")}"
                  loading="lazy"
                />
              `
              : ""
          }
        </div>
      `;
  }

  return `
      <div class="fp-product-visual ${escapeHTML(product.imageType || "")}">
        <span>${getProductIcon(product.imageType)}</span>
      </div>
    `;
}

function getProductImageOnlyHTML(product, imageIndex = 0) {
  const images = getProductImages(product);
  const image = images[imageIndex] || images[0];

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
}

function getProductIcon(imageType) {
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
}

function escapeHTML(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function safeCssValue(value) {
  if (window.CSS && typeof window.CSS.escape === "function") {
    return CSS.escape(value);
  }

  return String(value).replace(/"/g, '\\"');
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
