import { test, expect } from '@playwright/test';

const state = role => ({version: 0, actor: {role, name: ''}, data: {
  attendance: [], people: [], newcomers: [], plansByYear: {}, activityLog: [],
  weeklyServices: [], rosters: [], faPolicy: {canEdit: false, restrictedModules: {}}
}});

for (const width of [390, 1280]) {
  test('public navigation at ' + width, async ({page}) => {
    await page.setViewportSize({width, height: 844});
    await page.route('**/test-api/state', route => route.fulfill({json: state('public_member')}));
    await page.goto('/');
    await page.getByText('Special Entry', {exact:true}).click();
    await expect(page.locator('input[type=password]')).toBeVisible();
    await expect(page.getByText('Exit Admin')).toHaveCount(0);
  });
}

for (const expired of [false, true]) {
  test(expired ? 'expired session clears admin' : 'logout clears admin', async ({page}) => {
    await page.addInitScript(() => localStorage.setItem('sb-synthetic-auth-token', JSON.stringify({
      access_token:'synthetic', refresh_token:'fixture', expires_at: Math.floor(Date.now()/1000)+3600, user:{id:'fixture'}
    })));
    await page.route('https://synthetic.invalid/**', route => route.fulfill({status:204}));
    let reads=0;
    await page.route('**/test-api/state', route => {
      if (!route.request().headers().authorization) return route.fulfill({json:state('public_member')});
      if (expired && reads++) return route.fulfill({status:401,json:{detail:'Invalid session'}});
      return route.fulfill({json:state('head_pastor')});
    });
    await page.goto('/');
    await expect(page.getByText('Exit Admin')).toBeVisible();
    await page.getByText(expired ? 'Refresh shared records' : 'Exit Admin').click();
    await expect(page.getByText('Special Entry',{exact:true})).toBeVisible();
    await expect(page.getByText('Exit Admin')).toHaveCount(0);
  });
}
