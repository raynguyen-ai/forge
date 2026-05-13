/* =====================================================
  FORGE STORE
  Mock localStorage database for staging prototype
===================================================== */

window.ForgeStore = {
  keys: {
    users: "forgeUsers",
    currentUserId: "forgeCurrentUserId",
    cart: "forgeCart",
    orders: "forgeOrders",
    checkout: "forgeCheckout",
  },

  get(key, fallback = null) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      console.error("ForgeStore get error:", error);
      return fallback;
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error("ForgeStore set error:", error);
      return false;
    }
  },

  remove(key) {
    localStorage.removeItem(key);
  },

  seedDemoData() {
    const users = this.get(this.keys.users, []);

    if (users.length > 0) return;

    const demoUser = {
      id: "user_demo_001",
      firstName: "Ray",
      lastName: "Nguyen",
      businessName: "John Smith Plumbing",
      email: "ray.n@forgeplumbing.com.au",
      phone: "1300 120 100",
      licenceNumber: "123456",
      password: "demo123",
      address: {
        street: "46 Ventnor Ave",
        suburb: "Perth",
        state: "WA",
        postcode: "6005",
        country: "Australia",
      },
      loyalty: {
        joined: true,
        yearlySpend: 14230,
        availablePoints: 3450,
        lifetimePoints: 8200,
      },
    };

    this.set(this.keys.users, [demoUser]);
    this.set(this.keys.cart, []);
    this.set(this.keys.orders, []);
  },

  resetDemoData() {
    Object.values(this.keys).forEach((key) => this.remove(key));
    this.seedDemoData();
  },
};
