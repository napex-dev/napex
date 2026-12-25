// The start page, preview states from the menu, and all states side by side.
import { CARD, choice, expect, more, open, tab, test } from './preview.ts';

test('the start page finds a component and opens it', async ({ page, frame }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: /accountCard/ })).toBeVisible();
  await expect(page.getByLabel('Search components')).toBeFocused();
  await page.keyboard.type('contact');
  await expect(page.getByRole('link', { name: /accountCard/ })).toHaveCount(0);
  await page.getByRole('link', { name: /contactList/ }).click();
  await expect(page).toHaveURL(/\/c\/contactList$/);
  await expect(frame.locator('html')).toHaveAttribute('data-napex', 'ready');
});

test('the arrow keys go from the search to the components, and / comes back', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: /accountCard/ })).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('link', { name: /accountCard/ })).toBeFocused();
  await page.keyboard.press('/');
  await expect(page.getByLabel('Search components')).toBeFocused();
});

test('a mock is saved as a state, picked again, and shown beside no state', async ({ page, frame }) => {
  await open(page, CARD);
  await tab(page, 'Mocks').click();
  await page.getByRole('button', { name: /getAccount/ }).click();
  await choice(page, 'Error').click();
  await expect(frame.getByText('Something went wrong')).toBeVisible();

  await page.getByRole('button', { name: /^No states yet/ }).click();
  await page.getByRole('menuitem', { name: /^Save as/ }).or(page.getByRole('button', { name: /^Save as/ })).click();
  await page.getByLabel('Name of the new state').fill('broken');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Saved state broken')).toBeVisible();
  await expect(page).toHaveURL(/state=broken/);

  await page.getByRole('button', { name: /^broken/ }).click();
  await page.getByRole('menuitemradio', { name: 'No state' }).click();
  await expect(page).not.toHaveURL(/state=/);
  await page.getByRole('button', { name: /^No state/ }).click();
  await page.getByRole('menuitem', { name: 'All states side by side' }).or(page.getByRole('link', { name: 'All states side by side' })).click();
  await expect(page.locator('iframe')).toHaveCount(2);
  await expect(page.locator('iframe[title="broken"]').contentFrame().getByText('Something went wrong')).toBeVisible();
});

test('the page follows the system to dark, a chosen theme stays, and the component stays light', async ({ page, frame }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await open(page, CARD);
  const colour = (of = page.locator('body')) => of.evaluate((e) => getComputedStyle(e).backgroundColor);
  const component = await colour(frame.locator('body'));
  expect(await colour()).toBe('rgb(20, 21, 15)');
  await more(page, 'Theme');
  await page.getByRole('menuitemradio', { name: 'Light' }).click();
  await expect.poll(() => colour()).toBe('rgb(255, 255, 255)');
  await page.reload();
  await expect(frame.locator('html')).toHaveAttribute('data-napex', 'ready');
  expect(await colour()).toBe('rgb(255, 255, 255)');
  expect(await colour(frame.locator('body'))).toBe(component);
});
