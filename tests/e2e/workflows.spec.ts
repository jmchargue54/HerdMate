import { test, expect } from '@playwright/test';
test('breeder creates, finds, edits and archives an animal', async ({ page }) => {
  await page.goto('/herd');
  await page.getByRole('button', { name: 'Add animal', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Animal name').fill('Maple');
  await dialog.getByLabel('Unique identifier').fill('TEST-109');
  await dialog.getByRole('button', { name: 'Add animal', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await page.getByRole('textbox', { name: 'Search animals' }).fill('TEST-109');
  await expect(page.getByRole('link', { name: 'Maple TEST-109' })).toBeVisible();
  await page.reload();
  await page.getByRole('textbox', { name: 'Search animals' }).fill('TEST-109');
  await page.getByRole('link', { name: 'Maple TEST-109' }).click();
  await expect(page.getByRole('heading', { name: 'Maple', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Edit animal' }).click();
  await page.getByRole('dialog').getByLabel('Barn or location').fill('Barn C');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Barn C', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Archive animal', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Archive animal' }).click();
  await expect(page.getByText('This animal is archived.', { exact: false })).toBeVisible();
  await page.goto('/herd');
  await page.getByRole('tab', { name: 'archived', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Maple TEST-109' })).toBeVisible();
});
test('exhibitor sees assignments and creates a show-weight projection', async ({
  page,
  isMobile,
}) => {
  await page.goto('/dashboard');
  if (isMobile) await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('button', { name: 'Try exhibitor view' }).click();
  if (isMobile)
    await page.getByRole('button', { name: 'Close navigation', exact: true }).first().click();
  await page.goto('/herd');
  await expect(page.getByRole('link', { name: 'Scout BS-104' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add animal' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Willow BS-101' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Scout BS-104' }).click();
  await expect(page.getByRole('button', { name: 'Edit animal' })).toHaveCount(0);
  await page.goto('/herd/50000000-0000-4000-8000-000000000001');
  await expect(page.getByRole('heading', { name: 'Animal unavailable' })).toBeVisible();
  await page.goto('/growth');
  await expect(page.getByRole('heading', { name: 'Weight & growth', exact: true })).toBeVisible();
  await expect(page.getByText('Within your target range', { exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: 'Comparison window' }).selectOption('14');
  await page.getByRole('button', { name: 'Plan a show' }).click();
  const d = page.getByRole('dialog');
  await d.getByLabel('Show name').fill('Spring Classic');
  await d.getByLabel('Show date').fill('2027-06-01');
  await d.getByLabel('Weigh-in date').fill('2027-05-31');
  await d.getByRole('button', { name: 'Save show plan' }).click();
  await expect(d).not.toBeVisible();
  await page.getByRole('combobox', { name: 'Show plan' }).selectOption({ label: 'Spring Classic' });
  await expect(page.getByRole('combobox', { name: 'Show plan' })).toContainText('Spring Classic');
});
test('weights validate and reject duplicate dates, dialogs are keyboard accessible', async ({
  page,
}) => {
  await page.goto('/growth');
  await page.getByRole('button', { name: 'Record weight', exact: true }).click();
  const d = page.getByRole('dialog');
  await d.getByLabel('Weight (lb)').fill('222');
  await d.getByRole('button', { name: 'Save weight' }).click();
  await expect(d.getByRole('alert')).toContainText('already exists');
  await page.keyboard.press('Escape');
  await expect(d).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Record weight', exact: true })).toBeFocused();
});
test('pages have no horizontal overflow at current viewport', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const path of ['/', '/dashboard', '/herd', '/growth', '/settings', '/sign-in']) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow, `${path} overflows`).toBe(false);
  }
  expect(errors).toEqual([]);
});
test('a new weight saves and survives reload', async ({ page }) => {
  await page.goto('/growth');
  await page.getByRole('button', { name: 'Record weight', exact: true }).click();
  const d = page.getByRole('dialog');
  await d.getByLabel('Weight (lb)').fill('202');
  await d
    .getByLabel('Measurement date')
    .fill(
      new Date(
        Date.parse((await d.getByLabel('Measurement date').inputValue()) + 'T12:00:00Z') - 86400000,
      )
        .toISOString()
        .slice(0, 10),
    );
  await d.getByLabel('Measurement notes').fill('Evening scale check');
  await d.getByRole('button', { name: 'Save weight' }).click();
  await expect(d).not.toBeVisible();
  await expect(page.getByText('Evening scale check', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText('Evening scale check', { exact: true })).toBeVisible();
});

test('profile health, private journal and compressed photo persist', async ({ page }) => {
  await page.goto('/herd/50000000-0000-4000-8000-000000000004');
  await page.getByRole('tab', { name: 'Health', exact: true }).click();
  await page.getByRole('button', { name: 'Add record', exact: true }).click();
  let dialog = page.getByRole('dialog');
  await dialog.getByLabel('Record type').selectOption('note');
  await dialog.getByLabel('Product or treatment').fill('Routine care review');
  await dialog.getByRole('button', { name: 'Save record' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole('heading', { name: 'Routine care review' })).toBeVisible();
  await page.getByRole('tab', { name: 'Journal', exact: true }).click();
  await page.getByRole('button', { name: 'Add entry' }).click();
  dialog = page.getByRole('dialog');
  await dialog.getByLabel('Journal entry').fill('Practiced walking for ten minutes.');
  await dialog.getByRole('button', { name: 'Save record' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByText('Practiced walking for ten minutes.', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Photos', exact: true }).click();
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#85a172';
    ctx.fillRect(0, 0, 32, 32);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await page.locator('input[type=file]').setInputFiles({
    name: 'scout-test.png',
    mimeType: 'image/png',
    buffer: Buffer.from(png, 'base64'),
  });
  await expect(page.getByRole('img', { name: 'scout-test.png' })).toBeVisible();
  await page.reload();
  await page.getByRole('tab', { name: 'Photos', exact: true }).click();
  await expect(page.getByRole('img', { name: 'scout-test.png' })).toBeVisible();
});

test('archive preserves readable weights and restore re-enables recording', async ({ page }) => {
  await page.goto('/herd/50000000-0000-4000-8000-000000000004');
  await page.getByRole('button', { name: 'Archive animal', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Archive animal' }).click();
  await expect(page.getByText('This animal is archived.', { exact: false })).toBeVisible();
  await page.getByRole('tab', { name: 'Weights', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Weight history' })).toBeVisible();
  await expect(page.getByText('Weekly barn weigh-in', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Plan a show', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Restore animal', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Restore animal' }).click();
  await expect(page.getByRole('button', { name: 'Record weight', exact: true })).toBeEnabled();
  await expect(page.getByText('Weekly barn weigh-in', { exact: true })).toBeVisible();
});
