import { expect, test, type Page, type Route } from '@playwright/test';

const TOKEN_STORAGE_KEY = 'taskhub_jwt_token';
const USER_STORAGE_KEY = 'taskhub_auth_user';

type Role = 'ROLE_EMPLOYEE' | 'ROLE_PM' | 'ROLE_ADMIN';

type TaskDto = {
  id: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  category: string;
  assigneeId: number;
  assigneeUsername: string;
  reporterUsername: string;
  createdAt: string;
  updatedAt: string;
};

type CommentDto = {
  id: number;
  content: string;
  authorUsername: string;
  createdAt: string;
};

async function clearAuthSession(page: Page) {
  await page.addInitScript(
    ({ tokenKey, userKey }) => {
      window.localStorage.removeItem(tokenKey);
      window.localStorage.removeItem(userKey);
      window.sessionStorage.clear();
    },
    { tokenKey: TOKEN_STORAGE_KEY, userKey: USER_STORAGE_KEY }
  );
}

async function seedAuthSession(
  page: Page,
  options?: {
    token?: string;
    username?: string;
    role?: Role;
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

const sampleTasks: TaskDto[] = [
  {
    id: 1,
    title: 'Naprawić błąd logowania',
    description: 'Obsługa wygasłego tokenu JWT',
    status: 'OPEN',
    priority: 'HIGH',
    category: 'Auth',
    assigneeId: 10,
    assigneeUsername: 'jan_kowalski',
    reporterUsername: 'admin_user',
    createdAt: '2026-12-20T10:00:00',
    updatedAt: '2026-12-20T10:00:00',
  },
];

function isApiPath(urlString: string, suffix: string): boolean {
  const { pathname } = new URL(urlString);
  return pathname === `/api${suffix}` || pathname.endsWith(`/api${suffix}`);
}

async function fulfillJson(route: Route, status: number, body: unknown) {
  await route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
  });
}

async function registerTaskRoutes(
  page: Page,
  options: {
    getTasks: () => TaskDto[];
    onStatusChange?: (taskId: number, status: string) => TaskDto | undefined;
    commentsByTaskId?: Record<number, CommentDto[]>;
    authorUsername?: string;
  }
) {
  const {
    getTasks,
    onStatusChange,
    commentsByTaskId = {},
    authorUsername = 'jan_kowalski',
  } = options;

  await page.route(
    (url) => url.pathname.includes('/api/'),
    async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      const { pathname } = url;

      if (isApiPath(req.url(), '/users') && req.method() === 'GET') {
        await fulfillJson(route, 200, []);
        return;
      }

      const statusMatch = pathname.match(/\/api\/tasks\/(\d+)\/status$/);
      if (statusMatch) {
        const taskId = Number(statusMatch[1]);
        const nextStatus = url.searchParams.get('status') ?? 'RESOLVED';
        const updated = onStatusChange?.(taskId, nextStatus) ?? getTasks()[0];
        await fulfillJson(route, 200, updated);
        return;
      }

      const commentsMatch = pathname.match(/\/api\/tasks\/(\d+)\/comments$/);
      if (commentsMatch) {
        const taskId = Number(commentsMatch[1]);
        const list = (commentsByTaskId[taskId] ??= []);

        if (req.method() === 'GET') {
          await fulfillJson(route, 200, list);
          return;
        }

        if (req.method() === 'POST') {
          const body = req.postDataJSON() as { content: string };
          const created: CommentDto = {
            id: list.length + 101,
            content: body.content,
            authorUsername,
            createdAt: '2026-12-20T12:00:00',
          };
          list.push(created);
          await fulfillJson(route, 201, created);
          return;
        }
      }

      if (isApiPath(req.url(), '/tasks') && req.method() === 'GET') {
        await fulfillJson(route, 200, getTasks());
        return;
      }

      await route.fallback();
    }
  );
}

test.describe('TaskHub E2E', () => {
  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
  });

  test('przekierowuje na /login i po zalogowaniu wraca na /tasks', async ({ page }) => {
    page.on('pageerror', (error) => {
      throw error;
    });

    await clearAuthSession(page);

    await page.route(
      (url) => isApiPath(url.toString(), '/auth/login'),
      async (route) => {
        if (route.request().method() !== 'POST') {
          await route.fallback();
          return;
        }
        await fulfillJson(route, 200, {
          token: 'jwt-from-e2e',
          username: 'jan_kowalski',
          role: 'ROLE_EMPLOYEE',
        });
      }
    );

    await registerTaskRoutes(page, {
      getTasks: () => sampleTasks,
    });

    await page.goto('/tasks');
    await expect(page).toHaveURL(/\/login$/);

    await page.getByLabel('Nazwa użytkownika').fill('jan_kowalski');
    await page.getByLabel('Hasło').fill('TajneHaslo123!');
    await page.getByRole('button', { name: 'Zaloguj się' }).click();

    await expect(async () => {
      const auth = await page.evaluate(() => ({
        token: localStorage.getItem('taskhub_jwt_token'),
        user: localStorage.getItem('taskhub_auth_user'),
      }));
      expect(auth.token).toBe('jwt-from-e2e');
      expect(auth.user).not.toBeNull();
    }).toPass();

   
    const tasksLink = page.getByRole('main').getByRole('link', { name: 'Zadania',exact: true });
    if (await tasksLink.isVisible()) {
      await tasksLink.click();
    }

    await expect(page).toHaveURL(/\/tasks$/);
    await expect(page.getByText('Naprawić błąd logowania')).toBeVisible();
  });

  test('zmienia status zadania i dodaje komentarz w panelu szczegółów', async ({ page }) => {
    await seedAuthSession(page, {
      username: 'jan_kowalski',
      role: 'ROLE_EMPLOYEE',
    });

    let tasksState = [...sampleTasks];
    const commentsByTaskId: Record<number, CommentDto[]> = {
      1: [
        {
          id: 101,
          content: 'Pierwszy komentarz E2E',
          authorUsername: 'jan_kowalski',
          createdAt: '2026-12-20T11:00:00',
        },
      ],
    };

    await registerTaskRoutes(page, {
      getTasks: () => tasksState,
      commentsByTaskId,
      authorUsername: 'jan_kowalski',
      onStatusChange: (taskId, nextStatus) => {
        tasksState = tasksState.map((task) =>
          task.id === taskId ? { ...task, status: nextStatus } : task
        );
        return tasksState.find((task) => task.id === taskId);
      },
    });

    await page.goto('/tasks');
    await expect(page.getByText('Naprawić błąd logowania')).toBeVisible();

    await page.getByLabel('Zmień status zadania #1').selectOption('RESOLVED');
    await expect(page.getByLabel('Zmień status zadania #1')).toHaveValue('RESOLVED');

    await page.getByRole('button', { name: 'Szczegóły i komentarze' }).click();
    await expect(page.getByText('Pierwszy komentarz E2E')).toBeVisible();

    await page.getByLabel('Treść komentarza').fill('Komentarz dodany w Playwright');
    await page.getByRole('button', { name: 'Dodaj komentarz' }).click();
    await expect(page.getByText('Komentarz dodany w Playwright')).toBeVisible();
  });
});