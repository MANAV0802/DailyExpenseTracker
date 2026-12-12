import { test, expect } from '@playwright/test';

test.describe('LedgerGlass Responsive & Theme E2E', () => {
  test('renders login page cleanly in light and dark mode with zero horizontal overflow', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'LedgerGlass' })).toBeVisible();

    const overflowLight = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflowLight).toBe(false);

    // Toggle theme to dark
    const toggle = page.getByRole('button', { name: /switch to (dark|light) theme/i });
    await toggle.click();
    const overflowDark = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflowDark).toBe(false);
    expect(errors).toEqual([]);
  });

  test('renders /design-lab and interactive effects without overflow', async ({ page }) => {
    await page.goto('/design-lab');
    await expect(page.getByText('Liquid Glass & Effects Lab')).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);
  });
});
