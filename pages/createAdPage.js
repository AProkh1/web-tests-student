import { BasePage } from './basePage.js';

export class CreateAdPage extends BasePage {
  constructor(page) {
    super(page);
    this.form = page.locator('[data-marker="create-ad-form"]');
    this.title = this.form.locator('[data-marker="title-input"]');
    this.description = this.form.locator('[data-marker="description-input"]');
    this.price = this.form.locator('[data-marker="price-input"]');
    this.quantityToggle = this.form.locator('[data-marker="quantity-toggle"]');
    this.quantity = this.form.locator('[data-marker="quantity-input"]');
    this.photo = this.form.locator('[data-marker="photo-input"]');
    this.photoPreview = this.form.locator('[data-marker="new-photo-preview-0"] img');
    this.submitButton = this.form.getByRole('button', { name: 'Опубликовать' });
  }

  async open() {
    await super.open('/advertisements/create');
  }

  async fill(ad, photoPath) {
    await this.title.fill(ad.title);
    await this.description.fill(ad.description);
    await this.price.fill(String(ad.price));
    await this.quantityToggle.click();
    await this.quantity.fill(String(ad.quantity));
    await this.photo.setInputFiles(photoPath);
  }

  async submit() {
    await this.submitButton.click();
  }

  error(message) {
    return this.form.getByText(message, { exact: true });
  }
}
