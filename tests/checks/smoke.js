// The game loads, runs, pauses and restarts.
const { check, runMinutes } = require('../helpers');

module.exports = [
  {
    name: 'smoke: the clock runs, Pause stops it, Play resumes it',
    async run({ page }) {
      await page.waitForFunction(() => S.t > 0.5);
      await page.click('#play');
      const pausedAt = await page.evaluate(() => S.t);
      await page.waitForTimeout(400);
      check(await page.evaluate(() => S.t) === pausedAt, 'the clock kept moving while paused');
      await page.click('#play');
      await page.waitForFunction((time) => S.t > time, pausedAt);
    },
  },
  {
    name: 'smoke: Restart goes back to the start of the shift',
    async run({ page }) {
      await runMinutes(page, 120);
      await page.click('#reset');
      check(await page.evaluate(() => S.t < 5 && running), 'Restart did not reset the shift');
    },
  },
  {
    name: 'smoke: the plant is drawn and nothing is wider than a phone screen',
    viewport: { width: 390, height: 844 },
    async run({ page }) {
      await page.waitForFunction(() => cv.width > 0 && BG.c);
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      check(extra <= 0, `the page is ${extra}px too wide`);
    },
  },
  {
    name: 'smoke: the sound button turns sound on and off',
    async run({ page }) {
      await page.click('#snd');
      check(await page.textContent('#snd') === 'Sound on', 'sound did not turn on');
      await page.click('#snd');
      check(await page.textContent('#snd') === 'Sound off', 'sound did not turn off');
    },
  },
];
