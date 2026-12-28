import { test, expect } from '@playwright/test';

test('phone touch board selects a pit, offers both directions and saves a turn', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Bắt đầu ván đấu' }).click();
  await expect(page.locator('.studio-touch-pit')).toHaveCount(12);
  const pit = page.locator('.studio-touch-pit:enabled').first();
  await pit.click();
  await expect(pit).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: /^Phải/ })).toBeVisible();
  await page.getByRole('button', { name: /^Trái/ }).click();
  await expect.poll(() => page.evaluate(() => {
    const raw = localStorage.getItem('o_an_quan_studio_match_v1');
    return raw ? JSON.parse(raw).state.turnCount : 0;
  }), { timeout: 30000 }).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('tablet landscape opens the game without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Bắt đầu ván đấu' }).click();
  await expect(page.getByRole('button', { name: /Tạm dừng/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('side rails pause without a modal and return to the title', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Bắt đầu ván đấu' }).click();
  await page.getByRole('button', { name: 'Tạm dừng', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Tiếp tục', exact: true })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
  await page.getByRole('button', { name: 'Màn hình chính', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Tiếp tục ván' })).toBeVisible();
});

test('icon rails expose grouped color and utility controls', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Bắt đầu ván đấu' }).click();
  await expect(page.getByRole('group', { name: 'Giao diện bàn cờ' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Chọn màu quân' })).toBeVisible();
  await page.getByRole('button', { name: 'Tắt âm thanh' }).click();
  await expect(page.getByRole('button', { name: 'Bật âm thanh' })).toBeVisible();
  await page.getByRole('button', { name: 'Tắt gợi ý' }).click();
  await expect(page.getByRole('button', { name: 'Bật gợi ý' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lịch sử nước đi' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Luật chơi' })).toBeVisible();
  await page.getByRole('button', { name: 'Tùy chọn nâng cao' }).click();
  await expect(page.getByRole('slider', { name: 'Âm lượng' })).toBeVisible();
  await page.getByRole('button', { name: 'Đóng tùy chọn nâng cao' }).click();
});
