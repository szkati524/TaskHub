import { Page } from '@playwright/test';

export const TOKEN_STORAGE_KEY = 'taskhub_jwt_token';
export const USER_STORAGE_KEY = 'taskhub_auth_user';

export async function clearAuthSession(page: Page) {
  await page.addInitScript(
    ({ tokenKey, userKey }) => {
      window.localStorage.removeItem(tokenKey);
      window.localStorage.removeItem(userKey);
      window.sessionStorage.clear();
    },
    { tokenKey: TOKEN_STORAGE_KEY, userKey: USER_STORAGE_KEY }
  );
}

export async function seedAuthSession(
  page: Page,
  options?: {
    token?: string;
    username?: string;
    role?: 'ROLE_EMPLOYEE' | 'ROLE_PM' | 'ROLE_ADMIN';
  }
) {
  const token = options?.token ?? 'e2e-jwt-token';
  const username = options?.username ?? 'jan_kowalski';
  const role = options?.role ?? 'ROLE_EMPLOYEE';

  await page.addInitScript(
    ({ tokenKey, userKey, tokenValue, userValue }) => {
      window.localStorage.setItem(tokenKey, tokenValue);
      window.localStorage.setItem(userKey, JSON.stringify(userValue));
    },
    {
      tokenKey: TOKEN_STORAGE_KEY,
      userKey: USER_STORAGE_KEY,
      tokenValue: token,
      userValue: { username, role },
    }
  );
}