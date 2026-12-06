import { BasePage } from './basePage.js';

export class AdDetailPage extends BasePage {
  constructor(page) {
    super(page);
    const detail = page.locator('[data-marker="ad-detail-page"]');
    this.title = detail.locator('[data-marker="ad-title"]');
    this.description = detail.locator('[data-marker="ad-description"]');
    this.price = detail.locator('[data-marker="ad-price"]');
    this.quantity = detail.locator('[data-marker="ad-quantity"]');
    this.photos = detail.getByRole('img');
  }
}
