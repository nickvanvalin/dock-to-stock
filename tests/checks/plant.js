// Plant designs, system buttons and disruptions.
const { check, runMinutes } = require('../helpers');

module.exports = [
  {
    name: 'plant: every design runs a full shift and ships units',
    async run({ page }) {
      const ids = await page.$$eval('#designs button', (buttons) => buttons.map((b) => b.dataset.d));
      check(ids.length === 10, `expected 10 designs, found ${ids.length}`);
      for (const id of ids) {
        await page.click(`#designs [data-d="${id}"]`);
        await runMinutes(page, 480);
        const result = await page.evaluate(() => ({ shipped: S.m.ship, profit: pnl().profit }));
        check(result.shipped > 0 && Number.isFinite(result.profit), `${id} shipped ${result.shipped}, profit ${result.profit}`);
      }
    },
  },
  {
    name: 'plant: every system button works in the middle of a shift',
    async run({ page }) {
      const buttons = await page.$$('#sys .seg button');
      for (const button of buttons) {
        await button.click();
        check(await button.getAttribute('aria-pressed') === 'true', `"${await button.textContent()}" did not switch on`);
        await runMinutes(page, 30);
      }
      const bins = await page.evaluate(() => S.bins.map((b) => b.q));
      check(bins.every((q) => Number.isFinite(q) && q >= 0), `bad bin counts: ${bins}`);
    },
  },
  {
    name: 'plant: every disruption starts and clears',
    async run({ page }) {
      await page.evaluate(() => { running = false; });
      for (const id of ['break', 'late', 'vdown', 'quality', 'absent', 'rush']) {
        const button = `#dis [data-a="${id}"]`;
        await page.click(button);
        check(await page.getAttribute(button, 'aria-pressed') === 'true', `${id} did not start`);
        await page.click(button);
        check(await page.getAttribute(button, 'aria-pressed') === 'false', `${id} did not clear`);
      }
    },
  },
];
