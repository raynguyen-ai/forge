/* =====================================================
  FORGE LOGIN MODULE
  Login page logic
===================================================== */

window.ForgeLogin = {
    initLoginPage() {
      const loginForm = document.querySelector("#loginForm");
      if (!loginForm) return;
  
      const emailInput = document.querySelector("#loginEmail");
      const passwordInput = document.querySelector("#loginPassword");
      const errorBox = document.querySelector("#loginError");
      const demoLoginButton = document.querySelector("#demoLoginButton");
  
      function showLoginError(message) {
        if (!errorBox) return;
  
        errorBox.textContent = message;
        errorBox.classList.add("show");
      }
  
      function clearLoginError() {
        if (!errorBox) return;
  
        errorBox.textContent = "";
        errorBox.classList.remove("show");
      }
  
      function getRedirectPath() {
        const params = new URLSearchParams(window.location.search);
        return params.get("redirect") || "/account";
      }
  
      function completeLogin(email, password) {
        clearLoginError();
  
        if (!email || !password) {
          showLoginError("Please enter your email and password.");
          return;
        }
  
        const result = ForgeAuth.login(email, password);
  
        if (!result.success) {
          showLoginError(result.message || "Login failed. Please try again.");
          return;
        }
  
        updateAuthLinks();
        ForgeCart.updateCartCount();
  
        const redirectPath = getRedirectPath();
        window.history.pushState({}, "", redirectPath);
        window.ForgeApp?.loadPage?.();
      }
  
      loginForm.addEventListener("submit", (event) => {
        event.preventDefault();
  
        completeLogin(emailInput.value.trim(), passwordInput.value);
      });
  
      demoLoginButton?.addEventListener("click", () => {
        if (emailInput) emailInput.value = "ray.n@forgeplumbing.com.au";
        if (passwordInput) passwordInput.value = "demo123";
  
        completeLogin("ray.n@forgeplumbing.com.au", "demo123");
      });
  
      emailInput?.addEventListener("input", clearLoginError);
      passwordInput?.addEventListener("input", clearLoginError);
    },
  };
  
  /* Backwards-compatible global wrapper for main.js during migration */
  window.initLoginPage = function () {
    return window.ForgeLogin.initLoginPage();
  };