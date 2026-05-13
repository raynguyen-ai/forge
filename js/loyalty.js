/* =====================================================
  FORGE LOYALTY
  Forge Plumbers Points logic
===================================================== */

window.ForgeLoyalty = {
  getTier(yearlySpend = 0) {
    if (yearlySpend >= 30000) {
      return { name: "Legend", icon: "🏆", threshold: 30000 };
    }

    if (yearlySpend >= 10000) {
      return { name: "Master", icon: "🥈", threshold: 10000 };
    }

    if (yearlySpend >= 2500) {
      return { name: "Apprentice", icon: "🥉", threshold: 2500 };
    }

    return { name: "None", icon: "—", threshold: 0 };
  },

  getNextTier(yearlySpend = 0) {
    if (yearlySpend < 2500) {
      return { name: "Apprentice", icon: "🥉", threshold: 2500 };
    }

    if (yearlySpend < 10000) {
      return { name: "Master", icon: "🥈", threshold: 10000 };
    }

    if (yearlySpend < 30000) {
      return { name: "Legend", icon: "🏆", threshold: 30000 };
    }

    return null;
  },

  calculateEarnedPoints(orderTotal) {
    return Math.floor(Number(orderTotal || 0));
  },

  calculatePointsValue(points) {
    return Number(points || 0) / 100;
  },

  calculateDiscount(pointsToRedeem, availablePoints) {
    const redeemable = Math.min(
      Number(pointsToRedeem || 0),
      Number(availablePoints || 0)
    );

    return Math.floor(redeemable / 100);
  },

  getCurrentUserLoyalty() {
    const user = ForgeAuth.getCurrentUser();

    if (!user || !user.loyalty || !user.loyalty.joined) {
      return {
        joined: false,
        yearlySpend: 0,
        availablePoints: 0,
        lifetimePoints: 0,
      };
    }

    return {
      joined: true,
      yearlySpend: Number(user.loyalty.yearlySpend || 0),
      availablePoints: Number(user.loyalty.availablePoints || 0),
      lifetimePoints: Number(user.loyalty.lifetimePoints || 0),
      joinedAt: user.loyalty.joinedAt || null,
    };
  },

  joinProgram() {
    const user = ForgeAuth.getCurrentUser();

    if (!user) {
      return {
        success: false,
        reason: "not_logged_in",
        message: "Please log in or create an account to join.",
      };
    }

    const users = ForgeAuth.getUsers();
    const index = users.findIndex((item) => item.id === user.id);

    if (index < 0) {
      return {
        success: false,
        reason: "user_not_found",
        message: "User account could not be found.",
      };
    }

    const existingLoyalty = users[index].loyalty || {};

    users[index] = {
      ...users[index],
      loyalty: {
        joined: true,
        yearlySpend: Number(existingLoyalty.yearlySpend || 0),
        availablePoints: Number(existingLoyalty.availablePoints || 0),
        lifetimePoints: Number(existingLoyalty.lifetimePoints || 0),
        joinedAt: existingLoyalty.joinedAt || new Date().toISOString(),
      },
    };

    ForgeAuth.saveUsers(users);

    return {
      success: true,
      loyalty: users[index].loyalty,
    };
  },

  isJoined() {
    return this.getCurrentUserLoyalty().joined === true;
  },
};