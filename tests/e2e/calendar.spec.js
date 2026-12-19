const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');

const screenshotsDir = path.join(__dirname, 'test-results', 'screenshots');

test.describe('VidyaSetu Calendar Workflow', () => {
  const baseUrl = process.env.E2E_BASE_URL || 'http://localhost:3100';
  const username = process.env.TEST_USER || 'e2e_admin';
  const password = process.env.TEST_PASSWORD || 'e2e_password_123';

  test.beforeAll(() => {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  });

  test('verify Dashboard & Attendance Calendar navigation and logout', async ({ page }) => {
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await expect(page.locator('#login-form')).toBeVisible();

    await page.fill('#login-username', username);
    await page.fill('#login-password', password);
    const loginResPromise = page.waitForResponse(
      (res) => res.url().includes('/api/login') && res.request().method() === 'POST'
    );
    await page.click('.btn-login-submit');
    const loginRes = await loginResPromise;
    expect(loginRes.status()).toBe(200);
    await expect(page.locator('#header-logout-btn')).toBeVisible();

    const dashboardCal = page.locator('#dashboard-calendar-container .calendar-widget');
    await expect(dashboardCal).toBeVisible();
    const initialHeader = await dashboardCal.locator('.calendar-header').innerText();
    await page.screenshot({ path: path.join(screenshotsDir, 'calendar-01-dashboard.png'), fullPage: true });

    await dashboardCal.locator('.next-month-btn').click();
    const nextHeader = await dashboardCal.locator('.calendar-header').innerText();
    expect(nextHeader).not.toEqual(initialHeader);

    await dashboardCal.locator('.prev-month-btn').click();
    const restoredHeader = await dashboardCal.locator('.calendar-header').innerText();
    expect(restoredHeader).toEqual(initialHeader);

    await page.locator('#nav-attendance, a:has-text("Attendance"), button:has-text("Attendance")').first().click();
    await page.click('#subtab-insights');
    const attendanceCal = page.locator('#attendance-calendar-container .calendar-widget');
    await expect(attendanceCal).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, 'calendar-02-attendance-insights.png'), fullPage: true });

    await page.click('#header-logout-btn');
    await expect(page.locator('#login-form')).toBeVisible();
  });
});
