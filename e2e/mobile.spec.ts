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


test('board controls and palette work in portrait', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Bắt đầu ván đấu' }).click();
  await expect(page.getByRole('button', { name: 'Chuyển sang 3D' })).toBeVisible();
  await page.getByRole('button', { name: 'Âm thanh', exact: true }).click();
  await expect(page.getByRole('slider', { name: 'Âm lượng' })).toBeVisible();
  await page.getByRole('button', { name: 'Tắt âm thanh' }).click();
  await expect(page.getByRole('button', { name: 'Bật âm thanh' })).toBeVisible();
  await page.getByRole('slider', { name: 'Âm lượng' }).fill('0.4');
  await expect(page.getByRole('button', { name: 'Tắt âm thanh' })).toBeVisible();
  await page.getByRole('button', { name: 'Đóng âm thanh' }).click();
  await page.getByRole('button', { name: 'Chọn màu quân' }).click();
  const dialog = page.getByRole('dialog', { name: 'Phổ màu quân cờ' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('tab', { name: 'Quân Quan' }).click();
  await expect(dialog.getByRole('tab', { name: 'Quân Quan' })).toHaveAttribute('aria-selected', 'true');
  const box = await dialog.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(390);
  expect(box!.y + box!.height).toBeLessThanOrEqual(844);
  await dialog.getByRole('button', { name: 'Đóng bảng phối màu' }).click();
});

for (const size of [{ width: 390, height: 844 }, { width: 873, height: 393 }, { width: 1280, height: 800 }]) {
  test('home and player status fit ' + size.width + 'x' + size.height, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Bắt đầu ván đấu' })).toBeInViewport();
    await page.getByRole('button', { name: 'Bắt đầu ván đấu' }).click();
    const strip = await page.locator('.studio-player-strip').boundingBox();
    expect(strip!.x).toBeGreaterThanOrEqual(0);
    expect(strip!.x + strip!.width).toBeLessThanOrEqual(size.width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

for (const size of [{ width: 390, height: 844 }, { width: 873, height: 393 }, { width: 1280, height: 800 }]) {
  test('history stays clear of the right rail at ' + size.width + 'x' + size.height, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/');
    await page.getByRole('button', { name: 'Bắt đầu ván đấu' }).click();
    const history = page.getByRole('button', { name: 'Lịch sử nước đi' });
    await history.click();
    const panel = page.locator('.studio-history-panel');
    const rail = page.getByRole('navigation', { name: 'Điều khiển ván' });
    await expect(panel).toBeVisible();
    await expect(rail).toBeVisible();
    await expect(history).toHaveAttribute('aria-pressed', 'true');
    const p = (await panel.boundingBox())!;
    const r = (await rail.boundingBox())!;
    expect(p.x).toBeGreaterThanOrEqual(0);
    expect(p.y).toBeGreaterThanOrEqual(0);
    expect(p.x + p.width).toBeLessThanOrEqual(size.width);
    expect(p.y + p.height).toBeLessThanOrEqual(size.height);
    expect(p.x + p.width <= r.x || p.y + p.height <= r.y || p.y >= r.y + r.height).toBe(true);
    await history.click();
    await expect(panel).toBeHidden();
  });
}
