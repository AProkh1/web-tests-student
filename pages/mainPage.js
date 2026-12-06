import { AdListPage } from './adListPage.js';

export class MainPage extends AdListPage {
  constructor(page) {
    super(page);
    this.searchInput = page.locator('[data-marker="search-input"]');
    this.favoritesLink = page.locator('[data-marker="favorites-link-guest"]');
    this.loginButton = page.locator('[data-marker="login-button-desktop"]');
    this.userMenu = page.locator('[data-marker="user-menu-button"]');
    this.profileLink = page.locator('[data-marker="profile-link"]');
  }

  async searchByFullTitle(title) {
    await this.loginButton.or(this.userMenu).waitFor();
    await this.searchInput.fill(title);
    await this.page.getByText(`«${title}»: 1`, { exact: true }).waitFor();
  }

  async addToFavorites(title) {
    await this.searchByFullTitle(title);
    await this.favoriteButton(title).click();
  }

  async openFavorites() {
    await this.favoritesLink.click();
    await this.page.waitForURL('/favorites', { waitUntil: 'domcontentloaded' });
  }

  async openLogin() {
    await this.loginButton.click();
  }

  async openProfile() {
    await this.userMenu.click();
    await this.profileLink.click();
  }
}
