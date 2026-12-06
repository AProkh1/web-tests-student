import { test, expect } from '../../fixtures/advertisements.fixture.js';
import { FavoritesPage } from '../../pages/favoritesPage.js';
import { MainPage } from '../../pages/mainPage.js';

test('при первом посещении гостевое избранное пусто', async ({ page }) => {
  const main = new MainPage(page);
  const favorites = new FavoritesPage(page);
  await main.open();
  await main.openFavorites();

  await expect(favorites.heading).toHaveText('Избранное');
  await expect(favorites.heading).toBeVisible();
  await expect(favorites.empty).toBeVisible();
  await expect(favorites.cards).toHaveCount(0);
});

test('сердечко в каталоге добавляет выбранное объявление в избранное', async ({ page, createAd }) => {
  const ad = await createAd();
  const main = new MainPage(page);
  const favorites = new FavoritesPage(page);
  await main.open();
  await main.addToFavorites(ad.title);
  await expect(main.favoriteButton(ad.title)).toHaveAttribute('aria-pressed', 'true');

  await main.openFavorites();
  await expect(favorites.card(ad.title)).toBeVisible();
  await expect(favorites.cardLink(ad.title)).toHaveAttribute('href', `/advertisements/${ad.id}`);
});

test('после обновления страницы карточка и выбранное сердечко сохраняются', async ({ page, createAd }) => {
  const ad = await createAd();
  const main = new MainPage(page);
  const favorites = new FavoritesPage(page);
  await main.open();
  await main.addToFavorites(ad.title);
  await main.openFavorites();
  await expect(favorites.card(ad.title)).toBeVisible();

  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(favorites.cardLink(ad.title)).toHaveAttribute('href', `/advertisements/${ad.id}`);
  await expect(favorites.favoriteButton(ad.title)).toHaveAttribute('aria-pressed', 'true');
});

test('удаление из избранного снимает сердечко в каталоге', async ({ page, createAd }) => {
  const ad = await createAd();
  const main = new MainPage(page);
  const favorites = new FavoritesPage(page);
  await main.open();
  await main.addToFavorites(ad.title);
  await main.openFavorites();
  await favorites.favoriteButton(ad.title).click();

  await expect(favorites.empty).toBeVisible();
  await expect(favorites.cards).toHaveCount(0);
  await main.open();
  await main.searchByFullTitle(ad.title);
  await expect(main.favoriteButton(ad.title)).toHaveAttribute('aria-pressed', 'false');
});

test('поиск без совпадений скрывает обе карточки до очистки строки', async ({ page, createAd }) => {
  const first = await createAd();
  const second = await createAd();
  const main = new MainPage(page);
  const favorites = new FavoritesPage(page);
  await main.open();
  await main.addToFavorites(first.title);
  await main.addToFavorites(second.title);
  await main.openFavorites();
  await expect(favorites.cards).toHaveCount(2);

  await favorites.search('велосипед');
  await expect(favorites.empty).toBeVisible();
  await expect(favorites.cards).toHaveCount(0);

  await favorites.search('');
  await expect(favorites.cards).toHaveCount(2);
  for (const ad of [first, second]) {
    await expect(favorites.card(ad.title)).toBeVisible();
    await expect(favorites.favoriteButton(ad.title)).toHaveAttribute('aria-pressed', 'true');
  }
});
