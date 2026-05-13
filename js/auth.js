/* =====================================================
  FORGE AUTH
  Mock login / signup / session logic
===================================================== */

window.ForgeAuth = {
  getUsers() {
    return ForgeStore.get(ForgeStore.keys.users, []);
  },

  saveUsers(users) {
    ForgeStore.set(ForgeStore.keys.users, users);
  },

  getCurrentUserId() {
    return ForgeStore.get(ForgeStore.keys.currentUserId, null);
  },

  getCurrentUser() {
    const currentUserId = this.getCurrentUserId();
    if (!currentUserId) return null;

    return this.getUsers().find((user) => user.id === currentUserId) || null;
  },

  isLoggedIn() {
    return Boolean(this.getCurrentUser());
  },

  login(email, password) {
    const users = this.getUsers();

    const user = users.find(
      (item) =>
        item.email.toLowerCase() === String(email).toLowerCase() &&
        item.password === password
    );

    if (!user) {
      return {
        success: false,
        message: "Email or password is incorrect.",
      };
    }

    ForgeStore.set(ForgeStore.keys.currentUserId, user.id);

    return {
      success: true,
      user,
    };
  },

  logout() {
    ForgeStore.remove(ForgeStore.keys.currentUserId);
  },

  createUser(userData) {
    const users = this.getUsers();
    const email = String(userData.email || "").toLowerCase();
    const joinLoyalty = Boolean(userData.joinLoyalty);

    const existingUser = users.find(
      (user) => user.email.toLowerCase() === email
    );

    if (existingUser) {
      return {
        success: false,
        message: "An account with this email already exists.",
      };
    }

    const newUser = {
      id: `user_${Date.now()}`,
      firstName: userData.firstName || "",
      lastName: userData.lastName || "",
      businessName: userData.businessName || "",
      email,
      phone: userData.phone || "",
      licenceNumber: userData.licenceNumber || "",
      password: userData.password || "",
      address: userData.address || null,
      loyalty: {
        joined: joinLoyalty,
        yearlySpend: 0,
        availablePoints: 0,
        lifetimePoints: 0,
        joinedAt: joinLoyalty ? new Date().toISOString() : null,
      },
    };

    users.push(newUser);
    this.saveUsers(users);
    ForgeStore.set(ForgeStore.keys.currentUserId, newUser.id);

    return {
      success: true,
      user: newUser,
    };
  },

  requireLogin(path) {
    const protectedPaths = [
      "/account",
      "/account-details",
      "/saved-lists",
      "/cart",
      "/checkout",
      "/extra_info",
      "/payment",
    ];

    if (!protectedPaths.includes(path)) return true;

    if (this.isLoggedIn()) return true;

    const redirectUrl = `/login?redirect=${encodeURIComponent(path)}`;
    window.history.replaceState({}, "", redirectUrl);

    return false;
  },
};