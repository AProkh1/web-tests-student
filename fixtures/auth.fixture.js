import { test as base, expect } from '@playwright/test';
import { loadCredentials } from '../configs/environment.js';
import { applyAuthToLocalStorage, login } from '../helpers/auth.js';

export const test = base.extend({
  auth: async ({ request }, use) => {
    await use(await login(request, loadCredentials()));
  },

  authedPage: async ({ page, auth }, use) => {
    await applyAuthToLocalStorage(page, auth);
    await use(page);
  },
});

export { expect };
