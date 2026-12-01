import { BasePage } from './basePage.js';

export class ProfilePage extends BasePage {
  constructor(page) {
    super(page);
    this.email = page.getByRole('main').locator('span:text-is("Email:") + span');
  }
}
