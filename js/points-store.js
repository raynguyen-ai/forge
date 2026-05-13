/* =====================================================
  FORGE POINTS STORE MODULE
  Dynamic points store account summary + access control
===================================================== */

window.ForgePointsStore = {
  initPointsStorePage() {
    const page = document.querySelector(".ps-page");
    if (!page) return;

    const user = ForgeAuth.getCurrentUser();

    if (!user) {
      window.history.replaceState({}, "", "/login?redirect=/points-store");
      window.ForgeApp?.loadPage?.();
      return;
    }

    const loyalty = ForgeLoyalty.getCurrentUserLoyalty();

    if (!loyalty.joined) {
      this.renderLockedState(user);
      return;
    }

    this.renderJoinedState(user, loyalty);
  },

  renderLockedState(user) {
    const wrapper = document.querySelector(".ps-wrapper");
    if (!wrapper) return;

    const firstName = user.firstName || "mate";

    wrapper.innerHTML = `
      <section class="ps-locked-state">
        <div class="ps-locked-card">
          <div class="ps-locked-badge">Forge Plumbers Points</div>

          <h1>Join Plumbers Points to access the Rewards Store.</h1>

          <p>
            Hey ${this.escapeHTML(
              firstName
            )}, the Points Store is available to Forge Plumbers Points members.
            Join for free to start earning points on every order and redeem them
            for checkout discounts or selected rewards.
          </p>

          <div class="ps-locked-benefits">
            <div>
              <strong>1 point</strong>
              <span>for every $1 ex GST spent</span>
            </div>

            <div>
              <strong>100 pts</strong>
              <span>= $1 checkout value</span>
            </div>

            <div>
              <strong>Free</strong>
              <span>to join through your Forge account</span>
            </div>
          </div>

          <div class="ps-locked-actions">
            <button type="button" class="ps-btn" id="pointsStoreJoinButton">
              Join Plumbers Points
            </button>

            <a href="/plumbers-points" class="ps-outline-btn" data-link>
              How It Works
            </a>
          </div>

          <p class="ps-locked-terms">
            By joining, you agree to the Forge Plumbers Points Program terms.
          </p>
        </div>
      </section>
    `;

    const joinButton = document.querySelector("#pointsStoreJoinButton");

    joinButton?.addEventListener("click", () => {
      const result = ForgeLoyalty.joinProgram();

      if (!result.success) {
        window.history.replaceState({}, "", "/login?redirect=/points-store");
        window.ForgeApp?.loadPage?.();
        return;
      }

      window.ForgeApp?.loadPage?.();
    });
  },

  renderJoinedState(user, loyalty) {
    const yearlySpend = Number(loyalty.yearlySpend || 0);
    const availablePoints = Number(loyalty.availablePoints || 0);
    const pointsValue = ForgeLoyalty.calculatePointsValue(availablePoints);

    const currentTier = ForgeLoyalty.getTier(yearlySpend);
    const nextTier = ForgeLoyalty.getNextTier(yearlySpend);

    const spendMore = nextTier
      ? Math.max(nextTier.threshold - yearlySpend, 0)
      : 0;

    const progressPercent = nextTier
      ? Math.min((yearlySpend / nextTier.threshold) * 100, 100)
      : 100;

    const businessName =
      user.businessName ||
      `${user.firstName || "Your"} ${user.lastName || "Business"}`.trim();

    this.setText(
      "#pointsStoreHeroBalance",
      `${availablePoints.toLocaleString()} pts`
    );

    this.setText(
      "#pointsStoreHeroValue",
      `Worth ${this.formatMoney(pointsValue)} in checkout value`
    );

    this.setText(
      "#pointsStoreHeroStatus",
      `${currentTier.icon} ${currentTier.name}`
    );

    this.setText(
      "#pointsStoreHeroNextTier",
      nextTier ? nextTier.name : "Top tier"
    );

    this.setText("#pointsStoreBusinessName", businessName);

    this.setText(
      "#pointsStoreMemberSince",
      `${currentTier.name} Member since 15 Jan 2026`
    );

    this.setText(
      "#pointsStoreCurrentStatus",
      `${currentTier.icon} ${currentTier.name}`
    );

    this.setText(
      "#pointsStoreAvailablePoints",
      `${availablePoints.toLocaleString()} pts`
    );

    this.setText(
      "#pointsStoreAvailableValue",
      `= ${this.formatMoney(pointsValue)} value`
    );

    this.setText(
      "#pointsStoreSpendLabel",
      nextTier ? `Spend to reach ${nextTier.name}` : "Highest tier reached"
    );

    this.setText(
      "#pointsStoreSpendMore",
      nextTier ? this.formatMoney(spendMore) : "Legend"
    );

    this.setText(
      "#pointsStoreSpendCurrent",
      nextTier
        ? `Current yearly spend: ${this.formatMoney(
            yearlySpend
          )} / ${this.formatMoney(nextTier.threshold)}`
        : `Current yearly spend: ${this.formatMoney(yearlySpend)}`
    );

    this.setText(
      "#pointsStoreProgressTitle",
      nextTier ? `Progress to ${nextTier.name}` : "Legend status reached"
    );

    this.setText(
      "#pointsStoreProgressPercent",
      `${Math.round(progressPercent)}%`
    );

    this.setText(
      "#pointsStoreProgressStart",
      `${currentTier.name} ${this.formatMoney(currentTier.threshold)}`
    );

    this.setText(
      "#pointsStoreProgressEnd",
      nextTier
        ? `${nextTier.name} ${this.formatMoney(nextTier.threshold)}`
        : "Top tier"
    );

    const progressBar = document.querySelector("#pointsStoreProgressBar");
    if (progressBar) progressBar.style.width = `${progressPercent}%`;

    this.setText(
      "#pointsStoreProgressAlert",
      nextTier
        ? `⏰ Spend ${this.formatMoney(
            spendMore
          )} before 15 Jan 2027 to reach ${nextTier.name} status.`
        : "You’ve reached the highest Forge Plumbers Points status."
    );
  },

  setText(selector, value) {
    const el = document.querySelector(selector);
    if (el) el.textContent = value;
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