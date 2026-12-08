import { AdListPage } from './adListPage.js';

export class RecentlyViewedPage extends AdListPage {
  constructor(page) {
    super(page);
    this.link = page.locator('[data-marker="recently-viewed-link"]');
    this.titles = this.cards.locator('[data-marker="ad-card-title"]');
    this.sort = page.locator('[data-marker="recently-viewed-sort-button"]');
    this.clear = page.locator('[data-marker="recently-viewed-clear-button"]');
    this.empty = page.getByText('Вы ещё не смотрели объявления', { exact: true });
  }

  async openFromHeader() {
    await this.link.click();
    await this.page.waitForURL('/recently-viewed');
  }
}
