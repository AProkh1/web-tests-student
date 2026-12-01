import { baseURL } from '../configs/environment.js';

export async function login(request, credentials) {
  const response = await request.post('/api/v1/auth/login', { data: credentials });
  if (!response.ok()) {
    throw new Error(`Не удалось войти в Testboard (HTTP ${response.status()})`);
  }
  return response.json();
}

export async function applyAuthToLocalStorage(page, auth) {
  await page.addInitScript(({ origin, user, token }) => {
    if (location.origin !== origin) return;

    localStorage.setItem('auth-storage', JSON.stringify({ state: { user, token }, version: 0 }));
    localStorage.setItem('auth_user', JSON.stringify(user));
    localStorage.setItem('auth_token', token);
  }, { origin: new URL(baseURL).origin, user: auth.user, token: auth.token });

  await page.goto('/', { waitUntil: 'domcontentloaded' });
}
