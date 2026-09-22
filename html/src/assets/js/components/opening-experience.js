export class OpeningExperience {
  constructor(dialog) {
    this.dialog = dialog;
    this.arrival = document.querySelector('[data-arrival]');
    this.message = document.querySelector('[data-selection-message]');
  }

  mount() {
    if (!this.dialog) return;
    this.dialog.querySelectorAll('[data-experience]').forEach((button) => {
      button.addEventListener('click', () => this.select(button.dataset.experience));
    });
    this.dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      this.reveal('No rush. Choose the experience that feels like you.');
    });
    document.querySelector('[data-reopen]').addEventListener('click', () => this.open());
    this.open();
  }

  open() {
    this.arrival.hidden = true;
    document.body.removeAttribute('data-experience');
    this.dialog.showModal();
  }

  select(experience) {
    if (experience === 'surprise') {
      window.location.assign('/pardus/en/');
      return;
    }
    window.location.assign('/simple/');
  }

  reveal(message) {
    this.message.textContent = message;
    this.arrival.hidden = false;
    this.dialog.close();
    document.querySelector('#arrival-title').focus({ preventScroll: true });
  }
}
