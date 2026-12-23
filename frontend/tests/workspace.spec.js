import { test, expect } from '@playwright/test';

const sections = [
  'Ministering Rosters',
  'Strategic Plan',
  'Attendance & Services',
  'Newcomers & Follow-Up',
  'Growth & Service Analytics',
  'Workers, Access & Audit',
  'Overview',
];
for (const width of [390, 1440]) {
  test('workspace navigation and roster draft at ' + width, async ({ page }, info) => {
    test.setTimeout(90000);
    const failures = [];
    page.on('pageerror', (error) => failures.push(error.message));
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() =>
      localStorage.setItem(
        'sb-synthetic-auth-token',
        JSON.stringify({
          access_token: 'synthetic',
          refresh_token: 'fixture',
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          user: { id: 'fixture' },
        })
      )
    );
    const data = {
      weeklyServices: [
        { id: 'a', name: 'Sunday Worship', schedule: 'Sunday at 10:00' },
        { id: 'b', name: 'Bible Study', schedule: 'Monday at 18:00' },
        { id: 'c', name: 'Prayer Meeting', schedule: 'Thursday at 18:00' },
      ],
      people: [
        {
          id: 'worker',
          category: 'Worker',
          fullName: 'Example Worker',
          location: 'Gliwice',
          units: ['Choir'],
        },
      ],
      attendance: [
        {
          id: '1',
          date: '2026-03-08',
          location: 'Warsaw',
          serviceType: 'Sunday Worship',
          adults: 41,
          children: 10,
          youths: 8,
          visitors: 1,
        },
      ],
      newcomers: [],
      activityLog: [],
      rosters: [],
      faPolicy: { canEdit: false, restrictedModules: {} },
      plansByYear: {
        2026: {
          theme: 'Walking in faith',
          noticeBoard: [
            {
              id: '1',
              date: '2026-03-08',
              title: 'Choir rehearsal',
              body: 'Please meet after the service in the main hall.',
              priority: 'Normal',
            },
          ],
        },
      },
    };
    await page.route('https://synthetic.invalid/**', (r) => r.fulfill({ status: 204 }));
    await page.route('**/test-api/state', (r) =>
      r.fulfill({
        json: {
          version: 0,
          actor: { id: 'fixture', name: 'Daniel', role: 'head_pastor' },
          locations: ['Warsaw', 'Gliwice'],
          data,
        },
      })
    );
    await page.route('**/test-api/users', (r) => r.fulfill({ json: [] }));
    await page.goto('/');
    await expect(page.getByText('Choir rehearsal')).toBeVisible();
    const logo = page.locator('.church-logo:visible').first();
    await expect(logo).toBeVisible();
    await logo.evaluate(img => img.decode());
    await expect(logo).toHaveAttribute('alt', 'Deeper Life Bible Church');
    await page.evaluate(() => document.fonts.ready);
    await page.locator('.landscape').evaluate((img) => img.decode());
    await page.screenshot({ path: info.outputPath('overview.png') });
    async function go(label) {
      if (width < 1101) await page.getByRole('button', { name: 'Open menu' }).click();
      await page.getByRole('navigation').getByRole('button', { name: label, exact: true }).click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(label);
      await expect(page.locator('main > section:visible h3:visible').first()).toBeVisible();
    }
    for (const label of sections) {
      await go(label);
      if (label === sections[0]) {
        await page.getByText('Create New Roster').click();
        await page.getByPlaceholder('Type service or program name...').fill('Draft service');
      }
      if (label === sections[4]) {
        for (const type of ['cohort_stack', 'service_compare', 'location_split', 'trend']) {
          await page.getByLabel('Chart type').selectOption(type);
          await expect(page.getByLabel('Chart type')).toHaveValue(type);
        }
      }
      if (label === sections[5]) await page.screenshot({ path: info.outputPath('directory.png') });
      expect
        .soft(await page.evaluate(() => document.documentElement.scrollWidth), label)
        .toBeLessThanOrEqual(width + 1);
    }
    await go(sections[0]);
    await expect(page.getByPlaceholder('Type service or program name...')).toHaveValue('Draft service');
    await page.route('**/test-api/modules/rosters', (route) =>
      route.fulfill({ status: 422, json: { detail: 'Check the assignment' } })
    );
    await page.getByRole('combobox', { name: 'Location', exact: true }).selectOption('Warsaw');
    await page.getByText('Publish Roster', { exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('Check the assignment');
    await expect(page.getByPlaceholder('Type service or program name...')).toHaveValue('Draft service');
    expect(failures).toEqual([]);
  });
}
