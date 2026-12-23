import {test, expect} from '@playwright/test';

test.beforeEach(async ({page}) => {
  await page.addInitScript(() => localStorage.setItem('sb-synthetic-auth-token', JSON.stringify({
    access_token:'synthetic', refresh_token:'fixture', expires_at: Math.floor(Date.now()/1000)+3600, user:{id:'fixture'}
  })));
  await page.route('https://synthetic.invalid/**', route => route.fulfill({status:204}));
});

const state = {version:0, actor:{id:'fixture',role:'public_member',name:'Creator',permissions:['user.create']},
  data:{attendance:[],people:[],newcomers:[],plansByYear:{},activityLog:[],weeklyServices:[],rosters:[],faPolicy:{canEdit:false,restrictedModules:{}}}};

test('creator invites a worker without role controls', async ({page}) => {
  await page.route('**/test-api/state', route => route.fulfill({json:state}));
  let sent;
  await page.route('**/test-api/users', route => {
    sent = route.request().postDataJSON();
    return route.fulfill({status:201,json:{id:'new'}});
  });
  await page.goto('/');
  await page.getByText('Workers, Access & Audit',{exact:true}).click();
  await expect(page.locator('select[name=role]')).toHaveCount(0);
  await page.getByLabel('Full name').fill('Test Member');
  await page.getByLabel('Email address').fill('test@example.org');
  await page.getByLabel('Location',{exact:true}).selectOption('Warsaw');
  await page.getByText('Send invitation',{exact:true}).click();
  await expect(page.getByRole('status')).toContainText('Invitation requested');
  expect(sent).toEqual({name:'Test Member',email:'test@example.org',details:{location:'Warsaw'}});
});

test('first login requires matching passwords and returns to sign in', async ({page}) => {
  await page.route('**/test-api/state', route => route.fulfill(route.request().headers().authorization ?
    {status:428,json:{detail:'Setup required'}} : {json:{...state,actor:{role:'public_member'}}}));
  await page.route('**/test-api/me/password', route => route.fulfill({json:{ok:true}}));
  await page.goto('/?setup=password');
  await page.getByLabel('New password').fill('synthetic-password');
  await page.getByLabel('Confirm password').fill('different-password');
  await page.getByText('Save password').click();
  await expect(page.getByRole('alert')).toContainText('do not match');
  await page.getByLabel('Confirm password').fill('synthetic-password');
  await page.getByText('Save password').click();
  await expect(page.getByText(/Password saved/)).toBeVisible();
});

test('roster lists workers including ministers and excludes ordinary members', async ({page}) => {
  const people = [
    ...Array.from({length:498}, (_, i) => ({id:'w'+i,fullName:'Worker '+i,category:'Worker',units:[]})),
    {id:'m',fullName:'Ada Minister',category:'Worker',units:['Ministers']},
    {id:'w',fullName:'Ben Worker',category:'Worker',units:['Choir']},
    {id:'p',fullName:'Chris Member',category:'Member',units:[]}
  ];
  const snapshot = {...state, actor:{id:'fixture',role:'head_pastor',name:'Admin'}, data:{...state.data,people}};
  await page.route('**/test-api/state', route => route.fulfill({json:snapshot}));
  await page.goto('/');
  await page.getByText('Ministering Rosters',{exact:true}).first().click();
  await page.getByText('Create New Roster').click();
  const picker = page.getByLabel('Minister or worker for slot 1');
  await picker.click();
  await expect(page.getByRole('status')).toContainText('500 matching workers');
  await picker.fill('MIN ada');
  await page.getByRole('option',{name:'Ada Minister'}).click();
  await expect(picker).toHaveValue('Ada Minister');
  await picker.fill('Chris');
  await expect(page.getByRole('status')).toHaveText('No matching workers');
  await picker.press('Escape');
  await expect(picker).toHaveValue('Ada Minister');
  await picker.fill('497');
  await picker.press('Enter');
  await expect(picker).toHaveValue('Worker 497');
  await page.getByLabel('Clear worker for slot 1').click();
  await expect(picker).toHaveValue('');
});

test('Head Pastor creates a worker with email and role in one submission', async ({page}) => {
  const snapshot = {...state, actor:{id:'fixture',role:'head_pastor',name:'Admin'}};
  await page.route('**/test-api/state', route => route.fulfill({json:snapshot}));
  let sent;
  await page.route('**/test-api/users', route => {
    if (route.request().method() === 'GET') return route.fulfill({json:[]});
    sent = route.request().postDataJSON();
    return route.fulfill({status:201,json:{id:'new',workerId:'worker'}});
  });
  await page.goto('/');
  await page.getByText('Workers, Access & Audit',{exact:true}).click();
  await page.getByLabel('Classification',{exact:true}).selectOption('Member');
  await expect(page.getByLabel('Worker email')).toHaveCount(0);
  await page.getByLabel('Classification',{exact:true}).selectOption('Worker');
  const form = page.locator('form').filter({hasText:'Save worker and invite'});
  for (const input of await form.locator('input[type=text][required]').all()) await input.fill('Test');
  await expect(form.getByLabel('Location').locator('option')).toHaveText(['Select location','Warsaw','Gliwice']);
  await form.getByLabel('Location').selectOption('Gliwice');
  await page.getByPlaceholder('Type full name...').fill('Test Worker');
  await page.getByLabel('Worker email').fill('worker@example.org');
  await form.locator('select[name=role]').selectOption('full_access');
  await page.getByText('Save worker and invite',{exact:true}).click();
  await expect(page.getByRole('status')).toContainText('Worker saved');
  expect(sent).toMatchObject({name:'Test Worker',email:'worker@example.org',role:'full_access',details:{phone:'Test',location:'Gliwice'}});
});

test('Head Pastor adds a location shared with the roster builder', async ({page}) => {
  const snapshot = {...state, actor:{id:'fixture',role:'head_pastor',name:'Admin'},locations:['Warsaw','Gliwice']};
  await page.route('**/test-api/state', route => route.fulfill({json:snapshot}));
  await page.route('**/test-api/users', route => route.fulfill({json:[]}));
  await page.route('**/test-api/locations', route => {
    const {name} = route.request().postDataJSON();
    snapshot.locations.push(name);
    snapshot.version++;
    return route.fulfill({status:201,json:{name,locations:snapshot.locations}});
  });
  await page.goto('/');
  await page.getByText('Workers, Access & Audit',{exact:true}).click();
  await page.getByText('Manage locations (2)').click();
  await page.getByLabel('New location').fill('Krakow');
  await page.getByText('Add location',{exact:true}).click();
  await expect(page.getByText('Krakow added.')).toBeVisible();
  await page.getByText('Ministering Rosters',{exact:true}).first().click();
  await page.getByText('Create New Roster').click();
  await page.getByRole('combobox',{name:'Location',exact:true}).selectOption('Krakow');
});
