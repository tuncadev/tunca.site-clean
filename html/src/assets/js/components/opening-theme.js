export class OpeningTheme {
  constructor(root) {
    this.root = root;
    this.buttons = [...root.querySelectorAll('[data-opening-theme]')];
  }

  mount() {
    if (!this.buttons.length) return;
    this.select('light');
    this.buttons.forEach(button => {
      button.addEventListener('click', () => this.select(button.dataset.openingTheme));
    });
  }

  select(theme) {
    this.root.dataset.theme = theme;
    this.buttons.forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.openingTheme === theme));
    });
  }
}
