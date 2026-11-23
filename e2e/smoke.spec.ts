import { expect, test, type Page } from '@playwright/test';

interface TestGame {
  scene: {
    isActive(key: string): boolean;
    getScene(key: string): { px: number; py: number; state: { status: string; segment: number } };
  };
}
type Win = { __game?: TestGame };

const active = (page: Page, key: string) =>
  page.waitForFunction((k) => (window as unknown as Win).__game?.scene.isActive(k) === true, key, {
    timeout: 20_000,
  });

test('game loads, menu appears and a run starts without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(String(e)));

  await page.goto('/?seed=42');
  await expect(page.locator('canvas')).toBeVisible();

  // first launch: age gate -> "Yes, I am 18+" is preselected
  await active(page, 'AgeGate');
  await page.keyboard.press('Enter');

  // main menu -> "New run" is preselected
  await active(page, 'Menu');
  await page.keyboard.press('Enter');

  await active(page, 'Game');
  await active(page, 'Hud');

  // the conductor really walks
  const pos = () =>
    page.evaluate(() => {
      const s = (window as unknown as Win).__game?.scene.getScene('Game');
      return s ? { x: s.px, status: s.state.status } : undefined;
    });
  const before = await pos();
  expect(before?.status).toBe('running');
  await page.keyboard.down('d');
  // game time is capped per frame, so wait for the movement itself instead of a fixed delay
  await page.waitForFunction(
    (x0) => ((window as unknown as Win).__game?.scene.getScene('Game')?.px ?? 0) > x0 + 60,
    before?.x ?? 0,
    { timeout: 20_000 },
  );
  await page.keyboard.up('d');

  // pause menu opens and closes with Esc
  await page.keyboard.press('Escape');
  await active(page, 'Pause');
  await page.keyboard.press('Escape');
  await page.waitForFunction(
    () => !(window as unknown as Win).__game?.scene.isActive('Pause'),
    undefined,
    { timeout: 10_000 },
  );

  expect(errors).toEqual([]);
});
