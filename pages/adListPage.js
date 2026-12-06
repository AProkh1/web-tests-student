import { BasePage } from './basePage.js';

export class AdListPage extends BasePage {
  constructor(page) {
    super(page);
    this.cards = page.locator('[data-marker="advertisement-card"]');
  }

  card(title) {
    return this.cards.filter({ has: this.page.getByRole('heading', { name: title, exact: true }) });
  }

  cardLink(title) {
    return this.card(title).getByRole('link');
  }

  favoriteButton(title) {
    return this.card(title).locator('[data-marker="favorite-button"]');
  }
}
