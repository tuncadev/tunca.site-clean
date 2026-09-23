export function setupDemoTour(proposalPath) {
  const steps = [
    [
      "#preview-image-choose",
      "Make it your own.",
      "Try your own image here. It stays in your browser only and disappears when you refresh or leave the page.",
    ],
    [
      ".swatches",
      "Find your colours.",
      "Pick one of eight palettes created for this design. The whole page changes: backgrounds, text, borders, and buttons. Try a circle now.",
    ],
    [
      "#mode",
      "See both sides.",
      "Switch between light and dark. Your chosen palette works in both, so you can find the combination that feels right.",
    ],
    [
      ".preview-footer nav",
      "Explore the full experience.",
      "Preview login, registration, password recovery, and email verification here. These are interactive demos; no account data is submitted.",
    ],
    [
      "#direction",
      "Five different directions.",
      "Choose another storefront to explore its layout and colours. You can replay this guide any time with Demo tour.",
    ],
  ];
  const storageKey = "proposal-demo-tour:" + proposalPath;
  const launcher = document.createElement("button");
  launcher.type = "button";
  launcher.className = "demo-tour-launch";
  launcher.textContent = "Demo tour";
  document.querySelector(".image-preview-actions").append(launcher);

  const layer = document.createElement("div");
  layer.className = "demo-tour";
  layer.hidden = true;
  layer.innerHTML = `<div class="tour-shade" data-side="top"></div><div class="tour-shade" data-side="left"></div><div class="tour-shade" data-side="right"></div><div class="tour-shade" data-side="bottom"></div><div class="tour-ring"></div>
    <section class="tour-card" role="dialog" aria-labelledby="tour-title" aria-describedby="tour-copy" tabindex="-1">
      <div class="tour-topline"><span id="tour-count"></span><button type="button" data-tour="close" aria-label="Close demo tour">×</button></div>
      <div aria-live="polite" aria-atomic="true"><h2 id="tour-title"></h2><p id="tour-copy"></p></div>
      <div class="tour-actions"><button type="button" data-tour="skip">Skip tour</button><div><button type="button" data-tour="back">Back</button><button type="button" data-tour="next">Next →</button></div></div>
    </section>`;
  document.body.append(layer);
  const card = layer.querySelector(".tour-card");
  const ring = layer.querySelector(".tour-ring");
  const next = layer.querySelector('[data-tour="next"]');
  const back = layer.querySelector('[data-tour="back"]');
  let active = false;
  let index = 0;
  let target;
  let previousDescription;
  let frame;
  let returnFocus;
  let initialScroll = 0;

  const rectangle = (element, left, top, width, height) => {
    Object.assign(element.style, {
      left: left + "px",
      top: top + "px",
      width: Math.max(0, width) + "px",
      height: Math.max(0, height) + "px",
    });
  };
  function position() {
    if (!active || !target) return;
    const bounds = target.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    const height = window.innerHeight;
    const left = Math.max(0, bounds.left - 6);
    const top = Math.max(0, Math.min(height, bounds.top - 6));
    const right = Math.min(width, bounds.right + 6);
    const bottom = Math.max(top, Math.min(height, bounds.bottom + 6));
    rectangle(layer.querySelector('[data-side="top"]'), 0, 0, width, top);
    rectangle(
      layer.querySelector('[data-side="bottom"]'),
      0,
      bottom,
      width,
      height - bottom,
    );
    rectangle(
      layer.querySelector('[data-side="left"]'),
      0,
      top,
      left,
      bottom - top,
    );
    rectangle(
      layer.querySelector('[data-side="right"]'),
      right,
      top,
      width - right,
      bottom - top,
    );
    rectangle(ring, left, top, right - left, bottom - top);
    const below = height - bottom - 24;
    const above = top - 24;
    const useBelow =
      below >= Math.min(card.scrollHeight, 260) || below >= above;
    card.style.maxHeight = Math.max(100, useBelow ? below : above) + "px";
    const cardHeight = card.getBoundingClientRect().height;
    const cardWidth = card.getBoundingClientRect().width;
    card.style.left =
      Math.max(12, Math.min(left, width - cardWidth - 12)) + "px";
    card.style.top =
      (useBelow ? bottom + 12 : Math.max(12, top - cardHeight - 12)) + "px";
  }
  function schedulePosition() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(position);
  }
  function releaseTarget() {
    if (!target) return;
    if (previousDescription === null)
      target.removeAttribute("aria-describedby");
    else target.setAttribute("aria-describedby", previousDescription);
  }
  function show() {
    releaseTarget();
    target = document.querySelector(steps[index][0]);
    previousDescription = target.getAttribute("aria-describedby");
    target.setAttribute(
      "aria-describedby",
      [previousDescription, "tour-copy"].filter(Boolean).join(" "),
    );
    layer.querySelector("#tour-count").textContent =
      `QUICK TOUR / ${index + 1} OF ${steps.length}`;
    layer.querySelector("#tour-title").textContent = steps[index][1];
    layer.querySelector("#tour-copy").textContent = steps[index][2];
    back.disabled = index === 0;
    next.textContent = index === steps.length - 1 ? "Finish tour" : "Next →";
    target.scrollIntoView({
      block: "center",
      inline: "nearest",
      behavior: "instant",
    });
    card.scrollTop = 0;
    position();
    next.focus({ preventScroll: true });
  }
  function close(restoreFocus = true) {
    if (!active) return;
    active = false;
    cancelAnimationFrame(frame);
    releaseTarget();
    target = undefined;
    layer.hidden = true;
    if (restoreFocus) {
      window.scrollTo({ top: initialScroll, behavior: "instant" });
      (returnFocus?.isConnected && returnFocus !== document.body
        ? returnFocus
        : launcher
      ).focus({ preventScroll: true });
    }
  }
  function start() {
    if (active) return;
    returnFocus = document.activeElement;
    initialScroll = window.scrollY;
    active = true;
    index = 0;
    layer.hidden = false;
    try {
      sessionStorage.setItem(storageKey, "seen");
    } catch {}
    show();
  }
  launcher.addEventListener("click", start);
  layer
    .querySelector('[data-tour="close"]')
    .addEventListener("click", () => close());
  layer
    .querySelector('[data-tour="skip"]')
    .addEventListener("click", () => close());
  next.addEventListener("click", () => {
    if (index === steps.length - 1) close();
    else {
      index++;
      show();
    }
  });
  back.addEventListener("click", () => {
    if (index > 0) {
      index--;
      show();
    }
  });
  const focusable =
    'button:not(:disabled), a[href], select, input:not([type="hidden"]):not(:disabled)';
  function allowedControls() {
    return [
      ...(target.matches(focusable)
        ? [target]
        : target.querySelectorAll(focusable)),
      ...card.querySelectorAll(focusable),
    ].filter((element) => element.getClientRects().length);
  }
  document.addEventListener("keydown", (event) => {
    if (!active) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
    if (event.key === "Tab") {
      event.preventDefault();
      const controls = allowedControls();
      const current = controls.indexOf(document.activeElement);
      controls[
        (current + (event.shiftKey ? -1 : 1) + controls.length) %
          controls.length
      ].focus({ preventScroll: true });
    }
  });
  document.addEventListener("focusin", (event) => {
    if (
      active &&
      !card.contains(event.target) &&
      !target.contains(event.target)
    )
      next.focus({ preventScroll: true });
  });
  window.addEventListener("resize", schedulePosition);
  window.addEventListener("scroll", schedulePosition, { passive: true });
  const observer = new ResizeObserver(schedulePosition);
  observer.observe(document.querySelector(".preview-bar"));
  observer.observe(document.querySelector(".image-preview-controls"));
  window.addEventListener("pagehide", () => close(false));
  // The controls are shared by all five designs: auto-introduce them once per tab.
  requestAnimationFrame(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(storageKey) === "seen";
    } catch {}
    if (!seen) start();
  });
}
