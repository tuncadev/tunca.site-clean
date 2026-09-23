(() => {
  const themeKey = "tunca-dashboard-theme";
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  let preference = "system";
  try {
    const saved = localStorage.getItem(themeKey);
    if (["system", "light", "dark"].includes(saved)) preference = saved;
  } catch {}
  const sun =
    "M12 3v2 M12 19v2 M3 12h2 M19 12h2 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2 M16 12a4 4 0 11-8 0 4 4 0 018 0";
  const moon = "M20 14A8 8 0 0110 4a8 8 0 1010 10";
  function applyTheme() {
    const dark =
      preference === "dark" || (preference === "system" && system.matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    const toggle = document.getElementById("theme-toggle");
    if (!toggle) return;
    toggle.setAttribute("aria-checked", String(dark));
    toggle.title = "Switch to " + (dark ? "light" : "dark") + " mode";
    toggle.querySelector("[data-theme-label]").textContent = dark
      ? "Dark"
      : "Light";
    toggle.querySelector("path").setAttribute("d", dark ? moon : sun);
    document.querySelectorAll("[data-theme-choice]").forEach((button) => {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.themeChoice === preference),
      );
    });
  }
  function selectTheme(value) {
    preference = value;
    try {
      localStorage.setItem(themeKey, value);
    } catch {}
    applyTheme();
  }
  applyTheme();
  system.addEventListener("change", () => {
    if (preference === "system") applyTheme();
  });
  const pages = {
    overview: [
      "Overview",
      "A clearer view of your site, connections, and opportunities.",
    ],
    email: [
      "Email connections",
      "A place for your incoming messages and outgoing notifications.",
    ],
    forms: ["Forms", "Manage how people get in touch with you."],
    submissions: [
      "Submissions",
      "Keep every message and follow-up in one place.",
    ],
    analytics: [
      "Analytics",
      "Measure page views and actions without visitor profiles.",
    ],
    upwork: [
      "Upwork",
      "Find opportunities, follow your searches, and prepare your next pitch.",
    ],
    proposals: ["Proposals", "Track your Upwork proposals, budgets, and design pages."],
    settings: ["Settings", "Make this workspace your own."],
  };
  document.addEventListener("DOMContentLoaded", () => {
    const sidebar = document.getElementById("workspace-nav");
    const menu = document.getElementById("nav-toggle");
    const closeMenu = () => {
      sidebar.classList.remove("is-open");
      menu.setAttribute("aria-expanded", "false");
    };
    function showPage() {
      const requested = location.pathname.startsWith('/admin/upwork/proposals') ? 'proposals' :
        location.hash.slice(1) || (location.pathname.endsWith("/analytics") ? "analytics" : "overview");
      const page = Object.hasOwn(pages, requested) ? requested : "overview";
      document.querySelectorAll("[data-page]").forEach((panel) => {
        panel.hidden = panel.dataset.page !== page;
      });
      document.querySelectorAll("[data-nav]").forEach((link) => {
        if (link.dataset.nav === page)
          link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      });
      document.getElementById("page-title").textContent = pages[page][0];
      document.getElementById("breadcrumb-current").textContent =
        pages[page][0];
      document.getElementById("page-description").textContent = pages[page][1];
      document.title = pages[page][0] + " · Tunca workspace";
      document.getElementById('refresh').hidden = page === 'proposals';
      closeMenu();
    }
    window.addEventListener("hashchange", () => {
      showPage();
      document.getElementById("main").focus();
    });
    menu.addEventListener("click", () => {
      menu.setAttribute(
        "aria-expanded",
        String(sidebar.classList.toggle("is-open")),
      );
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && sidebar.classList.contains("is-open")) {
        closeMenu();
        menu.focus();
      }
    });
    document.addEventListener("click", (event) => {
      if (!sidebar.contains(event.target) && !menu.contains(event.target))
        closeMenu();
    });
    document.getElementById("workspace-host").textContent = location.hostname;
    document
      .getElementById("theme-toggle")
      .addEventListener("click", () =>
        selectTheme(
          document.documentElement.dataset.theme === "dark" ? "light" : "dark",
        ),
      );
    document
      .querySelectorAll("[data-theme-choice]")
      .forEach((button) =>
        button.addEventListener("click", () =>
          selectTheme(button.dataset.themeChoice),
        ),
      );
    showPage();
    applyTheme();
  });
  window.addEventListener("dashboard:state", (event) => {
    const state = event.detail;
    const text = (id, value) => {
      document.getElementById(id).textContent = value;
    };
    text(
      "metric-searches",
      state.searches.filter((search) => search.enabled).length,
    );
    text("metric-jobs", state.jobs.length);
    text(
      "metric-notifications",
      state.notifications.filter((item) => !item.read_at).length,
    );
    text("metric-cases", state.cases.length);
    text(
      "overview-upwork",
      state.upwork.connected ? "Connected" : "Not connected",
    );
    document
      .getElementById("overview-upwork")
      .classList.toggle("is-connected", state.upwork.connected);
    text(
      "overview-email",
      state.email.configured ? "Configured" : "Not configured",
    );
    text(
      "settings-email-status",
      state.email.configured ? "Configured" : "Not configured",
    );
    text(
      "settings-email-description",
      state.email.configured
        ? "SMTP alerts are configured. Connection editing here is coming soon."
        : "SMTP alerts are not configured. Connection editing here is coming soon.",
    );
    const list = document.getElementById("overview-notifications");
    list.replaceChildren();
    const recent = state.notifications.slice(0, 3);
    if (!recent.length) {
      const empty = document.createElement("p");
      empty.textContent =
        "All quiet for now. New notifications will appear here.";
      list.append(empty);
    }
    recent.forEach((item) => {
      const article = document.createElement("article");
      const title = document.createElement("h3");
      title.textContent = item.title;
      const time = document.createElement("small");
      time.textContent = new Date(item.created_at).toLocaleString();
      article.append(title, time);
      list.append(article);
    });
  });
})();
