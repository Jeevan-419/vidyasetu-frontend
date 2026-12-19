const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');

const screenshotsDir = path.join(__dirname, 'test-results', 'screenshots');

test.describe('Vidyasetu Full-Stack E2E', () => {
  test.beforeAll(() => {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  });

  test('login, navigate to Students, and logout', async ({ page }) => {
    const baseUrl = process.env.E2E_BASE_URL || 'http://localhost:3100';
    const username = process.env.TEST_USER || 'e2e_admin';
    const password = process.env.TEST_PASSWORD || 'e2e_password_123';

    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await expect(page.locator('#login-form')).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '01-login-page.png'), fullPage: true });

    await page.fill('#login-username', username);
    await page.fill('#login-password', password);
    await page.click('.btn-login-submit');

    await expect(page.locator('#header-logout-btn')).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '02-dashboard.png'), fullPage: true });

    const studentsNav = page.locator('#nav-students, a:has-text("Students"), button:has-text("Students")').first();
    await studentsNav.click();
    await expect(page.locator('text=Students').first()).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '03-students-page.png'), fullPage: true });

    await page.click('#header-logout-btn');
    await expect(page.locator('#login-form')).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '04-logged-out.png'), fullPage: true });
  });
});
