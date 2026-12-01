import { randomUUID } from 'node:crypto';
import { loadCredentials } from '../../configs/environment.js';
import { test, expect } from '../../fixtures/auth.fixture.js';
import { LoginPopupPage } from '../../pages/loginPopupPage.js';
import { MainPage } from '../../pages/mainPage.js';
import { ProfilePage } from '../../pages/profilePage.js';
import { RegistrationPage } from '../../pages/registrationPage.js';

test('пустая форма входа показывает ошибки Email и пароля', async ({ page }) => {
  const main = new MainPage(page);
  const popup = new LoginPopupPage(page);
  await main.open();
  await main.openLogin();

  await popup.submit();

  await expect(popup.emailError).toBeVisible();
  await expect(popup.emailError).toHaveText('Email обязателен');
  await expect(popup.passwordError).toBeVisible();
  await expect(popup.passwordError).toHaveText('Пароль обязателен');
});

test('вход через API открывает профиль с email учебного аккаунта', async ({ authedPage }) => {
  const main = new MainPage(authedPage);
  const profile = new ProfilePage(authedPage);
  const { email } = loadCredentials();

  await main.openProfile();

  await expect(profile.email).toBeVisible();
  await expect(profile.email).toHaveText(email);
});

test('регистрация через форму показывает новый email в профиле', async ({ page }) => {
  const main = new MainPage(page);
  const popup = new LoginPopupPage(page);
  const registration = new RegistrationPage(page);
  const profile = new ProfilePage(page);
  const user = {
    firstName: 'Иван',
    lastName: 'Соколов',
    email: `qa-ui-${randomUUID()}@example.com`,
    password: `Qa9-${randomUUID()}`,
    birthdate: '2000-05-14',
  };
  await main.open();
  await main.openLogin();

  await popup.openRegistration();
  await registration.register(user);
  await main.openProfile();

  await expect(profile.email).toBeVisible();
  await expect(profile.email).toHaveText(user.email);
});
