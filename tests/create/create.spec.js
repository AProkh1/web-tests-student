import { fileURLToPath } from 'node:url';
import { test, expect } from '../../fixtures/advertisements.fixture.js';
import { photoFile } from '../../helpers/advertisements.js';
import { AdDetailPage } from '../../pages/adDetailPage.js';
import { CreateAdPage } from '../../pages/createAdPage.js';
import { LoginPage } from '../../pages/loginPage.js';
import { MainPage } from '../../pages/mainPage.js';
import { ProfilePage } from '../../pages/profilePage.js';

const photoPath = fileURLToPath(photoFile);

test('опубликованное объявление видно в профиле, каталоге и карточке', async ({
  authedPage, adData, publicationRequests,
}) => {
  const form = new CreateAdPage(authedPage);
  const main = new MainPage(authedPage);
  const profile = new ProfilePage(authedPage);
  const detail = new AdDetailPage(authedPage);

  await form.open();
  await form.fill(adData, photoPath);
  await form.submit();
  await expect(form.form).toBeHidden();
  expect(publicationRequests, 'Один запрос на публикацию').toHaveLength(1);

  await main.openProfile();
  await expect(authedPage).toHaveURL('/my/profile');
  await profile.openMyAds();
  await expect(profile.adTitle(adData.title)).toBeVisible();

  await main.open();
  await main.searchByFullTitle(adData.title);
  await expect(main.cards).toHaveCount(1);
  await expect(main.card(adData.title)).toBeVisible();
  await main.cardLink(adData.title).click();

  await expect(detail.title).toHaveText(adData.title);
  await expect(detail.description).toHaveText(adData.description);
  await expect(detail.price).toHaveText(`${adData.price} ₽`);
  await expect(detail.quantity).toHaveText(`В наличии ${adData.quantity} шт.`);
  const photo = detail.photos.filter({ visible: true });
  await expect(photo).toHaveAccessibleName(`${adData.title} - фото 1`);
  await expect.poll(() => photo.evaluate(img => img.naturalWidth), {
    message: 'Фотография объявления загрузилась',
  }).toBeGreaterThan(0);
});

test('пустая форма остаётся открытой и показывает три обязательных поля', async ({
  authedPage, publicationRequests,
}) => {
  const form = new CreateAdPage(authedPage);
  await form.open();
  await form.submit();

  await expect(form.form).toBeVisible();
  await expect(form.error('Введите название объявления')).toBeVisible();
  await expect(form.error('Добавьте описание')).toBeVisible();
  await expect(form.error('Загрузите хотя бы одну фотографию')).toBeVisible();
  expect(publicationRequests, 'Запросы на публикацию пустой формы').toEqual([]);
});

for (const { name, values, error } of [
  {
    name: 'цена 1 000 001 ₽ не позволяет опубликовать объявление',
    values: { price: 1000001 },
    error: 'Цена не должна превышать 1 000 000 ₽',
  },
  {
    name: 'количество 101 не позволяет опубликовать объявление',
    values: { quantity: 101 },
    error: 'Количество не должно превышать 100',
  },
]) {
  test(name, async ({ authedPage, adData, publicationRequests }) => {
    const form = new CreateAdPage(authedPage);
    const ad = { ...adData, ...values };
    await form.open();
    await form.fill(ad, photoPath);
    await form.submit();

    await expect(form.error(error)).toBeVisible();
    await expect(form.title).toHaveValue(ad.title);
    await expect(form.description).toHaveValue(ad.description);
    await expect(form.price).toHaveValue(String(ad.price));
    await expect(form.quantity).toHaveValue(String(ad.quantity));
    await expect(form.photoPreview).toBeVisible();
    expect(publicationRequests, 'Запросы на публикацию при ошибке в форме').toEqual([]);
  });
}

test('гостя со страницы создания переводит на вход', async ({ page }) => {
  const form = new CreateAdPage(page);
  const login = new LoginPage(page);
  await form.open();

  await expect(page).toHaveURL('/auth/login');
  await expect(login.heading).toBeVisible();
  await expect(login.heading).toHaveText('Вход в аккаунт');
});
