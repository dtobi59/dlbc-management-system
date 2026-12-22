import {test, expect} from '@playwright/test';

test.beforeEach(async ({page}) => {
  await page.addInitScript(() => localStorage.setItem('sb-synthetic-auth-token', JSON.stringify({
    access_token:'synthetic', refresh_token:'fixture', expires_at: Math.floor(Date.now()/1000)+3600, user:{id:'fixture'}
  })));
  await page.route('https://synthetic.invalid/**', route => route.fulfill({status:204}));
});

const state = {version:0, actor:{id:'fixture',role:'public_member',name:'Creator',permissions:['user.create']},
  data:{attendance:[],people:[],newcomers:[],plansByYear:{},activityLog:[],weeklyServices:[],rosters:[],faPolicy:{canEdit:false,restrictedModules:{}}}};

test('creator invites a member without role controls', async ({page}) => {
  await page.route('**/test-api/state', route => route.fulfill({json:state}));
  let sent;
  await page.route('**/test-api/users', route => {
    sent = route.request().postDataJSON();
    return route.fulfill({status:201,json:{id:'new'}});
  });
  await page.goto('/');
  await page.getByText('User Management',{exact:true}).click();
  await expect(page.locator('select[name=role]')).toHaveCount(0);
  await page.getByLabel('Full name').fill('Test Member');
  await page.getByLabel('Email address').fill('test@example.org');
  await page.getByText('Send invitation',{exact:true}).click();
  await expect(page.getByRole('status')).toContainText('Invitation requested');
  expect(sent).toEqual({name:'Test Member',email:'test@example.org'});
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
  await expect(picker.locator('option')).toHaveText(['Unassigned','Ada Minister','Ben Worker']);
  await picker.selectOption('Ada Minister');
  await expect(picker).toHaveValue('Ada Minister');
});
