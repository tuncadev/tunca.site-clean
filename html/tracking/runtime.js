/** First-party aggregate instrumentation. No visitor identity or event history. */
(function installTracking(config) {
  if (window.TuncaTracking) return;
  const routes = new Map(config.routes);
  const actions = new Set(config.actions);
  const listeners = new Set();
  const startedForms = new WeakSet();
  const token = /^[a-z0-9][a-z0-9._:-]{0,95}$/i;
  const interactive =
    'a[href],button,input:not([type="hidden"]),select,summary,[role="button"],[role="link"],[role="tab"],[data-track]';
  let enabled = false;
  let currentPage = null;

  function pagePath(value) {
    try {
      const url = new URL(value, location.href);
      if (url.origin !== location.origin) return null;
      return routes.get(url.pathname) || null;
    } catch {
      return null;
    }
  }
  function surface(page) {
    return page.startsWith("/pardus")
      ? "pardus"
      : page.startsWith("/simple")
        ? "simple"
        : "selector";
  }
  function emit(type, details = {}) {
    if (!enabled) return;
    const page = pagePath(location.href);
    if (!page) return;
    const event = Object.freeze({
      version: 1,
      type,
      surface: surface(page),
      page,
      ...details,
    });
    for (const listener of listeners) {
      // Analytics must never interrupt application actions.
      try {
        listener(event);
      } catch {
        /* Transport owns its own error handling. */
      }
    }
    window.dispatchEvent(new CustomEvent("tunca:track", { detail: event }));
  }
  function metadata(element) {
    const id = element.getAttribute("data-track");
    const kind = element.matches("a[href]")
      ? "link"
      : element.tagName.toLowerCase();
    const details = {
      action: actions.has(id)
        ? id
        : "unlabelled." + (token.test(kind) ? kind : "control"),
    };
    const item = element.getAttribute("data-track-item");
    if (item && token.test(item)) details.item = item;
    return details;
  }
  function eligible(element) {
    return (
      element instanceof Element &&
      !element.closest("[data-track-ignore],[inert]") &&
      !element.matches(':disabled,[aria-disabled="true"],input[type="hidden"]')
    );
  }
  function control(event) {
    if (!enabled || !event.isTrusted || !pagePath(location.href)) return null;
    const path = event.composedPath();
    if (
      path.some(
        (node) =>
          node instanceof Element &&
          node.matches("[data-track-ignore],[inert]"),
      )
    )
      return null;
    const element = path.find(
      (node) => node instanceof Element && node.matches(interactive),
    );
    return eligible(element) ? element : null;
  }
  function destination(element) {
    const href =
      element.getAttribute("data-track-target") ?? element.getAttribute("href");
    if (!href) return {};
    try {
      const url = new URL(href, location.href);
      if (url.protocol === "mailto:") return { destination: "email" };
      if (url.protocol === "tel:") return { destination: "telephone" };
      if (!["http:", "https:"].includes(url.protocol))
        return { destination: "other" };
      if (url.origin !== location.origin) return { destination: "external" };
      const target = pagePath(url.href);
      if (!target) return { destination: "internal-resource" };
      return {
        destination:
          target === pagePath(location.href) && url.hash ? "anchor" : "page",
        target,
      };
    } catch {
      return {};
    }
  }
  function click(event) {
    if (event.type === "auxclick" && event.button !== 1) return;
    if (event.type === "click" && event.button !== 0) return;
    const element = control(event);
    if (element)
      emit("click", { ...metadata(element), ...destination(element) });
  }
  function formFor(element) {
    return element instanceof Element
      ? element.closest("form[data-track]")
      : null;
  }
  function formEvent(form, phase) {
    if (!eligible(form)) return;
    const filter = form.getAttribute("data-track-form-kind") === "filter";
    emit(
      filter
        ? phase === "start"
          ? "filter_start"
          : "filter_apply"
        : "form_" + phase,
      metadata(form),
    );
  }
  function navigation() {
    if (!enabled) return;
    const next = pagePath(location.href);
    if (next === currentPage) return;
    const previous = currentPage;
    currentPage = next;
    if (!next) return;
    if (previous) emit("navigation", { from: previous });
    emit("page_view");
  }

  document.addEventListener("click", click, { capture: true, passive: true });
  document.addEventListener("auxclick", click, {
    capture: true,
    passive: true,
  });
  document.addEventListener(
    "keydown",
    (event) => {
      if (
        ![
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "Home",
          "End",
        ].includes(event.key)
      )
        return;
      const element = control(event);
      if (element?.matches('[role="tab"]'))
        emit("control_change", metadata(element));
    },
    { capture: true, passive: true },
  );
  document.addEventListener(
    "change",
    (event) => {
      const element = control(event);
      // Never read values, text, names, aria labels, query strings, or field contents.
      if (
        element &&
        element.matches('select,input[type="checkbox"],input[type="radio"]')
      )
        emit("change", metadata(element));
    },
    { capture: true, passive: true },
  );
  document.addEventListener(
    "focusin",
    (event) => {
      if (!enabled || !event.isTrusted || !eligible(event.target)) return;
      const form = formFor(event.target);
      if (form && !startedForms.has(form)) {
        startedForms.add(form);
        formEvent(form, "start");
      }
    },
    { capture: true, passive: true },
  );
  document.addEventListener(
    "submit",
    (event) => {
      // requestSubmit() is also covered; this means an attempt, never a success.
      if (enabled) formEvent(formFor(event.target), "submit");
    },
    { capture: true, passive: true },
  );
  for (const method of ["pushState", "replaceState"]) {
    const original = history[method];
    history[method] = function (...args) {
      const result = original.apply(this, args);
      queueMicrotask(navigation);
      return result;
    };
  }
  window.addEventListener("popstate", navigation);
  window.addEventListener("hashchange", () => emit("anchor_navigation"));
  window.addEventListener("pageshow", (event) => {
    if (enabled && event.persisted) {
      currentPage = pagePath(location.href);
      emit("page_view");
    }
  });

  window.TuncaTracking = Object.freeze({
    version: 1,
    get enabled() {
      return enabled;
    },
    enable() {
      if (enabled) return;
      enabled = true;
      currentPage = pagePath(location.href);
      emit("page_view");
    },
    disable() {
      enabled = false;
      currentPage = null;
    },
    subscribe(listener) {
      if (typeof listener !== "function")
        throw new TypeError("A tracking listener must be a function.");
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    formSuccess(form) {
      if (
        enabled &&
        form instanceof HTMLFormElement &&
        form.matches("form[data-track]") &&
        !form.hasAttribute("data-track-form-kind")
      )
        formEvent(form, "success");
    },
  });
  // Start only after the server checks the current request against exclusion rules.
  const queue = [];
  let optedOut = false;
  try { optedOut = localStorage.getItem("tunca-analytics-opt-out") === "1"; } catch {}
  const privacySignal = () => navigator.doNotTrack === "1" || navigator.globalPrivacyControl === true;
  function flush() {
    if (!queue.length) return;
    if (optedOut || privacySignal() || !enabled) { queue.length = 0; return; }
    const events = queue.splice(0, 20);
    // Best-effort delivery: no retry or persistent queue that could double counts.
    fetch("/api/analytics/events", {
      method: "POST", credentials: "omit", keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ events }),
    }).catch(() => {});
  }
  window.TuncaTracking.subscribe(event => {
    // Unknown controls remain observable locally, but are not sent to storage.
    if (event.action && !actions.has(event.action)) return;
    if (queue.length < 20) queue.push(event);
    if (queue.length === 20) flush();
  });
  setInterval(flush, 1500);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
  window.addEventListener("pagehide", flush);
  window.addEventListener("storage", event => {
    if (event.key === "tunca-analytics-opt-out") {
      optedOut = event.newValue === "1";
      if (optedOut) { queue.length = 0; window.TuncaTracking.disable(); }
      else start();
    }
  });
  async function start() {
    if (optedOut || privacySignal() || !pagePath(location.href)) return;
    try {
      const response = await fetch("/api/analytics/policy", { credentials: "omit", cache: "no-store" });
      if (!response.ok) return;
      const policy = await response.json();
      if (policy.enabled === true && !optedOut && !privacySignal()) window.TuncaTracking.enable();
    } catch { /* Failure must leave analytics disabled. */ }
  }
  start();
})(/* PUBLIC_TRACKING_CONFIG */ {});
