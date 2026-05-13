/* =====================================================
  FORGE TEAM PROFILE MODAL
===================================================== */

window.ForgeTeam = {
  bios: {
    "Scott Selby":
      "Scott leads Forge with a focus on building a smarter, online-first trade supply model for licensed plumbers. His role is centred on strategy, growth and keeping Forge moving toward the better way.",

    "Jason Walton":
      "Jason leads the distribution team and helps keep orders, stock movement and warehouse flow running smoothly so plumbers can get what they need without the usual runaround.",

    "Luis Baccay":
      "Luis supports Forge’s business development, helping build stronger customer relationships and finding new ways for trade customers to get more value from Forge.",

    "Jonathan Cardozo":
      "Jonathan works across operations, helping the day-to-day engine of Forge run efficiently across stock, processes and internal support.",

    "Richard Perez":
      "Richard supports Forge marketing activity, helping communicate offers, product updates and brand messaging to trade customers across Australia.",

    "Cameo Selby":
      "Cameo works across customer care and procurement, helping customers get support while also assisting with the product and supply side behind the scenes.",

    "Tanner Selby":
      "Tanner works across marketing and account management, supporting trade customers while helping Forge stay connected with plumbers and their day-to-day needs.",

    "Mason Selby":
      "Mason supports customer care and relations, helping customers with enquiries, order support and practical assistance when they need it.",

    "Zhao Jie":
      "Zhao works across engineering and finance management, supporting the technical and financial systems that help Forge operate with structure and control.",

    "Jay Kanani":
      "Jay supports Forge’s software and IT systems, helping maintain the digital tools and internal systems that power the online ordering experience.",

    "Michelle Thomson":
      "Michelle supports Forge customers across Queensland and Victoria, helping plumbers with account management, product support and trade enquiries.",

    "Nadech Papernon":
      "Nadech supports warehouse operations and IT systems, helping connect the physical stock flow with the digital systems behind Forge.",

    "David Grand":
      "David supports Forge customers across New South Wales and the ACT, helping trade customers with account support, ordering and product enquiries.",

    "Sasha Jozinovic":
      "Sasha leads the finance function at Forge, supporting the commercial structure, reporting and financial discipline behind the business.",

    "Ray Nguyen":
      "Ray leads Forge’s digital direction, working across website UX, digital systems, marketing technology and the online customer experience.",
  },

  init() {
    const page = document.querySelector(".fp-team-page");
    if (!page || page.dataset.teamBound === "true") return;

    page.dataset.teamBound = "true";

    const cards = document.querySelectorAll(".fp-team-card");
    const modal = document.querySelector("#fpTeamModal");

    if (!cards.length || !modal) return;

    cards.forEach((card) => {
      card.setAttribute("tabindex", "0");
      card.setAttribute("role", "button");

      card.addEventListener("click", () => this.openModal(card));

      card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          this.openModal(card);
        }
      });
    });

    document.querySelectorAll("[data-team-modal-close]").forEach((button) => {
      button.addEventListener("click", () => this.closeModal());
    });

    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape") this.closeModal();
    });
  },

  openModal(card) {
    const modal = document.querySelector("#fpTeamModal");
    const image = card.querySelector("img");
    const name = card.querySelector("h3")?.textContent.trim() || "";
    const title =
      card.querySelector(".fp-team-card-body span")?.textContent.trim() || "";

    if (!modal || !image || !name) return;

    document.querySelector("#fpTeamModalImage").src = image.src;
    document.querySelector("#fpTeamModalImage").alt = name;
    document.querySelector("#fpTeamModalName").textContent = name;
    document.querySelector("#fpTeamModalTitle").textContent = title;
    document.querySelector("#fpTeamModalBio").textContent =
      this.bios[name] ||
      "This Forge team member helps support the better way for licensed plumbers.";

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("fp-team-modal-open");
  },

  closeModal() {
    const modal = document.querySelector("#fpTeamModal");
    if (!modal) return;

    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("fp-team-modal-open");
  },
};

document.addEventListener("DOMContentLoaded", () => {
  window.ForgeTeam.init();
});

const forgeTeamObserver = new MutationObserver(() => {
  if (document.querySelector(".fp-team-page")) {
    window.ForgeTeam.init();
  }
});

forgeTeamObserver.observe(document.documentElement, {
  childList: true,
  subtree: true,
});
