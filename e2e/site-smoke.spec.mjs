import { expect, test } from '@playwright/test';

const publicPages = [
  ['/', 'The Area Boys'],
  ['/music', 'Our Music'],
  ['/memories', 'Memories'],
  ['/events', 'Events'],
  ['/updates', 'Updates & News'],
  ['/member/login', 'Sign in'],
  ['/admin/login', 'Sign in'],
];

for (const [path, expectedContent] of publicPages) {
  test(`${path} renders its main content`, async ({ page }) => {
    const response = await page.goto(path);

    expect(response?.status()).toBe(200);
    await expect(page.locator('main')).toContainText(expectedContent);
  });
}

test('first visit shows the boot sequence and remembers completion', async ({ page }) => {
  const bootStatus = page.getByRole('status', { name: /is starting/i });

  await page.goto('/');
  await expect(bootStatus).toBeVisible();
  await expect(bootStatus).toBeHidden({ timeout: 8000 });
  await expect
    .poll(async () => (await page.context().cookies()).some((cookie) => cookie.name === 'area-boys-booted'))
    .toBe(true);

  await page.reload();
  await expect(bootStatus).toHaveCount(0);
});

test('mobile navigation opens and follows a public link', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('status', { name: /is starting/i })).toBeHidden({ timeout: 8000 });

  await page.getByRole('button', { name: 'Open menu' }).click();
  const navigation = page.getByRole('dialog', { name: 'Site navigation' });
  await expect(navigation).toBeVisible();
  await navigation.getByRole('link', { name: 'Music' }).click();
  await expect(page).toHaveURL(/\/music$/);
  await expect(page.locator('main')).toContainText('Our Music');
});

test('invalid credentials are rejected without creating a session', async ({ page }) => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  await page.goto('/member/login');
  await page.getByRole('textbox', { name: 'Username or email' }).fill(`e2e-no-user-${suffix}`);
  await page.getByRole('textbox', { name: 'Password' }).fill(`invalid-${suffix}`);
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.locator('p[role="alert"]')).toHaveText('Invalid username or password', { timeout: 15000 });
  await expect(page).toHaveURL(/\/member\/login$/);
});

test('admin statistics are unavailable without authentication', async ({ page }) => {
  const response = await page.request.get('/api/admin/stats');

  expect([401, 403]).toContain(response.status());
});

test('story editor requires an admin session', async ({ page }) => {
  await page.goto('/admin/content/story');

  await expect(page).toHaveURL(/\/member\/login$/);
  await expect(page.locator('main')).toContainText('Sign in');
});

test('new admin management pages require an admin session', async ({ page }) => {
  for (const path of ['/admin/settings/navigation', '/admin/guestbook']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/member\/login$/);
  }
});

test('story management endpoints reject unauthenticated writes', async ({ page }) => {
  const requests = [
    page.request.post('/api/story', {
      data: { title: 'Unauthorized story', description: '', isActive: true, orderIndex: 0 },
    }),
    page.request.patch('/api/story/not-a-real-story', {
      data: { title: 'Unauthorized update' },
    }),
    page.request.post('/api/story/not-a-real-story/timeline', {
      data: {
        date: '2025-01-01',
        title: 'Unauthorized entry',
        description: 'This should not be created.',
      },
    }),
    page.request.patch('/api/story/timeline/not-a-real-entry', {
      data: { title: 'Unauthorized entry update' },
    }),
    page.request.delete('/api/story/timeline/not-a-real-entry'),
  ];
  const responses = await Promise.all(requests);

  expect(responses.map((response) => response.status())).toEqual([403, 403, 403, 403, 403]);
});

test('navigation and guestbook management endpoints reject unauthenticated writes', async ({ page }) => {
  const requests = [
    page.request.post('/api/navigation', {
      data: { name: 'unauthorized', label: 'Unauthorized', isActive: true, orderIndex: 0 },
    }),
    page.request.patch('/api/navigation/not-a-real-menu', {
      data: { label: 'Unauthorized update' },
    }),
    page.request.delete('/api/navigation/not-a-real-menu'),
    page.request.post('/api/navigation/not-a-real-menu/items', {
      data: { label: 'Unauthorized link', path: '/story' },
    }),
    page.request.patch('/api/navigation/items/not-a-real-link', {
      data: { label: 'Unauthorized update' },
    }),
    page.request.delete('/api/navigation/items/not-a-real-link'),
    page.request.patch('/api/guestbook/not-a-real-entry', {
      data: { isApproved: true },
    }),
    page.request.delete('/api/guestbook/not-a-real-entry'),
    page.request.post('/api/guestbook/not-a-real-entry/replies', {
      data: { message: 'Unauthorized reply' },
    }),
  ];
  const responses = await Promise.all(requests);

  expect(responses.map((response) => response.status())).toEqual(Array(9).fill(403));
});

test('memory uploads and member permission changes require authorization', async ({ page }) => {
  const responses = await Promise.all([
    page.request.post('/api/content/memories', {
      data: { title: 'Unauthorized memory', slug: 'unauthorized-memory', mainImageId: 'not-a-real-image' },
    }),
    page.request.patch('/api/members', {
      data: { userId: 'not-a-real-member', canUploadMemories: false },
    }),
  ]);

  expect(responses.map((response) => response.status())).toEqual([403, 403]);
});
