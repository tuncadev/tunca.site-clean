export function setupImagePreview(container) {
  const original = [...container.childNodes];
  // Keep the desktop right-hand section as the target when layouts stack on mobile.
  const backgroundPanel = document.body.matches(".skin, .mono")
    ? container.closest(".editorial")
    : document.querySelector(".account-panel");
  const controls = document.createElement("div");
  controls.className = "image-preview-controls";
  controls.innerHTML = `<div class="image-preview-actions">
    <input id="preview-image-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" hidden>
    <button id="preview-image-choose" type="button">Upload image</button>
    <button id="preview-image-restore" type="button" hidden>Restore illustration</button>
    <label class="image-background-choice" hidden><input id="preview-image-background" type="checkbox"> Use as background</label>
    </div><p id="preview-image-status" role="status" aria-live="polite">Preview only · Clears on refresh · Never uploaded</p>`;
  document.querySelector(".preview-bar").after(controls);
  const input = controls.querySelector('input[type="file"]');
  const background = controls.querySelector("#preview-image-background");
  const backgroundChoice = controls.querySelector(".image-background-choice");
  const choose = controls.querySelector("#preview-image-choose");
  const restore = controls.querySelector("#preview-image-restore");
  const status = controls.querySelector("#preview-image-status");
  const idleMessage = status.textContent;
  let activeUrl;
  let activeImage;
  let selection = 0;
  const pending = new Set();

  function displayImage() {
    const useBackground = !!activeUrl && background.checked;
    backgroundPanel.classList.toggle("custom-image-background", useBackground);
    backgroundPanel.style.removeProperty("--preview-image");
    container.hidden = useBackground && backgroundPanel.contains(container);
    if (useBackground) {
      backgroundPanel.style.setProperty(
        "--preview-image",
        `url("${activeUrl}")`,
      );
      container.replaceChildren(...original);
    } else {
      container.replaceChildren(...(activeImage ? [activeImage] : original));
    }
  }

  function reset() {
    selection++;
    if (activeUrl) URL.revokeObjectURL(activeUrl);
    activeUrl = undefined;
    activeImage = undefined;
    background.checked = false;
    backgroundChoice.hidden = true;
    displayImage();
    pending.forEach((url) => URL.revokeObjectURL(url));
    pending.clear();
    input.value = "";
    restore.hidden = true;
    choose.textContent = "Upload image";
    status.textContent = idleMessage;
  }

  choose.addEventListener("click", () => input.click());
  background.addEventListener("change", displayImage);
  restore.addEventListener("click", () => {
    reset();
    choose.focus();
  });
  input.addEventListener("change", async () => {
    const file = input.files[0];
    input.value = "";
    if (!file) return;
    const current = ++selection;
    if (
      ![
        "image/png",
        "image/jpeg",
        "image/webp",
        "image/gif",
        "image/avif",
      ].includes(file.type)
    ) {
      status.textContent = "Choose a PNG, JPEG, WebP, GIF, or AVIF image.";
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      status.textContent = "Choose an image smaller than 20 MB.";
      return;
    }
    const url = URL.createObjectURL(file);
    pending.add(url);
    const image = new Image();
    image.alt = "Your selected image preview";
    image.className = "custom-preview-image";
    image.src = url;
    status.textContent = "Loading your image…";
    try {
      await image.decode();
      if (current !== selection) return;
      if (activeUrl) URL.revokeObjectURL(activeUrl);
      activeUrl = url;
      activeImage = image;
      backgroundChoice.hidden = false;
      displayImage();
      restore.hidden = false;
      choose.textContent = "Change image";
      status.textContent = idleMessage;
    } catch {
      if (current === selection)
        status.textContent =
          "This image could not be opened. Choose another image.";
    } finally {
      pending.delete(url);
      if (activeUrl !== url) URL.revokeObjectURL(url);
    }
  });
  // Also clear previews when a browser puts the document in its back/forward cache.
  window.addEventListener("pagehide", reset);
}
