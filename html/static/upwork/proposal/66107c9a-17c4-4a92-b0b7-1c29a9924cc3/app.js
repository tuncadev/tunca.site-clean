import { templates, paletteCollections } from "./templates.js";
import { artwork } from "./artwork.js";
import { setupImagePreview } from "./image-preview.js";
import { setupDemoTour } from "./demo-tour.js";

const root = new URL("./", import.meta.url);
const key = document.body.dataset.template;
const template = templates[key];
const palettes = template ? paletteCollections[template.theme] : [];
const app = document.getElementById("app");
const icon = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  moon: '<path d="M20 15A8 8 0 019 4a8 8 0 1011 11z"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  bag: '<path d="M5 7h14l1 14H4zM9 8V5a3 3 0 016 0v3"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
};
const svg = (name) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true">${icon[name]}</svg>`;
const templateUrl = (name, hash = "") => new URL(name + "/" + hash, root).href;
const projectCta =
  '<a class="project-cta" href="https://tunca.site" target="_blank" rel="noopener noreferrer">Have a project in mind? <strong>Let’s talk ↗</strong><span class="sr-only"> (opens in a new tab)</span></a>';

if (!template) {
  document.body.className = "gallery";
  app.innerHTML = `<header class="gallery-header"><a href="${root.href}" class="author">TUNCA<span> / DESIGN STUDIES</span></a>${projectCta}<span>01—05 / ACCOUNT EXPERIENCES</span></header>
    <main class="gallery-main"><p class="eyebrow">FIVE INTERACTIVE TEMPLATES</p><h1>Custom WordPress / WooCommerce login &amp; registration templates</h1>
    <div class="gallery-intro"><p>Explore login, registration, password reset, and email verification screens. Open a template to try your own image, choose from eight colour palettes, and switch between light and dark mode.</p><p class="gallery-note">Use Demo tour for a quick walkthrough.<br>Image previews are temporary and never uploaded.</p></div>
    <div class="design-grid">${Object.entries(templates)
      .map(
        ([
          id,
          item,
        ]) => `<a class="design-card ${item.theme}" href="${templateUrl(id)}" style="--accent:${paletteCollections[item.theme][item.color].light};--tint:${paletteCollections[item.theme][item.color].tint}">
      <div class="design-thumbnail"><span class="card-number">${item.number}</span><span class="card-brand">${item.brand.replace("\n", "<br>")}</span>${artwork[item.theme]}<span class="card-open">Explore ${svg("arrow")}</span></div>
      <div class="design-caption"><div><h2>${item.name}</h2><p>${item.category}</p></div><span>${item.number}</span></div><p class="design-description">${item.style}</p></a>`,
      )
      .join("")}</div>
    <footer class="gallery-footer"><span>Designed for Custom Login / Registration Page</span><span>Interactive design previews. No account data is collected.</span></footer></main>`;
} else {
  document.body.className = template.theme;
  let preferences = { color: template.color, dark: false };
  try {
    const saved = JSON.parse(localStorage.getItem("proposal-auth-" + key));
    if (
      saved &&
      Number.isInteger(saved.color) &&
      palettes[saved.color] &&
      typeof saved.dark === "boolean"
    )
      preferences = saved;
  } catch {}
  app.innerHTML = `<a class="skip-link" href="#account">Skip to account form</a>
    <header class="preview-bar"><div class="preview-direction"><a href="${root.href}" aria-label="All five designs">← <span>All designs</span></a><span class="toolbar-divider"></span><label class="sr-only" for="direction">Design direction</label><select id="direction">${Object.entries(
      templates,
    )
      .map(
        ([id, item]) =>
          `<option value="${id}" ${key === id ? "selected" : ""}>${item.number} / ${item.name}</option>`,
      )
      .join("")}</select></div>${projectCta}
      <div class="appearance"><div class="swatches" role="group" aria-label="Colour palette">${palettes.map((color, i) => `<button class="swatch" type="button" data-color="${i}" style="--swatch:${color.light}" title="${color.name}" aria-label="${color.name} colour palette" aria-pressed="false"><span></span></button>`).join("")}</div>
      <span class="toolbar-divider"></span><button id="mode" class="mode-button" type="button" role="switch" aria-checked="false" aria-label="Dark mode">${svg("sun")}<span>Light</span></button></div>
    </header>
    <div class="storefront">
      <header class="shop-header"><a class="wordmark" href="${templateUrl(key)}" aria-label="${template.name} account">${template.brand.replace("\n", "<br>")}</a><div class="shop-nav" aria-label="Store categories">${template.navigation.map((item) => `<span>${item}</span>`).join("")}</div><span class="shop-account">Your account <span class="bag">${svg("bag")}<span>0</span></span></span></header>
      <main class="auth-layout">
        <section class="editorial" aria-label="${template.name} collection"><div class="editorial-heading"><p class="eyebrow">${template.label}</p><h1>${template.headline.replace("\n", "<br>")}</h1><p class="editorial-caption">${template.caption}</p></div><div class="product-art">${artwork[template.theme]}</div><div class="product-note"><span>${template.product}<small>${template.productDetail}</small></span><span class="product-index">${template.number} / 05</span></div>${template.theme === "field" ? '<span class="map-coordinate">45°31′N &nbsp; 122°40′W &nbsp; / &nbsp; GET OUT THERE</span>' : ""}${template.theme === "sunday" ? '<span class="roast-stamp">FRESHLY<br>ROASTED<br><span>✳</span></span>' : ""}</section>
        <section class="account-panel" id="account" tabindex="-1"><div class="account-inner"><div class="account-kicker"><span>${template.theme === "mono" ? "ACCOUNT / ACCESS" : "YOUR " + template.name.toUpperCase() + " ACCOUNT"}</span><span class="tiny-mark">${template.theme === "sunday" ? "✳" : "+"}</span></div><div id="form-content"></div><div class="account-reassurance">${template.theme === "field" ? "Pack light. Keep your favourites close." : template.theme === "mono" ? "Orders. Products. Support. All in one place." : template.theme === "skin" ? "Good things, kept simple." : template.theme === "sunday" ? "Your next good morning is in here." : "A considered collection, just for you."}</div></div></section>
      </main><footer class="shop-footer"><span>${template.footer}</span><span>© ${new Date().getFullYear()} ${template.name} <span class="footer-dot">·</span> An independent design concept</span></footer>
    </div><footer class="preview-footer"><span>DESIGN PREVIEW <span class="footer-dot">/</span> No data is submitted</span><nav aria-label="Preview screens"><a href="#login">Login</a><a href="#register">Registration</a><a href="#lost-password">Password reset</a><a href="#verify">Email verification</a></nav></footer>`;

  function applyAppearance() {
    const palette = palettes[preferences.color];
    document.documentElement.dataset.mode = preferences.dark ? "dark" : "light";
    const surfaces = palette.surfaces[preferences.dark ? "dark" : "light"];
    Object.entries(surfaces).forEach(([token, color]) => {
      document.documentElement.style.setProperty(`--${token}`, color);
    });
    document.documentElement.style.setProperty(
      "--accent",
      preferences.dark ? palette.dark : palette.light,
    );
    document.documentElement.style.setProperty(
      "--tint",
      preferences.dark ? palette.deep : palette.tint,
    );
    document.documentElement.style.setProperty(
      "--accent-ink",
      preferences.dark ? "#181b17" : "#ffffff",
    );
    document
      .querySelectorAll("[data-color]")
      .forEach((button) =>
        button.setAttribute(
          "aria-pressed",
          String(Number(button.dataset.color) === preferences.color),
        ),
      );
    const mode = document.getElementById("mode");
    mode.setAttribute("aria-checked", String(preferences.dark));
    mode.innerHTML =
      svg(preferences.dark ? "moon" : "sun") +
      `<span>${preferences.dark ? "Dark" : "Light"}</span>`;
    try {
      localStorage.setItem("proposal-auth-" + key, JSON.stringify(preferences));
    } catch {}
  }
  document.querySelectorAll("[data-color]").forEach((button) =>
    button.addEventListener("click", () => {
      preferences.color = Number(button.dataset.color);
      applyAppearance();
    }),
  );
  document.getElementById("mode").addEventListener("click", () => {
    preferences.dark = !preferences.dark;
    applyAppearance();
  });
  document.getElementById("direction").addEventListener("change", (event) => {
    location.href = templateUrl(event.target.value, location.hash);
  });
  applyAppearance();
  setupImagePreview(document.querySelector(".product-art"));
  setupDemoTour(root.pathname);

  const field = (name, label, type, autocomplete, extra = "") =>
    `<label class="form-field" for="${name}"><span>${label}</span><span class="input-wrap"><input id="${name}" name="${name}" type="${type}" autocomplete="${autocomplete}" required ${extra}>${type === "password" ? `<button class="password-toggle" type="button" aria-label="Show ${label.toLowerCase()}" aria-pressed="false" data-password="${name}">${svg("eye")}</button>` : ""}</span></label>`;
  const emailField = () =>
    field(
      "email",
      "Email address",
      "email",
      "email",
      'placeholder="you@example.com"',
    );
  const passwordField = (register = false) =>
    field(
      "password",
      "Password",
      "password",
      register ? "new-password" : "current-password",
      register
        ? 'minlength="8" aria-describedby="password-help" placeholder="At least 8 characters"'
        : 'placeholder="Enter your password"',
    );
  const submit = (text) =>
    `<button class="submit-button" type="submit"><span>${text}</span>${svg("arrow")}</button>`;
  const back = '<a class="back-link" href="#login">← Back to sign in</a>';
  const content = document.getElementById("form-content");
  const states = [
    "login",
    "register",
    "lost-password",
    "reset-password",
    "verify",
  ];
  let state = "login";
  function showScreen(focus = false) {
    state = states.includes(location.hash.slice(1))
      ? location.hash.slice(1)
      : "login";
    document.body.dataset.screen = state;
    document.title = `${state === "register" ? "Create account" : state === "lost-password" || state === "reset-password" ? "Reset password" : state === "verify" ? "Check your email" : "Sign in"} · ${template.name}`;
    const heading = (title, description) =>
      `<h2 id="form-title" tabindex="-1">${title}</h2><p class="form-description">${description}</p>`;
    if (state === "login") {
      content.innerHTML = `${heading(template.title, template.description)}<form aria-labelledby="form-title">${emailField()}${passwordField()}<div class="form-options"><label class="checkbox-label"><input type="checkbox" name="remember">Remember me</label><a href="#lost-password">Forgot password?</a></div>${submit("Sign in")}<p class="form-status" role="status" aria-live="polite"></p></form><p class="form-alternative">New here? <a href="#register">Create an account ${template.theme === "mono" ? "↗" : "→"}</a></p>`;
    } else if (state === "register") {
      content.innerHTML = `${heading(template.registerTitle, template.registerDescription)}<form aria-labelledby="form-title">${field("full-name", "Full name", "text", "name", 'placeholder="Your name"')}${emailField()}${passwordField(true)}<p class="field-help" id="password-help">Use at least 8 characters.</p><label class="checkbox-label newsletter"><input name="newsletter" type="checkbox">${template.theme === "sunday" ? "Send me brewing notes and fresh arrivals." : "Keep me posted on new arrivals and store news."} <span class="optional">Optional</span></label>${submit("Create account")}<p class="form-status" role="status" aria-live="polite"></p></form><p class="form-alternative">Already have an account? <a href="#login">Sign in →</a></p>`;
    } else if (state === "lost-password") {
      content.innerHTML = `${back}${heading(template.resetTitle, "Enter the email address linked to your account. We’ll help you reset your password.")}<form aria-labelledby="form-title">${emailField()}${submit("Send reset link")}<p class="form-status" role="status" aria-live="polite"></p></form><p class="form-alternative">Remembered it? <a href="#login">Sign in →</a></p>`;
    } else if (state === "reset-password") {
      content.innerHTML = `${back}${heading("Choose a new password.", "A fresh password for your account. Make it something only you know.")}<form aria-labelledby="form-title">${passwordField(true)}<p class="field-help" id="password-help">Use at least 8 characters.</p>${field("confirm-password", "Confirm password", "password", "new-password", 'minlength="8" placeholder="Enter your new password again"')}${submit("Save new password")}<p class="form-status" role="status" aria-live="polite"></p></form>`;
    } else {
      content.innerHTML = `<div class="mail-symbol" aria-hidden="true">↗</div>${heading("One last little step.", "Check your inbox for a link to verify your email address.")}<p class="demo-note">This is a preview of the verification screen. No account has been created and no email has been sent.</p><button class="submit-button" id="preview-verify" type="button"><span>Preview verified account</span>${svg("arrow")}</button>${back}`;
      document
        .getElementById("preview-verify")
        .addEventListener("click", () =>
          showComplete(
            "You’re all set.",
            "Your email would now be verified. This preview has not created an account.",
            "Back to sign in",
            "#login",
          ),
        );
    }
    document.querySelectorAll(".preview-footer a").forEach((link) => {
      if (link.hash.slice(1) === state)
        link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    content.querySelectorAll("[data-password]").forEach((button) =>
      button.addEventListener("click", () => {
        const input = document.getElementById(button.dataset.password);
        const visible = input.type === "password";
        input.type = visible ? "text" : "password";
        button.setAttribute("aria-pressed", String(visible));
        button.setAttribute(
          "aria-label",
          (visible ? "Hide " : "Show ") +
            (input.name === "confirm-password"
              ? "confirmed password"
              : "password"),
        );
      }),
    );
    const form = content.querySelector("form");
    if (form) {
      form.addEventListener("input", () => {
        const confirm = form.elements["confirm-password"];
        if (confirm) confirm.setCustomValidity("");
      });
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (
          state === "reset-password" &&
          form.elements.password.value !==
            form.elements["confirm-password"].value
        ) {
          form.elements["confirm-password"].setCustomValidity(
            "Your passwords do not match.",
          );
          form.elements["confirm-password"].reportValidity();
          return;
        }
        form.reset();
        if (state === "register") location.hash = "verify";
        else if (state === "lost-password")
          showComplete(
            "Check your inbox.",
            "If an account exists, a reset link would be sent. This is a design preview; no email has been sent.",
            "Preview new password screen",
            "#reset-password",
          );
        else if (state === "reset-password")
          showComplete(
            "A fresh start.",
            "This is how your password confirmation would look. No password has been changed.",
            "Back to sign in",
            "#login",
          );
        else
          showComplete(
            "Welcome back.",
            "This is a design preview of a successful sign-in. No credentials were sent or stored.",
            "Back to sign in",
            "#login",
          );
      });
    }
    if (focus)
      document.getElementById("form-title")?.focus({ preventScroll: true });
  }
  function showComplete(title, description, action, href) {
    content.innerHTML = `<div class="success-symbol">${svg("check")}</div><h2 id="form-title" tabindex="-1">${title}</h2><p class="form-description">${description}</p><a class="submit-button" id="complete-action" href="${href}"><span>${action}</span>${svg("arrow")}</a>`;
    document
      .getElementById("complete-action")
      .addEventListener("click", (event) => {
        if (location.hash === href || (!location.hash && href === "#login")) {
          event.preventDefault();
          showScreen(true);
        }
      });
    document.getElementById("form-title").focus({ preventScroll: true });
  }
  window.addEventListener("hashchange", () => showScreen(true));
  showScreen();
}
