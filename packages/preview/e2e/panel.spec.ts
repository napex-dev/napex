// A component's page: what each tab, the bar and the dock do. The log holds the calls of the tests before in the same worker, so a test looks at its own, the last.
import { ACME, CARD, calls, choice, expect, expectChosen, more, open, pick, tab, test } from './preview.ts';

test('a call is listed with its result, arguments and debug lines', async ({ page, frame }) => {
  await open(page, CARD);
  await expect(frame.locator('.headline')).toContainText('Acme Industries');
  await calls(page).filter({ hasText: 'getAccount' }).first().click();
  await expect(page.getByText('"Name": "Acme Industries"')).toBeVisible();
  await tab(page, 'Arguments').click();
  await expect(page.getByText(`"accountId": "${ACME}"`)).toBeVisible();
  await tab(page, 'Debug').click();
  await expect(page.getByText(`getAccount ${ACME}`)).toBeVisible();
});

test('a failed call is marked and shows its message, and the filters narrow the list', async ({ page, frame }) => {
  await open(page, CARD);
  await frame.getByRole('button', { name: 'Rename' }).click();
  const failed = calls(page).filter({ hasText: 'rename' }).last();
  await expect(failed).toContainText('error');
  await failed.click();
  await expect(page.getByText('A name is needed').first()).toBeVisible();

  await choice(page, /^Errors/).click();
  await expect(calls(page).filter({ hasNotText: 'error' })).toHaveCount(0);
  await expect(failed).toBeVisible();
  await choice(page, /^All/).click();
  await page.getByLabel('Filter calls').fill('getacc');
  await expect(calls(page).filter({ hasText: 'getAccount' }).first()).toBeVisible();
  await expect(calls(page).filter({ hasText: 'rename' })).toHaveCount(0);
});

test('the arrow keys move through the calls', async ({ page, frame }) => {
  await open(page, CARD);
  await expect(calls(page).filter({ hasText: 'getAccount' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(calls(page)).toHaveCount(0);
  for (const count of [1, 2]) {
    await frame.getByRole('button', { name: 'Rename' }).click();
    await expect(calls(page)).toHaveCount(count);
  }
  const [first, second] = [calls(page).first(), calls(page).last()];
  await second.click();
  await page.keyboard.press('ArrowUp');
  await expect(first).toHaveAttribute('aria-selected', 'true');
  await expect(second).toHaveAttribute('aria-selected', 'false');
  await page.keyboard.press('ArrowDown');
  await expect(second).toHaveAttribute('aria-selected', 'true');
});

test('events are behind Show events, and Clear empties the list', async ({ page }) => {
  await open(page, CARD);
  await expect(calls(page).filter({ hasText: 'load:' })).toHaveCount(0);
  await page.getByRole('button', { name: /^Show \d+ events?$/ }).click();
  await expect(calls(page).filter({ hasText: 'load:' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(page.getByText('No calls yet.')).toBeVisible();
});

test('a method is mocked with an error, said in the bar, and is real again', async ({ page, frame }) => {
  await open(page, CARD);
  await tab(page, 'Mocks').click();
  await page.getByRole('button', { name: /getAccount/ }).click();
  await choice(page, 'Error').click();
  await page.getByLabel(/^Answer of .*getAccount$/).fill('The server is down');
  await page.getByLabel(/^Answer of .*getAccount$/).blur();
  await expect(frame.getByText('The server is down')).toBeVisible();
  await expect(page.getByRole('button', { name: /1 mocked/ })).toBeVisible();
  await expect(page).toHaveURL(/draft=/);
  await choice(page, 'Real').click();
  await expect(frame.locator('.headline')).toContainText('Acme Industries');
  await expect(page.getByRole('button', { name: /mocked/ })).toHaveCount(0);
});

test('an answer typed while the server is slow to take the one before is kept', async ({ page, frame }) => {
  await open(page, CARD);
  await page.route('**/api/draft', async (route) => {
    await new Promise((done) => setTimeout(done, 700));
    await route.continue();
  });
  await tab(page, 'Mocks').click();
  await page.getByRole('button', { name: /getAccount/ }).click();
  await choice(page, 'Error').click();
  const answer = page.getByLabel(/^Answer of .*getAccount$/);
  await answer.fill('Typed meanwhile');
  await expect(frame.getByText('Something went wrong')).toBeVisible();
  await expect(answer).toHaveValue('Typed meanwhile');
  await answer.blur();
  // Another method, before the server has taken this one: neither is lost.
  await page.getByRole('button', { name: /getContacts/ }).click();
  await page.getByRole('group', { name: /getContacts answers/ }).getByRole('button', { name: 'Error' }).click();
  await expect(frame.getByText('Typed meanwhile')).toBeVisible();
  await expect(page.getByRole('button', { name: /2 mocked/ })).toBeVisible();
  await expect(answer).toHaveValue('Typed meanwhile');
});

test('a result that is no JSON is refused at its field', async ({ page }) => {
  await open(page, CARD);
  await tab(page, 'Mocks').click();
  await page.getByRole('button', { name: /getAccount/ }).click();
  await choice(page, 'Result').click();
  const answer = page.getByLabel(/^Answer of .*getAccount$/);
  await expect(answer).toHaveValue(/Acme Industries/);
  await expect(page).toHaveURL(/draft=/);
  await answer.fill('{ not json');
  await answer.blur();
  await expect(async () => {
    expect(await answer.evaluate((e: HTMLTextAreaElement) => !e.checkValidity() || e.getAttribute('aria-invalid') === 'true')).toBe(true);
  }).toPass();
});

test('Mock this makes a call its own mock', async ({ page }) => {
  await open(page, CARD);
  await calls(page).filter({ hasText: 'getAccount' }).first().click();
  await page.getByRole('button', { name: 'Mock this' }).click();
  await expect(tab(page, 'Mocks')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByLabel(/^Answer of .*getAccount$/)).toHaveValue(/Acme Industries/);
  await expectChosen(choice(page, 'Result'));
});

test('a property is set on the running component and kept in the URL', async ({ page, frame }) => {
  await open(page, CARD);
  await frame.getByRole('button', { name: 'Count' }).click();
  await tab(page, 'Component').click();
  await page.getByLabel(/^Heading/).fill('Our accounts');
  await page.getByLabel(/^Heading/).blur();
  await expect(frame.getByText('Our accounts')).toBeVisible();
  // It kept its state: it was not made anew.
  await expect(frame.locator('.clicks')).toHaveText('1');
  await pick(page, /^Show contacts/, 'true');
  await expect(frame.getByText('Astrid Jensen')).toBeVisible();
  await expect(page).toHaveURL(/p\.heading=Our\+accounts/);
  await page.reload();
  await expect(frame.getByText('Astrid Jensen')).toBeVisible();
});

test('a record is found by name and shown', async ({ page, frame }) => {
  await open(page, CARD);
  await tab(page, 'Component').click();
  await page.getByLabel('Search records by name').fill('bor');
  await page.getByRole('button', { name: /Borealis Shipping/ }).click();
  await expect(frame.locator('.headline')).toContainText('Borealis Shipping');
  await expect(page).toHaveURL(/recordId=001000000000002AAA/);
});

test('calls run as a profile, said in the bar', async ({ page }) => {
  await open(page, CARD);
  await tab(page, 'User').click();
  await pick(page, 'Run calls as', 'A profile');
  await pick(page, 'Profile', 'Standard User');
  await page.getByRole('button', { name: 'Run as this' }).click();
  await expect(page).toHaveURL(/profile=Standard\+User/);
  await expect(page.getByRole('button', { name: /^As / })).toBeVisible();
  await pick(page, 'Run calls as', 'The project user');
  await expect(page.getByRole('button', { name: /^As / })).toHaveCount(0);
});

test('Reset data asks first, then goes back to the seed data', async ({ page, frame }) => {
  await open(page, CARD);
  await frame.getByLabel('New name').fill('Renamed');
  await frame.getByRole('button', { name: 'Rename' }).click();
  await expect(frame.locator('.headline')).toContainText('Renamed');
  await more(page, /^Reset data/);
  const dialog = page.getByRole('dialog').or(page.getByRole('alertdialog'));
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(frame.locator('.headline')).toContainText('Renamed');
  await more(page, /^Reset data/);
  await dialog.getByRole('button', { name: 'Reset data' }).click();
  await expect(frame.locator('.headline')).toContainText('Acme Industries');
  await expect(page.getByText('Data reset to the seed data')).toBeVisible();
});

test('the width buttons size the component and tell it its device', async ({ page }) => {
  await open(page, CARD);
  await choice(page, 'Phone 375 px').click();
  await expect(page).toHaveURL(/width=375&device=phone/);
  await expect.poll(async () => (await page.locator('iframe').boundingBox())?.width).toBe(375);
  await expectChosen(choice(page, 'Phone 375 px'));
});

test('the panel hides, comes back, docks at the bottom, and is remembered', async ({ page }) => {
  await open(page, CARD);
  await page.getByRole('button', { name: 'Hide the panel' }).click();
  await expect(calls(page).first()).toBeHidden();
  await page.getByRole('button', { name: 'Show the panel' }).click();
  await page.getByRole('button', { name: 'Dock at the bottom' }).click();
  await tab(page, 'User').click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Dock at the right' })).toBeVisible();
  await expect(tab(page, 'User')).toHaveAttribute('aria-selected', 'true');
});

test('the panel is resized with the arrow keys on its edge', async ({ page }) => {
  await open(page, CARD);
  const width = async () => (await page.locator('iframe').boundingBox())!.width;
  const before = await width();
  await page.getByRole('separator', { name: 'Resize the panel' }).focus();
  await page.keyboard.press('ArrowLeft');
  await expect.poll(width).toBeLessThan(before);
});
