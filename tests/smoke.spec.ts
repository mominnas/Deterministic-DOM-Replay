import { expect, test } from '@playwright/test';

test.describe('Synthetic Demo App Smoke', () => {
  test('renders deterministic task board, metrics cards, and interactive modal locally', async ({
    page
  }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'PulseBoard Task & Metrics' })).toBeVisible();
    await expect(page.getByTestId('metric-total-tasks')).toContainText('4');
    await expect(page.getByTestId('task-card-TASK-101')).toBeVisible();
    await expect(page.getByTestId('task-card-TASK-104')).toBeVisible();

    // Filter tasks deterministically
    await page.getByTestId('filter-done').click();
    await expect(page.getByTestId('task-card-TASK-101')).toBeVisible();
    await expect(page.getByTestId('task-card-TASK-104')).toHaveCount(0);

    // Reset filter and create a new task via modal
    await page.getByTestId('filter-all').click();
    await page.getByTestId('open-new-task-modal').click();
    await expect(page.getByTestId('new-task-modal')).toBeVisible();

    await page.getByTestId('task-title-input').fill('Verify baseline checkpoint render');
    await page.getByTestId('task-priority-select').selectOption('high');
    await page.getByTestId('submit-new-task').click();

    await expect(page.getByTestId('new-task-modal')).toHaveCount(0);
    await expect(page.getByTestId('metric-total-tasks')).toContainText('5');
    await expect(page.getByTestId('task-card-TASK-105')).toContainText(
      'Verify baseline checkpoint render'
    );
  });
});
