import { test, expect } from '@playwright/test';

test.describe('Setup Verification', () => {
  test('should load the home page', async ({ page }) => {
    await page.goto('/');
    
    // Basic check that the page loads
    await expect(page).toHaveTitle(/.*/, { timeout: 10000 });
  });
});
