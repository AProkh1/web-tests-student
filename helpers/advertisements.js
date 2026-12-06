import { readFile } from 'node:fs/promises';

export const advertisementPath = '/api/v1/advertisement';
export const photoFile = new URL('../assets/test-photo.png', import.meta.url);

export async function createAdvertisement(request, token, data) {
  const response = await request.post(advertisementPath, {
    headers: { Authorization: `Bearer ${token}` },
    multipart: {
      ...data,
      photos: { name: 'test-photo.png', mimeType: 'image/png', buffer: await readFile(photoFile) },
    },
  });
  if (response.status() !== 201) {
    throw new Error(`Не удалось создать объявление «${data.title}» (HTTP ${response.status()})`);
  }
  return response.json();
}

export async function deleteOwnedAdvertisement(request, auth, id) {
  const options = { params: { id }, headers: { Authorization: `Bearer ${auth.token}` } };
  const response = await request.get(advertisementPath, options);
  if (response.status() === 404) return;
  if (!response.ok()) {
    throw new Error(`Не удалось проверить владельца объявления ${id} (HTTP ${response.status()})`);
  }
  const ad = await response.json();
  if (!auth.user.id || ad.user_id !== auth.user.id || ad.id !== id) {
    throw new Error(`Отмена удаления: ID или владелец объявления ${id} не совпал`);
  }
  const deletion = await request.delete(advertisementPath, options);
  if (deletion.status() !== 204) {
    throw new Error(`Не удалось удалить объявление ${id} (HTTP ${deletion.status()})`);
  }
}
