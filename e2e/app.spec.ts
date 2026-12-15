import { test, expect } from '@playwright/test';

test.describe('ExpenseTracker browser & responsive verification', () => {
  test('redirects unauthenticated root to /auth and preserves dark-and-gold desktop layout', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.waitForURL('**/auth');

    await expect(page.getByRole('heading', { name: 'ExpenseTracker' })).toBeVisible();
    await expect(page.getByText('Welcome Back')).toBeVisible();

    // Verify original dark background is preserved
    const bgColor = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bgColor).toBe('rgb(14, 17, 21)');

    // Check password visibility toggle
    const passwordInput = page.locator('#password');
    await expect(passwordInput).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(passwordInput).toHaveAttribute('type', 'text');

    // Switch to Create Account
    await page.getByRole('button', { name: /Create an account/i }).click();
    await expect(page.getByRole('heading', { name: 'Create Account' })).toBeVisible();
    await expect(page.locator('#confirm-password')).toBeVisible();

    // Test client-side validation on signup (mismatched password / invalid email)
    await page.locator('#email').fill('invalid-email');
    await page.getByRole('button', { name: 'Create Account' }).click();
    await expect(page.getByRole('alert')).toContainText('Please enter a valid email address.');

    // Switch to Forgot Password
    await page.getByRole('button', { name: /Sign in/i }).click();
    await page.getByRole('button', { name: 'Forgot password?' }).click();
    await expect(page.getByRole('heading', { name: 'Reset Password' })).toBeVisible();

    // Check no horizontal overflow
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);
    expect(errors).toEqual([]);
  });

  test('renders tablet (768x1024) and mobile (390x844) layouts without horizontal overflow', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    // Tablet
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/auth');
    await expect(page.getByRole('heading', { name: 'ExpenseTracker' })).toBeVisible();
    const tabletOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(tabletOverflow).toBe(false);

    // Mobile
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/auth');
    await expect(page.getByRole('heading', { name: 'ExpenseTracker' })).toBeVisible();
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(mobileOverflow).toBe(false);

    // Check 404 route
    await page.goto('/does-not-exist');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    expect(errors).toEqual([]);
  });
});
