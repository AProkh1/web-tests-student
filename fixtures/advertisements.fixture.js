import { randomUUID } from 'node:crypto';
import { test as base, expect } from './auth.fixture.js';
import { advertisementPath, createAdvertisement, deleteOwnedAdvertisement } from '../helpers/advertisements.js';

function lamp() {
  return {
    title: `Лампа ${randomUUID()}`,
    description: 'Настольная лампа с керамическим основанием.',
    price: 850,
    quantity: 3,
  };
}

export const test = base.extend({
  adData: async ({}, use) => {
    await use(lamp());
  },

  createdIds: async ({ request, auth }, use) => {
    const ids = new Set();
    try {
      await use(ids);
    } finally {
      const results = await Promise.allSettled(
        Array.from(ids, id => deleteOwnedAdvertisement(request, auth, id)),
      );
      const errors = results.filter(result => result.status === 'rejected');
      if (errors.length) throw new Error(errors.map(result => result.reason.message).join('\n'));
    }
  },

  createAd: async ({ request, auth, createdIds }, use) => {
    await use(async () => {
      const data = lamp();
      const { id } = await createAdvertisement(request, auth.token, data);
      createdIds.add(id);
      return { ...data, id };
    });
  },

  publicationRequests: async ({ authedPage, createdIds }, use) => {
    const urls = [];
    const pending = [];
    const errors = [];

    async function rememberId(request) {
      const response = await request.response();
      if (response?.ok()) createdIds.add((await response.json()).id);
    }

    function onRequest(request) {
      if (request.method() === 'POST' && new URL(request.url()).pathname === advertisementPath) {
        urls.push(request.url());
        pending.push(rememberId(request).catch(error => errors.push(error)));
      }
    }

    authedPage.on('request', onRequest);
    try {
      await use(urls);
    } finally {
      authedPage.off('request', onRequest);
      await Promise.all(pending);
      if (errors.length) throw errors[0];
    }
  },
});

export { expect };
