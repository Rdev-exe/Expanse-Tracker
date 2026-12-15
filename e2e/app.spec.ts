import { test, expect } from '@playwright/test';

const PROTECTED_ROUTES = [
  '/',
  '/transactions',
  '/budgets',
  '/recurring',
  '/categories',
  '/reports',
  '/profile',
];

test.describe('ExpenseTracker browser & responsive verification', () => {
  test('all protected routes redirect unauthenticated users to /auth', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    for (const route of PROTECTED_ROUTES) {
      await page.goto(route);
      await page.waitForURL('**/auth');
      await expect(page.getByRole('heading', { name: 'ExpenseTracker' })).toBeVisible();
    }
    expect(errors).toEqual([]);
  });

  test('preserves dark-and-gold desktop layout and validates auth forms', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/auth');

    await expect(page.getByRole('heading', { name: 'ExpenseTracker' })).toBeVisible();
    await expect(page.getByText('Welcome Back')).toBeVisible();

    const bgColor = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bgColor).toBe('rgb(14, 17, 21)');

    // Password visibility toggle
    const passwordInput = page.locator('#password');
    await expect(passwordInput).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(passwordInput).toHaveAttribute('type', 'text');

    // Signup form validation: invalid email, short password, mismatched confirm password
    await page.getByRole('button', { name: /Create an account/i }).click();
    await expect(page.getByRole('heading', { name: 'Create Account' })).toBeVisible();

    await page.locator('#email').fill('invalid-email');
    await page.getByRole('button', { name: 'Create Account' }).click();
    await expect(page.getByRole('alert')).toContainText('Please enter a valid email address.');

    await page.locator('#email').fill('user@example.com');
    await page.locator('#password').fill('123');
    await page.getByRole('button', { name: 'Create Account' }).click();
    await expect(page.getByRole('alert')).toContainText('Password must be at least 6 characters.');

    await page.locator('#password').fill('password123');
    await page.locator('#confirm-password').fill('different123');
    await page.getByRole('button', { name: 'Create Account' }).click();
    await expect(page.getByRole('alert')).toContainText('Passwords do not match.');

    // Forgot password view
    await page.getByRole('button', { name: /Sign in/i }).click();
    await page.getByRole('button', { name: 'Forgot password?' }).click();
    await expect(page.getByRole('heading', { name: 'Reset Password' })).toBeVisible();

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);
    expect(errors).toEqual([]);
  });

  test('renders tablet (768x1024), mobile (390x844), /reset-password, and 404 without overflow', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/auth');
    await expect(page.getByRole('heading', { name: 'ExpenseTracker' })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    ).toBe(false);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/auth');
    await expect(page.getByRole('heading', { name: 'ExpenseTracker' })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    ).toBe(false);

    await page.goto('/reset-password');
    await expect(page.getByRole('heading', { name: 'Set New Password' })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    ).toBe(false);

    await page.goto('/does-not-exist');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    expect(errors).toEqual([]);
  });
});
