import { AdListPage } from './adListPage.js';

export class FavoritesPage extends AdListPage {
  constructor(page) {
    super(page);
    this.heading = page.locator('[data-marker="favorites-title"]');
    this.empty = page.getByRole('heading', { name: 'В избранном пока пусто', exact: true });
    this.searchInput = page.locator('[data-marker="favorites-search"]');
  }

  async search(query) {
    await this.searchInput.fill(query);
  }
}
