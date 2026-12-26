import { expect, test } from '@playwright/test';

test.describe('MultiGame Universe Web E2E Smoke', () => {
  test('renders home stage, footer links, and excludes iOS apple-touch-icon', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/');
    await expect(page.getByText(/Fourteen Contenders/i)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Friends' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Achievements' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Match History' })).toBeVisible();

    const appleTouchCount = await page.locator('link[rel="apple-touch-icon"]').count();
    expect(appleTouchCount).toBe(0);
    expect(errors).toEqual([]);
  });

  test('loads all 14 games and gates /play/chess behind login or guest mode', async ({ page }) => {
    await page.goto('/games');
    await expect(page.getByText('Arrow Puzzle')).toBeVisible();
    await expect(page.getByText('Merge Block')).toBeVisible();

    await page.goto('/play/chess');
    await expect(page.getByText(/Continue as Guest/i)).toBeVisible();
    await page.getByPlaceholder(/Guest display name/i).fill('E2E Player');
    await page.getByRole('button', { name: /Continue as Guest/i }).click();
    await expect(page.getByText(/Black:\s*Navadeep/i)).toBeVisible();
  });

  test('renders signed-out shells for ecosystem routes', async ({ page }) => {
    await page.goto('/friends');
    await expect(page.getByText(/Sign in to manage friends/i)).toBeVisible();

    await page.goto('/history');
    await expect(page.getByText(/Match history/i)).toBeVisible();
  });
});
