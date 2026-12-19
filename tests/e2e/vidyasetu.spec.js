const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');

const screenshotsDir = path.join(__dirname, 'test-results', 'screenshots');

test.describe.serial('VidyaSetu Automated Student Lifecycle Testing', () => {
  const baseUrl = process.env.E2E_BASE_URL || 'http://localhost:3100';
  const username = process.env.TEST_USER || 'e2e_admin';
  const password = process.env.TEST_PASSWORD || 'e2e_password_123';

  const uniqueSuffix = Date.now().toString().slice(-6);
  const testFirstName = `E2E_${uniqueSuffix}`;
  const testLastName = 'Student';
  const testFullName = `${testFirstName} ${testLastName}`;
  const testRollNumber = String(900000 + Number(uniqueSuffix));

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

  test('TEST 2: Student Management (Create & Verify API + UI)', async ({ page }) => {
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

    await page.fill('#filter-search-name', testFirstName);
    await expect(page.locator('#students-grid-container')).toContainText(testFullName);
    await page.screenshot({ path: path.join(screenshotsDir, '02-student-created.png'), fullPage: true });
  });

  test('TEST 3: Attendance (Mark & Save)', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-21T09:05:00') });
    await loginAsAdmin(page);

    await page.locator('#nav-attendance, a:has-text("Attendance"), button:has-text("Attendance")').first().click();
    await expect(page.locator('#attendance-search-name')).toBeVisible();

    await page.fill('#attendance-search-name', testFirstName);
    await page.click('#btn-start-rollcall');

    const presentBtn = page.getByRole('button', { name: 'P', exact: true }).first();
    if (await presentBtn.isVisible()) {
      await presentBtn.click();
    }

    const saveAttendanceBtn = page.locator('#btn-save-attendance');
    await expect(
      saveAttendanceBtn,
      'PRECONDITION: Attendance 20-minute window has expired or is locked (#btn-save-attendance is disabled).'
    ).toBeEnabled({ timeout: 5000 });

    const attendanceResPromise = page.waitForResponse(
      (res) => res.url().includes('/api/attendance') && res.request().method() === 'POST'
    );
    await saveAttendanceBtn.click();
    const attendanceRes = await attendanceResPromise;
    expect(attendanceRes.status()).toBe(200);

    await page.screenshot({ path: path.join(screenshotsDir, '03-attendance-saved.png'), fullPage: true });
  });

  test('TEST 4: Fee Management (Generate & Verify Receipt)', async ({ page }) => {
    await loginAsAdmin(page);

    await page.locator('#nav-fees, a:has-text("Fees"), button:has-text("Fees")').first().click();
    await expect(page.locator('#fees-ledger-tbody')).toBeVisible();

    const payBtn = page.locator('.pay-btn').first();
    if (await payBtn.isVisible()) {
      await payBtn.click();
      await expect(page.locator('#payment-modal')).toBeVisible();

      const payResPromise = page.waitForResponse(
        (res) => res.url().includes('/api/fees/pay') && res.request().method() === 'POST'
      );
      await page.click('#confirm-payment-btn');
      const payRes = await payResPromise;
      expect(payRes.status()).toBe(200);
    }

    const receiptBtn = page.locator('#fees-ledger-tbody button:has-text("Receipt")').first();
    await expect(receiptBtn).toBeVisible();
    await receiptBtn.click();

    await expect(page.locator('#receipt-modal')).toBeVisible();
    await expect(page.locator('#receipt-print-area')).toContainText(/INV|Receipt|₹/i);
    await page.screenshot({ path: path.join(screenshotsDir, '04-fee-receipt-generated.png'), fullPage: true });
    await page.click('#close-receipt-btn');
  });

  test('TEST 5: Logout & Protected Session Termination', async ({ page }) => {
    await loginAsAdmin(page);

    await page.click('#header-logout-btn');
    await expect(page.locator('#login-form')).toBeVisible();

    await page.goto(`${baseUrl}/#students`, { waitUntil: 'networkidle' });
    await expect(page.locator('#login-form')).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '05-logout-verified.png'), fullPage: true });
  });

  test('TEST 6: Cleanup (Remove Only Automation Test Student)', async ({ page }) => {
    await loginAsAdmin(page);

    await page.locator('#nav-students, a:has-text("Students"), button:has-text("Students")').first().click();
    await page.fill('#filter-search-name', testFirstName);

    const studentCard = page.locator('#students-grid-container .student-card, #students-grid-container > div').filter({ hasText: testFirstName }).first();
    if (await studentCard.isVisible()) {
      page.once('dialog', (dialog) => dialog.accept());
      const deleteResPromise = page.waitForResponse(
        (res) => res.url().includes('/api/students/') && res.request().method() === 'DELETE'
      );
      await studentCard.locator('button:has-text("Delete"), .btn-delete').first().click();
      const deleteRes = await deleteResPromise;
      expect(deleteRes.status()).toBe(200);
    }

    await page.screenshot({ path: path.join(screenshotsDir, '06-cleanup-complete.png'), fullPage: true });
  });
});
