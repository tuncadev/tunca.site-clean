export function setupImagePreview(container) {
  const original = [...container.childNodes];
  const controls = document.createElement("div");
  controls.className = "image-preview-controls";
  controls.innerHTML = `<div class="image-preview-actions">
    <input id="preview-image-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" hidden>
    <button id="preview-image-choose" type="button">Upload image</button>
    <button id="preview-image-restore" type="button" hidden>Restore illustration</button>
    </div><p id="preview-image-status" role="status" aria-live="polite">Preview only · Clears on refresh · Never uploaded</p>`;
  document.querySelector(".preview-bar").after(controls);
  const input = controls.querySelector("input");
  const choose = controls.querySelector("#preview-image-choose");
  const restore = controls.querySelector("#preview-image-restore");
  const status = controls.querySelector("#preview-image-status");
  const idleMessage = status.textContent;
  let activeUrl;
  let selection = 0;
  const pending = new Set();

  function reset() {
    selection++;
    container.replaceChildren(...original);
    if (activeUrl) URL.revokeObjectURL(activeUrl);
    activeUrl = undefined;
    pending.forEach((url) => URL.revokeObjectURL(url));
    pending.clear();
    input.value = "";
    restore.hidden = true;
    choose.textContent = "Upload image";
    status.textContent = idleMessage;
  }

  choose.addEventListener("click", () => input.click());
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
      container.replaceChildren(image);
      if (activeUrl) URL.revokeObjectURL(activeUrl);
      activeUrl = url;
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
