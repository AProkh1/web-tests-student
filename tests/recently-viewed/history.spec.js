import { randomUUID } from 'node:crypto';
import { test, expect } from '../../fixtures/advertisements.fixture.js';
import { applyAuthToLocalStorage } from '../../helpers/auth.js';
import { AdDetailPage } from '../../pages/adDetailPage.js';
import { MainPage } from '../../pages/mainPage.js';
import { RecentlyViewedPage } from '../../pages/recentlyViewedPage.js';

async function viewFromCatalog(page, ad) {
  const main = new MainPage(page);
  await main.open();
  await main.searchByFullTitle(ad.title);
  await main.cardLink(ad.title).click();
  await expect(new AdDetailPage(page).title).toHaveText(ad.title);
}

test('гость меняет порядок просмотров и открывает нужное объявление из истории', async ({ page, createAd }) => {
  const a = await createAd();
  const b = await createAd();
  const history = new RecentlyViewedPage(page);
  // Порядок просмотров должен отличаться от порядка публикации.
  await viewFromCatalog(page, b);
  await viewFromCatalog(page, a);
  await history.openFromHeader();
  await expect(history.titles).toHaveText([a.title, b.title]);

  await history.sort.click();
  await expect(history.titles).toHaveText([b.title, a.title]);
  await history.cardLink(b.title).click();
  await expect(page).toHaveURL(`/advertisements/${b.id}`);
  await expect(new AdDetailPage(page).title).toHaveText(b.title);
});

test('повторный просмотр из истории поднимает карточку гостя без дубликата', async ({ page, createAd }) => {
  const a = await createAd();
  const b = await createAd();
  const history = new RecentlyViewedPage(page);
  await viewFromCatalog(page, a);
  await viewFromCatalog(page, b);
  await history.openFromHeader();
  await expect(history.titles).toHaveText([b.title, a.title]);

  await history.cardLink(a.title).click();
  await expect(new AdDetailPage(page).title).toHaveText(a.title);
  await history.openFromHeader();
  await expect(history.titles).toHaveText([a.title, b.title]);
});

test('после шести просмотров гость видит пять последних карточек', async ({ page, createAd }) => {
  test.slow();
  const ads = [];
  for (let i = 0; i < 6; i++) ads.push(await createAd());
  const history = new RecentlyViewedPage(page);
  for (const ad of ads.slice(0, 5)) await viewFromCatalog(page, ad);
  await history.openFromHeader();
  await expect(history.titles).toHaveText(ads.slice(0, 5).reverse().map(ad => ad.title));

  await viewFromCatalog(page, ads[5]);
  await history.openFromHeader();
  await expect(history.titles).toHaveText(ads.slice(1).reverse().map(ad => ad.title));
});

test('быстрое открытие шести прямых ссылок сохраняет последние пять видимых карточек', async ({ page, createAd }) => {
  test.slow();
  const ads = [];
  for (let i = 0; i < 6; i++) ads.push(await createAd());
  const detail = new AdDetailPage(page);
  for (const ad of ads) {
    await detail.open(`/advertisements/${ad.id}`);
    await expect(detail.title).toBeVisible();
    await expect(detail.title).toHaveText(ad.title);
  }

  const history = new RecentlyViewedPage(page);
  await history.openFromHeader();
  await expect(history.titles).toHaveText(ads.slice(1).reverse().map(ad => ad.title));
});

test('гостевая история и результат её очистки сохраняются после перезагрузки', async ({ page, createAd }) => {
  const ad = await createAd();
  const history = new RecentlyViewedPage(page);
  await page.goto('/');
  await history.openFromHeader();
  await expect(history.empty).toBeVisible();

  await viewFromCatalog(page, ad);
  await history.openFromHeader();
  await expect(history.titles).toHaveText([ad.title]);
  await page.reload();
  await expect(history.titles).toHaveText([ad.title]);

  await history.clear.click();
  await expect(history.empty).toBeVisible();
  await page.reload();
  await expect(history.empty).toBeVisible();
  await expect(history.cards).toHaveCount(0);
});

test('авторизованный пользователь видит свой просмотр в другом браузерном контексте', async ({
  page, browser, baseURL, request, createAd,
}) => {
  const ad = await createAd();
  const response = await request.post('/api/v1/auth/register', {
    data: { first_name: 'Тест', email: `qa-history-${randomUUID()}@example.com`, password: `Qa9-${randomUUID()}` },
  });
  expect(response.status()).toBe(201);
  const viewer = await response.json();
  await applyAuthToLocalStorage(page, viewer);
  await viewFromCatalog(page, ad);
  const history = new RecentlyViewedPage(page);
  await history.openFromHeader();
  await expect(history.titles).toHaveText([ad.title]);

  const second = await browser.newContext({ baseURL });
  try {
    const otherPage = await second.newPage();
    await applyAuthToLocalStorage(otherPage, viewer);
    const sameHistory = new RecentlyViewedPage(otherPage);
    await sameHistory.openFromHeader();
    await expect(sameHistory.titles).toHaveText([ad.title]);
    await expect(sameHistory.cardLink(ad.title)).toHaveAttribute('href', `/advertisements/${ad.id}`);
  } finally {
    await second.close();
  }
});
