/* =====================================================
  FORGE PLUMBERS POINTS PAGE MODULE
  Dynamic join / member state + accordions
===================================================== */

window.ForgePlumbersPoints = {
    initPlumbersPointsPage() {
      const page = document.querySelector(".pp-page");
      if (!page) return;
  
      this.renderJoinState();
      this.bindJoinButton();
      this.bindPromoJoinLink();
      this.bindAccordions();
    },
  
    renderJoinState() {
      const user = ForgeAuth.getCurrentUser();
      const loyalty = ForgeLoyalty.getCurrentUserLoyalty();
  
      const joinWrap = document.querySelector("#ppOptinWrap");
      const memberWrap = document.querySelector("#ppMemberWrap");
      const joinButton = document.querySelector("#ppJoinButton");
      const heroButton = document.querySelector("#ppScrollButton");
      const memberTitle = document.querySelector("#ppMemberTitle");
      const memberSummary = document.querySelector("#ppMemberSummary");
  
      if (!joinWrap || !memberWrap || !joinButton) return;
  
      if (!user) {
        joinWrap.style.display = "block";
        memberWrap.style.display = "none";
  
        joinButton.textContent = "CREATE ACCOUNT & JOIN";
        joinButton.setAttribute("href", "/signup?redirect=/plumbers-points");
        joinButton.setAttribute("data-link", "");
  
        if (heroButton) {
          heroButton.textContent = "CREATE ACCOUNT & JOIN";
        }
  
        return;
      }
  
      if (!loyalty.joined) {
        joinWrap.style.display = "block";
        memberWrap.style.display = "none";
  
        joinButton.textContent = "JOIN PLUMBERS POINTS";
        joinButton.setAttribute("href", "#");
        joinButton.removeAttribute("data-link");
  
        if (heroButton) {
          heroButton.textContent = "JOIN PLUMBERS POINTS";
        }
  
        return;
      }
  
      const yearlySpend = Number(loyalty.yearlySpend || 0);
      const availablePoints = Number(loyalty.availablePoints || 0);
      const pointsValue = ForgeLoyalty.calculatePointsValue(availablePoints);
      const currentTier = ForgeLoyalty.getTier(yearlySpend);
  
      joinWrap.style.display = "none";
      memberWrap.style.display = "block";
  
      if (heroButton) {
        heroButton.textContent = "VIEW MY POINTS";
      }
  
      if (memberTitle) {
        memberTitle.textContent = "You’re already in.";
      }
  
      if (memberSummary) {
        memberSummary.textContent = `You have ${availablePoints.toLocaleString()} pts worth ${this.formatMoney(
          pointsValue
        )}. Current status: ${currentTier.icon} ${currentTier.name}.`;
      }
    },
  
    bindJoinButton() {
      const joinButton = document.querySelector("#ppJoinButton");
      if (!joinButton || joinButton.dataset.bound === "true") return;
  
      joinButton.dataset.bound = "true";
  
      joinButton.addEventListener("click", (event) => {
        const user = ForgeAuth.getCurrentUser();
  
        if (!user) {
          return;
        }
  
        event.preventDefault();
  
        const result = ForgeLoyalty.joinProgram();
  
        if (!result.success) {
          window.history.pushState({}, "", "/login?redirect=/plumbers-points");
          window.ForgeApp?.loadPage?.();
          return;
        }
  
        this.renderJoinState();
        updateAuthLinks();
  
        const memberWrap = document.querySelector("#ppMemberWrap");
        if (memberWrap) {
          memberWrap.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        }
      });
    },
  
    bindPromoJoinLink() {
      const promoLink = document.querySelector("#ppPromoJoinLink");
      if (!promoLink || promoLink.dataset.bound === "true") return;
  
      promoLink.dataset.bound = "true";
  
      promoLink.addEventListener("click", (event) => {
        event.preventDefault();
  
        const joinSection = document.querySelector("#ppJoinSection");
        if (joinSection) {
          joinSection.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }
      });
    },
  
    bindAccordions() {
      document.querySelectorAll(".pp-accordion-btn").forEach((button) => {
        if (button.dataset.bound === "true") return;
        button.dataset.bound = "true";
  
        button.addEventListener("click", () => {
          const targetId = button.dataset.target;
          const panel = document.getElementById(targetId);
          if (!panel) return;
  
          button.classList.toggle("active");
          panel.classList.toggle("open");
        });
      });
  
      document.querySelectorAll(".pp-sub-btn").forEach((button) => {
        if (button.dataset.bound === "true") return;
        button.dataset.bound = "true";
  
        button.addEventListener("click", () => {
          const targetId = button.dataset.target;
          const answer = document.getElementById(targetId);
          if (!answer) return;
  
          button.classList.toggle("active");
          answer.classList.toggle("open");
        });
      });
    },
  
    formatMoney(value) {
      return `$${Number(value || 0).toFixed(2)}`;
    },
  };
  
  /* Backwards-compatible global wrapper for main.js during migration */
  window.initPlumbersPointsPage = function () {
    return window.ForgePlumbersPoints.initPlumbersPointsPage();
  };