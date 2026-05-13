/* =====================================================
  FORGE SIGNUP MODULE
  Signup multi-step form logic
===================================================== */

window.ForgeSignup = {
  setSignupStep(step) {
    ["step1", "step2", "step3"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.style.display = "none";
    });

    const activeStep = document.getElementById(`step${step}`);
    if (activeStep) activeStep.style.display = "block";

    for (let i = 1; i <= 4; i++) {
      const dot = document.getElementById(`dot${i}`);
      if (!dot) continue;

      dot.classList.remove("active", "done");

      if (i < step) {
        dot.classList.add("done");
        dot.textContent = "✓";
      } else {
        dot.textContent = i;
      }

      if (i === step) dot.classList.add("active");
    }

    for (let i = 1; i <= 3; i++) {
      const line = document.getElementById(`line${i}`);
      if (line) line.classList.toggle("done", i < step);
    }
  },

  initSignupPage() {
    const signupPage = document.querySelector(".forge-signup-flow");
    if (!signupPage) return;

    this.setSignupStep(1);

    window.goStep1 = () => this.setSignupStep(1);

    window.goStep2 = () => {
      if (this.validateSignupStep(1)) this.setSignupStep(2);
    };

    window.goStep3 = () => {
      if (this.validateSignupStep(2)) this.setSignupStep(3);
    };

    window.submitAccount = () => {
      if (!this.validateSignupStep(3)) return;

      const firstName = document
        .getElementById("signupFirstName")
        ?.value.trim();
      const lastName = document
        .getElementById("signupLastName")
        ?.value.trim();
      const email = document.getElementById("signupEmail")?.value.trim();
      const phone = document.getElementById("signupPhone")?.value.trim();
      const businessName = document
        .getElementById("signupBusiness")
        ?.value.trim();
      const licenceNumber = document
        .getElementById("signupLicence")
        ?.value.trim();
      const state = document.getElementById("signupState")?.value.trim();
      const password = document.getElementById("pwInput")?.value;
      const confirmPassword = document.getElementById("confirmPwInput")?.value;
      const joinLoyalty =
        document.getElementById("signupJoinLoyalty")?.checked || false;

      if (password !== confirmPassword) {
        const confirmPasswordInput = document.getElementById("confirmPwInput");
        this.setSignupFieldError(
          confirmPasswordInput,
          "Passwords do not match."
        );
        return;
      }

      const result = ForgeAuth.createUser({
        firstName,
        lastName,
        businessName,
        email,
        phone,
        licenceNumber,
        password,
        joinLoyalty,
        address: {
          street: "",
          suburb: "",
          state,
          postcode: "",
          country: "Australia",
        },
      });

      if (!result.success) {
        const emailInput = document.getElementById("signupEmail");
        this.setSignupStep(1);
        this.setSignupFieldError(
          emailInput,
          result.message || "This email is already registered."
        );
        return;
      }

      for (let i = 1; i <= 4; i++) {
        const dot = document.getElementById(`dot${i}`);
        if (!dot) continue;

        dot.classList.remove("active", "done");

        if (i < 4) {
          dot.classList.add("done");
          dot.textContent = "✓";
        } else {
          dot.textContent = i;
          dot.classList.add("active");
        }
      }

      for (let i = 1; i <= 3; i++) {
        const line = document.getElementById(`line${i}`);
        if (line) line.classList.add("done");
      }

      updateAuthLinks();
      ForgeCart.updateCartCount();

      const step3Form = document.getElementById("step3-form");
      const step3Success = document.getElementById("step3-success");

      if (step3Form) step3Form.style.display = "none";
      if (step3Success) step3Success.style.display = "block";

      const redirectPath = this.getSignupRedirectPath();

      const successButton = document.querySelector(".su-success-btn");
      if (successButton) {
        successButton.setAttribute("href", redirectPath);

        if (redirectPath === "/plumbers-points") {
          successButton.textContent = joinLoyalty
            ? "View My Plumbers Points →"
            : "Continue To Join Plumbers Points →";
        } else if (joinLoyalty) {
          successButton.textContent = "View My Account & Points →";
        } else {
          successButton.textContent = "Go To My Account →";
        }
      }
    };

    window.checkPw = (value) => {
      this.updatePasswordStrength(value);
    };

    signupPage.querySelectorAll("[data-required='true']").forEach((field) => {
      field.addEventListener("input", () => this.clearSignupFieldError(field));
      field.addEventListener("change", () => this.clearSignupFieldError(field));
    });
  },

  getSignupRedirectPath() {
    const params = new URLSearchParams(window.location.search);
    const redirect = params.get("redirect");

    if (!redirect) return "/account";

    if (!redirect.startsWith("/") || redirect.startsWith("//")) {
      return "/account";
    }

    return redirect;
  },

  validateSignupStep(step) {
    const stepEl = document.getElementById(`step${step}`);
    if (!stepEl) return true;

    const fields = Array.from(stepEl.querySelectorAll("[data-required='true']"));
    let isValid = true;

    fields.forEach((field) => {
      if (!this.validateSignupField(field)) isValid = false;
    });

    if (step === 1) {
      const email = document.getElementById("signupEmail");
      const phone = document.getElementById("signupPhone");

      if (
        email &&
        email.value.trim() &&
        !this.isValidEmail(email.value.trim())
      ) {
        this.setSignupFieldError(email, "Please enter a valid email address.");
        isValid = false;
      }

      if (
        phone &&
        phone.value.trim() &&
        !/^[0-9 ]+$/.test(phone.value.trim())
      ) {
        this.setSignupFieldError(
          phone,
          "Phone number can only contain numbers."
        );
        isValid = false;
      }

      if (phone && phone.value.replace(/\s/g, "").length < 8) {
        this.setSignupFieldError(phone, "Please enter a valid phone number.");
        isValid = false;
      }
    }

    if (step === 2) {
      const licence = document.getElementById("signupLicence");

      if (
        licence &&
        licence.value.trim() &&
        !/^[0-9]+$/.test(licence.value.trim())
      ) {
        this.setSignupFieldError(
          licence,
          "Plumbing licence number can only contain numbers."
        );
        isValid = false;
      }
    }

    if (step === 3) {
      const password = document.getElementById("pwInput");
      const confirmPassword = document.getElementById("confirmPwInput");

      if (
        password &&
        password.value.trim().length > 0 &&
        password.value.length < 6
      ) {
        this.setSignupFieldError(
          password,
          "Password must be at least 6 characters."
        );
        isValid = false;
      }

      if (
        password &&
        confirmPassword &&
        password.value.trim() &&
        confirmPassword.value.trim() &&
        password.value !== confirmPassword.value
      ) {
        this.setSignupFieldError(confirmPassword, "Passwords do not match.");
        isValid = false;
      }
    }

    if (!isValid) {
      const firstError = stepEl.querySelector(".has-error");
      if (firstError) {
        firstError.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }
    }

    return isValid;
  },

  validateSignupField(field) {
    const label = field.dataset.label || "This field";

    if (field.type === "checkbox") {
      if (!field.checked) {
        this.setSignupFieldError(field, `${label} is required.`);
        return false;
      }

      this.clearSignupFieldError(field);
      return true;
    }

    if (!field.value || !field.value.trim()) {
      this.setSignupFieldError(field, `${label} is required.`);
      return false;
    }

    this.clearSignupFieldError(field);
    field.classList.add("is-valid");
    return true;
  },

  setSignupFieldError(field, message) {
    const wrapper =
      field?.closest(".su-field") || field?.closest(".su-checkbox-label");
    if (!wrapper) return;

    wrapper.classList.add("has-error");
    field.classList.remove("is-valid");

    const error = wrapper.querySelector(".su-error");
    if (error) error.textContent = message;
  },

  clearSignupFieldError(field) {
    const wrapper =
      field?.closest(".su-field") || field?.closest(".su-checkbox-label");
    if (!wrapper) return;

    wrapper.classList.remove("has-error");

    const error = wrapper.querySelector(".su-error");
    if (error) error.textContent = "";

    if (field.type === "checkbox") return;

    if (field.value && field.value.trim()) {
      field.classList.add("is-valid");
    } else {
      field.classList.remove("is-valid");
    }
  },

  isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  },

  updatePasswordStrength(value) {
    const bars = [
      document.getElementById("bar1"),
      document.getElementById("bar2"),
      document.getElementById("bar3"),
      document.getElementById("bar4"),
    ];

    const hint = document.getElementById("pwHint");

    bars.forEach((bar) => {
      if (bar) bar.className = "su-pw-bar";
    });

    if (!hint) return;

    if (value.length === 0) {
      hint.textContent = "Use letters, numbers & symbols for a strong password";
      hint.style.color = "#5f6a80";
      return;
    }

    let score = 0;

    if (value.length >= 6) score++;
    if (value.length >= 10) score++;
    if (/[0-9]/.test(value) && /[a-zA-Z]/.test(value)) score++;
    if (/[^a-zA-Z0-9]/.test(value)) score++;

    const strengthClass = score <= 1 ? "weak" : score <= 2 ? "ok" : "strong";

    const label =
      score <= 1
        ? "Weak — add numbers & symbols"
        : score <= 2
        ? "Getting there — add symbols for stronger security"
        : "Strong password ✓";

    for (let i = 0; i < score; i++) {
      if (bars[i]) bars[i].classList.add(strengthClass);
    }

    hint.textContent = label;
    hint.style.color =
      score <= 1 ? "#e8380a" : score <= 2 ? "#9a7000" : "#22c55e";
  },
};

/* Backwards-compatible global wrappers for main.js during migration */
window.setSignupStep = function (step) {
  return window.ForgeSignup.setSignupStep(step);
};

window.initSignupPage = function () {
  return window.ForgeSignup.initSignupPage();
};

window.validateSignupStep = function (step) {
  return window.ForgeSignup.validateSignupStep(step);
};

window.validateSignupField = function (field) {
  return window.ForgeSignup.validateSignupField(field);
};

window.setSignupFieldError = function (field, message) {
  return window.ForgeSignup.setSignupFieldError(field, message);
};

window.clearSignupFieldError = function (field) {
  return window.ForgeSignup.clearSignupFieldError(field);
};

window.isValidEmail = function (value) {
  return window.ForgeSignup.isValidEmail(value);
};

window.updatePasswordStrength = function (value) {
  return window.ForgeSignup.updatePasswordStrength(value);
};