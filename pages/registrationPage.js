import { BasePage } from './basePage.js';

export class RegistrationPage extends BasePage {
  constructor(page) {
    super(page);
    const form = page.getByRole('main').locator('form');
    this.firstName = form.locator('[data-marker="first-name-input"]');
    this.lastName = form.locator('[data-marker="last-name-input"]');
    this.email = form.locator('[data-marker="email-input"]');
    this.password = form.locator('[data-marker="password-input"]');
    this.confirmPassword = form.locator('[data-marker="confirm-password-input"]');
    this.birthdate = form.locator('[data-marker="birthdate-input"]');
    this.submitButton = form.locator('[data-marker="submit-button"]');
  }

  async register({ firstName, lastName, email, password, birthdate }) {
    await this.firstName.fill(firstName);
    await this.lastName.fill(lastName);
    await this.email.fill(email);
    await this.password.fill(password);
    await this.confirmPassword.fill(password);
    await this.birthdate.fill(birthdate);
    await this.submitButton.click();
    await this.page.waitForURL('/');
  }
}
