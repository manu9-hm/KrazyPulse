import { expect, test } from '@playwright/test';

test.describe('KrazyPulse QA Workbench E2E Suite', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Quality Assurance Overview' })).toBeVisible();
  });

  test('updates test case status and executes automated check in Test Runner', async ({ page }) => {
    await page.getByTestId('nav-runner').click();
    await expect(page.getByRole('heading', { name: 'Interactive Test Case Runner' })).toBeVisible();

    const row = page.getByTestId('test-row-TC-REG-003');
    await expect(row).toBeVisible();

    const statusSelect = row.getByLabel('Status for TC-REG-003');
    await statusSelect.selectOption('Blocked');
    await expect(statusSelect).toHaveValue('Blocked');

    // Execute automated assertion for TC-REG-003 (expects 422 on 2-char username -> Passed)
    await row.getByRole('button', { name: 'Execute' }).click();
    await expect(statusSelect).toHaveValue('Passed');
  });

  test('validates boundary, invalid, missing, and duplicate presets in Boundary Sandbox', async ({ page }) => {
    await page.getByTestId('nav-sandbox').click();
    await expect(page.getByRole('heading', { name: 'Boundary & Negative Input Sandbox' })).toBeVisible();

    // 1. Boundary Min -> 200 OK
    await page.getByTestId('preset-boundary-min').click();
    await page.getByTestId('btn-validate-payload').click();
    await expect(page.getByTestId('sandbox-http-status')).toHaveText('HTTP 200');

    // 2. Invalid Format -> 422 Unprocessable Entity
    await page.getByTestId('preset-invalid-format').click();
    await page.getByTestId('btn-validate-payload').click();
    await expect(page.getByTestId('sandbox-http-status')).toHaveText('HTTP 422');
    await expect(page.getByTestId('sandbox-response-json')).toContainText('ERR_BOUNDARY_RANGE');

    // 3. Missing Required -> 400 Bad Request
    await page.getByTestId('preset-missing-required').click();
    await page.getByTestId('btn-validate-payload').click();
    await expect(page.getByTestId('sandbox-http-status')).toHaveText('HTTP 400');
    await expect(page.getByTestId('sandbox-response-json')).toContainText('ERR_MISSING_REQUIRED');

    // 4. Duplicate Submission on POST /api/records -> 409 Conflict
    await page.getByTestId('preset-duplicate').click();
    await page.getByTestId('btn-create-record').click();
    await expect(page.getByTestId('sandbox-http-status')).toHaveText('HTTP 409');
    await expect(page.getByTestId('sandbox-response-json')).toContainText('ERR_DUPLICATE_RECORD');
  });

  test('creates a new defect and updates its lifecycle status in Defect Tracker', async ({ page }) => {
    await page.getByTestId('nav-defects').click();
    await expect(page.getByRole('heading', { name: 'Defect & Bug Tracker Board' })).toBeVisible();

    await page.getByTestId('btn-open-new-bug').click();

    const uniqueTitle = `E2E Boundary Verification Bug ${Date.now()}`;
    await page.getByLabel('Defect Title').fill(uniqueTitle);
    await page.getByLabel('Severity').selectOption('Critical');
    await page.getByLabel('Priority').selectOption('P1');
    await page.getByLabel('Module').selectOption('Order & Checkout Rules');
    await page.getByLabel('Steps to Reproduce').fill('1. Submit quantity 101.\n2. Inspect validation response.');
    await page.getByLabel('Expected Result').fill('HTTP 422 ERR_BOUNDARY_RANGE returned.');
    await page.getByLabel('Actual Result').fill('Observed mismatch in legacy input guard.');

    await page.getByTestId('btn-submit-bug').click();

    await expect(page.getByText(uniqueTitle).first()).toBeVisible();

    // Update defect status inside detail drawer
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    await drawer.locator('select').first().selectOption('In Progress');
    await expect(drawer.locator('select').first()).toHaveValue('In Progress');
  });
});
