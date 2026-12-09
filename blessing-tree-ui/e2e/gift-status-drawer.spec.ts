import { expect, test } from '@playwright/test';
import { loginAsAdmin } from './support';

test('Gift Status loads its detail drawer styles without visiting another gifts page', async ({ page }) => {
  await loginAsAdmin(page);
  const campaign = page.locator('select:visible').filter({
    has: page.getByRole('option', { name: 'Blessing Tree Demo 2026 (2026)', exact: true, includeHidden: true }),
  });
  await campaign.selectOption({ label: 'Blessing Tree Demo 2026 (2026)' });
  const giftStatus = page.getByRole('link', { name: 'Gift Status', exact: true });
  if (!(await giftStatus.isVisible())) {
    await page.getByRole('button', { name: 'Gifts', exact: true }).click();
  }
  await giftStatus.click();
  await page.locator('button.gift-workflow-gift-row').first().click();

  const drawer = page.getByRole('dialog');
  await expect(drawer).toBeVisible();
  await expect(drawer).toHaveCSS('position', 'absolute');
  await expect(drawer).toHaveCSS('display', 'flex');
  await expect(drawer.locator('..')).toHaveCSS('position', 'fixed');
  await expect(drawer.locator('.campaign-team-drawer__body')).toHaveCSS('overflow-y', 'auto');
  await drawer.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(drawer).toHaveCount(0);
});
