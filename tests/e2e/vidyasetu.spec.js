const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');

const screenshotsDir = path.join(__dirname, 'test-results', 'screenshots');

test.describe.serial('VidyaSetu E2E Demo Suite', () => {
  const baseUrl = process.env.E2E_BASE_URL || 'http://localhost:3100';
  const username = process.env.TEST_USER || 'e2e_admin';
  const password = process.env.TEST_PASSWORD || 'e2e_password_123';

  const uniqueSuffix = Date.now().toString().slice(-6);
  const testFirstName = `E2E_${uniqueSuffix}`;
  const testLastName = 'Student';
  const testFullName = `${testFirstName} ${testLastName}`;
  const testRollNumber = String(900000 + Number(uniqueSuffix));
  let createdStudentId = null;

  test.beforeAll(() => {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  });

  async function loginAsAdmin(page) {
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await expect(page.locator('#login-form')).toBeVisible();
    await page.fill('#login-username', username);
    await page.fill('#login-password', password);

    const loginResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/login') && res.request().method() === 'POST'
    );
    await page.click('.btn-login-submit');
    const loginRes = await loginResponsePromise;
    expect(loginRes.status()).toBe(200);

    await expect(page.locator('#header-logout-btn')).toBeVisible();
  }

  test('TEST 1: Admin Login', async ({ page }) => {
    await loginAsAdmin(page);
    await page.screenshot({ path: path.join(screenshotsDir, '01-admin-login-success.png'), fullPage: true });
  });

  test('TEST 2: Student Management (Create & Verify)', async ({ page }) => {
    await loginAsAdmin(page);

    await page.locator('#nav-students, a:has-text("Students"), button:has-text("Students")').first().click();
    await expect(page.locator('#add-student-trigger')).toBeVisible();

    await page.click('#add-student-trigger');
    await expect(page.locator('#student-modal')).toBeVisible();

    await page.fill('#student-first-name', testFirstName);
    await page.fill('#student-last-name', testLastName);
    await page.selectOption('#student-class', { index: 1 });
    await page.selectOption('#student-section', { index: 1 });
    await page.fill('#student-roll', testRollNumber);
    await page.fill('#student-parent-name', 'E2E Parent');
    await page.fill('#student-parent-phone', '9999999999');
    await page.fill('#student-address', '123 E2E Test Street, Bengaluru 560001');

    const createResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/students') && res.request().method() === 'POST'
    );
    await page.click('#save-student-btn');
    const createRes = await createResponsePromise;
    expect(createRes.status()).toBe(201);
    const createdBody = await createRes.json().catch(() => null);
    createdStudentId = createdBody?.id || createdBody?.student?.id || null;

    await page.fill('#filter-search-name', testFirstName);
    await expect(page.locator('#students-grid-container')).toContainText(testFullName);
    await page.screenshot({ path: path.join(screenshotsDir, '02-student-created.png'), fullPage: true });
  });

  test('TEST 3: Logout & Protected Session Termination', async ({ page }) => {
    await loginAsAdmin(page);

    await page.click('#header-logout-btn');
    await expect(page.locator('#login-form')).toBeVisible();

    await page.goto(`${baseUrl}/#students`, { waitUntil: 'networkidle' });
    await expect(page.locator('#login-form')).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '03-logout-verified.png'), fullPage: true });
  });

  test.afterAll(async ({ request }) => {
    if (!createdStudentId) return;
    try {
      const loginRes = await request.post(`${baseUrl}/api/login`, {
        data: { username, password },
      });
      if (!loginRes.ok()) return;
      const { token } = await loginRes.json();
      if (!token) return;
      await request.delete(`${baseUrl}/api/students/${createdStudentId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Safe cleanup: ignore hiccups so demo suite stays green
    }
  });
});
