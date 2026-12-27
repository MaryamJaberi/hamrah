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

const FORBIDDEN_KEYS = ['diet', 'allergy', 'dislikes', 'alcohol', 'smoke', 'weed', 'access', 'contact'];

test('A1: profile modal hides lifestyle questions and strips forbidden keys even from cached data', async ({ page }) => {
  let savedPayload: any = null;
  await page.route('**/api/d/profiles', async (route) => {
    if (route.request().method() === 'POST') {
      savedPayload = route.request().postDataJSON();
      await route.fulfill({ status: 200, json: { id: '11111111-1111-1111-1111-111111111111', edit_token: 'a'.repeat(32) } });
      return;
    }
    await route.fulfill({ status: 200, json: { recentMeetups: [] } });
  });
  await page.addInitScript(() => {
    localStorage.setItem('dh_guide_seen', '1');
    localStorage.setItem(
      'dh_last',
      JSON.stringify({
        name: 'سارا',
        data: {
          can_cities: ['rotterdam'],
          free_windows: ['sat:evening'],
          diet: ['vegan'],
          allergy: 'بادام',
          dislikes: 'تند',
          alcohol: 'drink',
          smoke: 'smoke',
          weed: 'use',
          access: 'بدون پله',
          contact: '@sara',
        },
        pub: ['diet', 'alcohol', 'smoke', 'weed', 'contact', 'activities'],
        saved: true,
      }),
    );
  });
  await page.goto('/d');
  await page.locator('#tb_prof_btn').click();
  await expect(page.locator('[data-pmsmoke]')).toHaveCount(0);
  await expect(page.locator('[data-pmalc]')).toHaveCount(0);
  await expect(page.locator('[data-pmweed]')).toHaveCount(0);
  await page.locator('#hp_save').click();
  await expect.poll(() => savedPayload).not.toBeNull();
  for (const k of FORBIDDEN_KEYS) {
    expect(savedPayload.data).not.toHaveProperty(k);
    expect(savedPayload.public_fields || []).not.toContain(k);
  }
});

test('A1: short 7-step form, private defaults, 18+ gate, /privacy link, and strips forbidden keys on submit', async ({ page }) => {
  let respondPayload: any = null;
  let profilePayload: any = null;
  await page.route('**/api/d/profiles*', async (route) => {
    if (route.request().method() === 'POST') {
      profilePayload = route.request().postDataJSON();
      await route.fulfill({ status: 200, json: { id: '22222222-2222-2222-2222-222222222222', edit_token: 'b'.repeat(32) } });
      return;
    }
    await route.fulfill({ status: 200, json: { recentMeetups: [] } });
  });
  await page.route('**/rest/v1/rpc/dh_get', async (route) => {
    await route.fulfill({
      status: 200,
      json: {
        code: 'short1',
        title: 'قهوه در روتردام',
        organizer_name: 'مریم',
        women_only: false,
        options: [{ d: '2027-01-10', s: 'عصر' }],
        count: 1,
        anon: [],
        people: [],
      },
    });
  });
  await page.route('**/rest/v1/rpc/dh_respond', async (route) => {
    respondPayload = route.request().postDataJSON();
    await route.fulfill({ status: 200, json: { edit_token: 'c'.repeat(32) } });
  });
  await page.addInitScript(() => {
    localStorage.setItem('dh_guide_seen', '1');
    localStorage.setItem(
      'dh_last',
      JSON.stringify({
        name: 'نیلوفر',
        data: {
          diet: ['halal'],
          allergy: 'گردو',
          dislikes: 'ماهی',
          alcohol: 'none_place',
          smoke: 'bothers',
          weed: 'not_near',
          access: 'پله نباشد',
          contact: '0612345678',
        },
        saved: false,
      }),
    );
  });

  await page.goto('/d/short1?form=1');
  // Step 1: hi (1 of 7) + /privacy link
  await expect(page.getByText('۱ از ۷')).toBeVisible();
  await expect(page.locator('a[href="/privacy"]').first()).toBeVisible();
  await page.locator('#f_name').fill('نیلوفر');
  await page.locator('#f_next').click();

  // Step 2: origin — private by default
  await expect(page.getByText('۲ از ۷')).toBeVisible();
  await expect(page.locator('[data-vis="origin"]')).not.toHaveClass(/\bon\b/);
  await page.locator('[data-k=rotterdam]').click();
  await page.locator('#f_next').click();

  // Step 3: modes — private by default
  await expect(page.getByText('۳ از ۷')).toBeVisible();
  await expect(page.locator('[data-vis="modes"]')).not.toHaveClass(/\bon\b/);
  await page.locator('[data-mode=ov]').click();
  await page.locator('#f_next').click();

  // Step 4: avail — private by default
  await expect(page.getByText('۴ از ۷')).toBeVisible();
  await expect(page.locator('[data-vis="avail"]')).not.toHaveClass(/\bon\b/);
  await page.locator('[data-av="0:yes"]').click();
  await page.locator('#f_next').click();

  // Step 5: activities
  await expect(page.getByText('۵ از ۷')).toBeVisible();
  await page.locator('#f_next').click();

  // Step 6: me — no contact field
  await expect(page.getByText('۶ از ۷')).toBeVisible();
  await expect(page.locator('#f_contact')).toHaveCount(0);
  await page.locator('#f_next').click();

  // Step 7: review — no diet/life/more jump chips, 18+ gate required
  await expect(page.getByText('۷ از ۷')).toBeVisible();
  await expect(page.locator('[data-jump="diet"]')).toHaveCount(0);
  await expect(page.locator('[data-jump="life"]')).toHaveCount(0);
  await expect(page.locator('[data-jump="more"]')).toHaveCount(0);

  // Submitting without 18+ must be blocked
  await page.locator('#f_next').click();
  await expect(page.locator('#f_err')).toContainText('۱۸ سال یا بیشتر');
  expect(respondPayload).toBeNull();

  // Tick 18+ and submit
  await page.locator('#f_adult').check();
  await page.locator('#f_next').click();
  await expect.poll(() => respondPayload).not.toBeNull();
  await expect.poll(() => profilePayload).not.toBeNull();

  for (const k of FORBIDDEN_KEYS) {
    expect(respondPayload.p_data).not.toHaveProperty(k);
    expect(respondPayload.p_public || []).not.toContain(k);
    expect(profilePayload.data).not.toHaveProperty(k);
    expect(profilePayload.public_fields || []).not.toContain(k);
  }
  // Age confirmation is not stored; origin/modes/avail stay private by default
  expect(respondPayload.p_data).not.toHaveProperty('adult');
  expect(respondPayload.p_data).not.toHaveProperty('isAdult');
  expect(respondPayload.p_public || []).not.toContain('origin');
  expect(respondPayload.p_public || []).not.toContain('modes');
  expect(respondPayload.p_public || []).not.toContain('avail');
});

test('A1: legacy dh_last with origin/modes/avail in pub starts private, opt-in persists after A1, and edit keeps existing pub', async ({ page }) => {
  const respondPayloads: any[] = [];
  await page.route('**/api/d/profiles*', async (route) => {
    if (route.request().method() === 'POST') {
      await route.fulfill({ status: 200, json: { id: '33333333-3333-3333-3333-333333333333', edit_token: 'd'.repeat(32) } });
      return;
    }
    await route.fulfill({ status: 200, json: { recentMeetups: [] } });
  });
  await page.route('**/rest/v1/rpc/dh_get', async (route) => {
    const req = route.request().postDataJSON() || {};
    const code = req.p_code || 'leg1';
    await route.fulfill({
      status: 200,
      json: {
        code,
        title: code === 'leg2' ? 'دورهمی دوم آزمایشی' : 'دورهمی آزمایشی',
        organizer_name: 'مریم',
        women_only: false,
        options: [{ d: '2027-01-12', s: 'عصر' }],
        count: 1,
        anon: [],
        people: [],
      },
    });
  });
  await page.route('**/rest/v1/rpc/dh_respond', async (route) => {
    respondPayloads.push(route.request().postDataJSON());
    await route.fulfill({ status: 200, json: { edit_token: 'e'.repeat(32) } });
  });
  await page.route('**/rest/v1/rpc/dh_mine', async (route) => {
    await route.fulfill({
      status: 200,
      json: {
        id: '44444444-4444-4444-4444-444444444444',
        name: 'مینا',
        data: { origin: { key: 'rotterdam', fa: 'روتردام', lat: 51.9244, lng: 4.469 }, modes: ['ov'], avail: { 0: 'yes' } },
        public_fields: ['origin', 'modes', 'avail'],
      },
    });
  });

  // Seed legacy dh_last (no pub_v) with origin, modes, avail in pub
  await page.goto('/d');
  await page.evaluate(() => {
    localStorage.setItem('dh_guide_seen', '1');
    localStorage.setItem(
      'dh_last',
      JSON.stringify({
        name: 'مینا',
        data: {
          origin: { key: 'rotterdam', fa: 'روتردام', lat: 51.9244, lng: 4.469 },
          modes: ['ov'],
          activities: ['cafe'],
        },
        pub: ['origin', 'can_cities', 'modes', 'avail', 'free_windows', 'activities'],
        saved: true,
      }),
    );
  });

  // 1) Fresh answer with legacy dh_last: quick mode opens hi -> avail -> review, and origin/modes/avail must start private
  await page.goto('/d/leg1?form=1');
  await page.locator('#f_next').click(); // hi -> avail
  await expect(page.locator('[data-vis="avail"]')).not.toHaveClass(/\bon\b/);
  await page.locator('[data-av="0:yes"]').click();
  await page.locator('#f_next').click(); // avail -> review

  // Jump to origin and modes: both must start private despite legacy dh_last.pub
  await page.locator('[data-jump="origin"]').click();
  await expect(page.locator('[data-vis="origin"]')).not.toHaveClass(/\bon\b/);
  // User explicitly turns origin visibility ON after this change
  await page.locator('[data-vis="origin"]').click();
  await expect(page.locator('[data-vis="origin"]')).toHaveClass(/\bon\b/);
  await page.locator('#f_next').click(); // origin -> modes
  await expect(page.locator('[data-vis="modes"]')).not.toHaveClass(/\bon\b/);
  await page.locator('#f_next').click(); // modes -> avail
  await expect(page.locator('[data-vis="avail"]')).not.toHaveClass(/\bon\b/);
  await page.locator('#f_next').click(); // avail -> activities
  await page.locator('#f_next').click(); // activities -> me
  await page.locator('#f_next').click(); // me -> review
  await page.locator('#f_adult').check();
  await page.locator('#f_next').click();
  await expect.poll(() => respondPayloads.length).toBe(1);

  expect(respondPayloads[0].p_public).toContain('origin');
  expect(respondPayloads[0].p_public).not.toContain('modes');
  expect(respondPayloads[0].p_public).not.toContain('avail');

  // 2) Next fresh answer on a second meetup: user's post-A1 opt-in for origin stays ON, modes/avail stay OFF
  await page.goto('/d/leg2?form=1');
  await page.locator('#f_next').click(); // hi -> avail
  await expect(page.locator('[data-vis="avail"]')).not.toHaveClass(/\bon\b/);
  await page.locator('[data-av="0:yes"]').click();
  await page.locator('#f_next').click(); // avail -> review
  await page.locator('[data-jump="origin"]').click();
  await expect(page.locator('[data-vis="origin"]')).toHaveClass(/\bon\b/);

  // 3) Editing an existing answer (leg1, which has dh_leg1.edit saved) preserves dh_mine's public_fields unchanged
  await page.goto('/d/leg1?form=1');
  await page.locator('#f_next').click(); // hi -> origin
  await expect(page.locator('[data-vis="origin"]')).toHaveClass(/\bon\b/);
  await page.locator('#f_next').click(); // origin -> modes
  await expect(page.locator('[data-vis="modes"]')).toHaveClass(/\bon\b/);
  await page.locator('#f_next').click(); // modes -> avail
  await expect(page.locator('[data-vis="avail"]')).toHaveClass(/\bon\b/);
});
