import { test, expect } from '@playwright/test';

// Privacy rules of the Dorehami API. These need no test database.

test('the profile endpoint has no list of people and no lookup by name or email', async ({ request }) => {
  for (const q of ['', '?name=x', '?email=x@example.com']) {
    const res = await request.get(`/api/d/profiles${q}`);
    expect(res.ok()).toBeTruthy();
    expect(Object.keys(await res.json())).toEqual(['recentMeetups']);
  }
  const bad = await request.get('/api/d/profiles?id=not-an-id');
  expect(await bad.json()).toEqual({ profile: null });
  const guest = await request.get('/api/d/profiles?mine=1');
  expect(await guest.json()).toEqual({ profile: null });
});

test('matching needs an account', async ({ request }) => {
  const res = await request.post('/api/d/mutual-match', { data: { challenges: ['adhd'] } });
  expect(res.status()).toBe(401);
});

test('a failed delete is not reported as deleted', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.route('**/api/d/manage', (r) => r.fulfill({ status: 403, json: { error: 'forbidden' } }));
  await page.addInitScript(() => {
    localStorage.setItem('dh_guide_seen', '1');
    localStorage.setItem('dh_abc123', JSON.stringify({ title: 'قرار آزمایشی', admin: 'x' }));
  });
  await page.goto('/d');
  await page.locator('[data-feed-del="abc123"]').click();
  await expect(page.getByText('پاک نشد. دوباره امتحان کن.')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('dh_abc123'))).not.toBeNull();
});

test('guests get a login link instead of the matching button', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('dh_guide_seen', '1');
    localStorage.setItem('dh_last', JSON.stringify({ name: 'آزمایش', data: { free_windows: [] }, pub: [], saved: true }));
  });
  await page.goto('/d');
  await page.locator('#tb_prof_btn').click();
  await expect(page.locator('#hp_match_login')).toBeVisible();
  await expect(page.locator('#hp_match_btn')).toHaveCount(0);
});
