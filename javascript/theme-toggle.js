(() => {
  const STORAGE_KEY = "highSchoolDashboardTheme";
  const root = document.documentElement;

  function getSavedTheme() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === "dark" ? "dark" : "light";
    } catch (_) {
      return "light";
    }
  }

  function applyTheme(theme) {
    const safeTheme = theme === "dark" ? "dark" : "light";
    root.dataset.theme = safeTheme;
    root.style.colorScheme = safeTheme;

    const button = document.getElementById("themeToggle");
    if (button) {
      button.innerHTML = safeTheme === "dark"
        ? "☀️ Light mode"
        : "🌙 Dark mode";
      button.setAttribute("aria-pressed", String(safeTheme === "dark"));
      button.setAttribute(
        "aria-label",
        safeTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"
      );
      button.title = safeTheme === "dark"
        ? "Switch to light mode"
        : "Switch to dark mode";
    }
  }

  function installToggle() {
    const topbar = document.querySelector(
      ".admin-topbar, .teacher-topbar, .student-topbar"
    );
    if (!topbar || document.getElementById("themeToggle")) return;

    const button = document.createElement("button");
    button.type = "button";
    button.id = "themeToggle";
    button.className = "theme-toggle";
    button.addEventListener("click", () => {
      const next = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem(STORAGE_KEY, next); } catch (_) {}
      applyTheme(next);
    });

    // Insert before the portal/user label when possible.
    const userLabel = topbar.querySelector(".admin-topbar-user, .topbar-user");
    if (userLabel) {
      topbar.insertBefore(button, userLabel);
    } else {
      topbar.appendChild(button);
    }
    applyTheme(getSavedTheme());
  }

  // Apply the saved preference as early as possible to reduce flashing.
  applyTheme(getSavedTheme());

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", installToggle, { once: true });
  } else {
    installToggle();
  }
})();
