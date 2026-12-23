// The plant and the Systems buttons can be seen together, on a phone and on a desktop.
const { check } = require('../helpers');

const PHONE = { width: 390, height: 664 };
const SIDEWAYS_PHONE = { width: 750, height: 342 };
const DESKTOP = { width: 1280, height: 800 };

// Starts a mission the way a player does.
async function startMission(page, id) {
  await page.click('#tabM');
  await page.click(`#missions [data-m="${id}"]`);
}

// Waits until the page has stopped scrolling.
function waitForScrollEnd(page) {
  return page.evaluate(() => new Promise((resolve) => {
    let lastY = -1, still = 0;
    const timer = setInterval(() => {
      still = scrollY === lastY ? still + 1 : 0;
      lastY = scrollY;
      if (still >= 4) { clearInterval(timer); resolve(); }
    }, 50);
  }));
}

// Returns the names of the elements that are off screen or covered by something else.
// Checks the middle and a point near each corner.
function hiddenOnes(page, selector) {
  return page.evaluate((css) => [...document.querySelectorAll(css)].filter((el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth) return true;
    const points = [[0.5, 0.5], [0.1, 0.2], [0.9, 0.2], [0.1, 0.8], [0.9, 0.8]];
    return points.some(([x, y]) => {
      const top = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y);
      // the zoom buttons sit on top of the canvas on purpose
      return !el.contains(top) && !(el.id === 'cv' && top && top.closest('.zoom'));
    });
  }).map((el) => el.id || el.textContent), selector);
}

// Runs the mission to the end of the shift, then lets the page show the result.
async function finishMission(page) {
  await page.evaluate(() => {
    running = false;
    while (!S.mis.done) step(0.2);
    ui();
  });
  await waitForScrollEnd(page);
}

// Scrolls until the last Systems buttons are at the bottom of the screen.
function scrollToSystemsEnd(page) {
  return page.evaluate(() => scrollBy({ top: document.getElementById('sys').getBoundingClientRect().bottom - innerHeight, behavior: 'instant' }));
}

// Ends the mission and fails if what the player was looking at moved on the screen.
// (scrollY can change without that: the browser adjusts it when a panel above changes height.)
async function checkNoScrollAtEnd(page, lookingAt) {
  const top = () => page.evaluate((id) => document.getElementById(id).getBoundingClientRect().top, lookingAt);
  const before = await top();
  await finishMission(page);
  const after = await top();
  check(Math.abs(after - before) < 2, `#${lookingAt} moved from ${before} to ${after} when the mission ended`);
}

module.exports = [
  {
    name: 'layout: phone, the plant and Pause stay in view while using Systems',
    viewport: PHONE,
    async run({ page }) {
      await startMission(page, 'm2');
      await waitForScrollEnd(page);
      check(!(await hiddenOnes(page, '#cv, #play, #mbrief')).length, 'starting a mission did not show the plant and the brief');
      // put the FIFO and LIFO buttons in the middle of the space under the plant
      await page.evaluate(() => {
        const plantBottom = document.querySelector('.stage').getBoundingClientRect().height;
        const buttons = document.querySelector('.seg[data-k="store"]').getBoundingClientRect();
        scrollBy({ top: buttons.top - (plantBottom + innerHeight) / 2, behavior: 'instant' });
      });
      const hidden = await hiddenOnes(page, '#cv, #play, #spd button, .seg[data-k="store"] button');
      check(!hidden.length, 'hidden or covered: ' + hidden.join(', '));
      const free = await page.evaluate(() => innerHeight - document.querySelector('.stage').getBoundingClientRect().bottom);
      check(free >= 280, `only ${Math.round(free)}px is free under the plant`);
      const before = await page.evaluate(() => scrollY);
      const spot = await page.locator('[data-v="fifo"]').boundingBox();
      await page.mouse.click(spot.x + spot.width / 2, spot.y + spot.height / 2);
      check(await page.evaluate(() => CFG.store) === 'fifo', 'clicking FIFO did nothing');
      await waitForScrollEnd(page);
      check(await page.evaluate(() => scrollY) === before, 'the page scrolled after a system change');
    },
  },
  {
    name: 'layout: phone, the plant scrolls away after Systems',
    viewport: PHONE,
    async run({ page }) {
      const bottom = await page.evaluate(() => {
        document.getElementById('learn').scrollIntoView({ behavior: 'instant' });
        return document.querySelector('.stage').getBoundingClientRect().bottom;
      });
      check(bottom <= 0, 'the plant still covers the lesson panel');
    },
  },
  {
    name: 'layout: phone, tapping the floor shows the lesson panel',
    viewport: PHONE,
    async run({ page }) {
      await page.locator('#cv').scrollIntoViewIfNeeded();
      const spot = await page.evaluate(() => {
        const r = cv.getBoundingClientRect(), rack = ZONES.find((zone) => zone.k === 'rack');
        return { x: r.left + V.ox + (rack.x + 60) * V.s, y: r.top + V.oy + (rack.y + 200) * V.s };
      });
      await page.mouse.click(spot.x, spot.y);
      await waitForScrollEnd(page);
      check(await page.evaluate(() => selZone) === 'rack', 'the tap missed the rack');
      check(!(await hiddenOnes(page, '#lt')).length, 'the lesson panel is not in view');
    },
  },
  {
    name: 'layout: the plant is not sticky on a short sideways phone',
    viewport: SIDEWAYS_PHONE,
    async run({ page }) {
      const plant = await page.evaluate(() => ({ position: getComputedStyle(document.querySelector('.stage')).position, gap: document.querySelector('.stage').clientWidth - cv.clientWidth }));
      check(plant.position !== 'sticky', 'the plant would cover the screen');
      check(plant.gap <= 16, 'the plant does not fill its box');
    },
  },
  {
    name: 'layout: desktop, the plant and every Systems button fit on one screen',
    viewport: DESKTOP,
    async run({ page }) {
      await page.click('#tabM');
      for (const id of await page.evaluate(() => MISSIONS.map((mission) => mission.id))) {
        await page.click(`#missions [data-m="${id}"]`);
        await waitForScrollEnd(page);
        const hidden = await hiddenOnes(page, '#cv, #sys button');
        check(!hidden.length, `${id}, hidden or covered: ` + hidden.join(', '));
      }
    },
  },
  ...[PHONE, SIDEWAYS_PHONE, DESKTOP].map((viewport) => ({
    name: `layout: ${viewport.width} wide, the mission card shows the result`,
    viewport,
    async run({ page }) {
      await startMission(page, 'm2');
      await waitForScrollEnd(page);
      // On one column, use Systems (or stay at the plant on a short screen) so the result is off screen.
      // On a desktop the card sits beside the plant, so it is in view already.
      if (viewport !== DESKTOP) {
        if (viewport === PHONE) await scrollToSystemsEnd(page);
        check((await hiddenOnes(page, '#mtime')).length, 'the result was already in view, so this test proves nothing');
      }
      await finishMission(page);
      check(await page.textContent('#mtime') === 'Mission failed', 'the card did not say the mission failed');
      check(!(await hiddenOnes(page, '#mtime, #msub')).length, 'the result in the mission card is not in view');
      // the card says where the full results are, so check that it is true
      const under = (await page.textContent('#msub')).includes('under Systems') ? '#sys' : '.stage';
      const below = await page.evaluate((css) => {
        const above = document.querySelector(css).getBoundingClientRect(), panel = document.getElementById('learn').getBoundingClientRect();
        return panel.top >= above.bottom && panel.top - above.bottom < 60 && Math.abs(panel.left - above.left) < 40;
      }, under);
      check(below, 'the results are not where the card says');
      // a failed mission is easy; mark every goal as met to see the other message
      await page.evaluate(() => { S.mis.res.forEach((goal) => { goal.ok = true; }); ui(); });
      check(await page.textContent('#mtime') === 'Mission passed', 'the card did not say the mission passed');
    },
  })),
  {
    name: 'layout: phone, no scroll at the end when the lesson panel shows the result',
    viewport: PHONE,
    async run({ page }) {
      await startMission(page, 'm2');
      await waitForScrollEnd(page);
      const floor = await page.locator('#cv').boundingBox();
      await page.mouse.click(floor.x + floor.width / 2, floor.y + floor.height / 2);
      await waitForScrollEnd(page);
      check(!(await hiddenOnes(page, '#lt')).length, 'the lesson panel is not in view');
      await checkNoScrollAtEnd(page, 'lt');
    },
  },
  ...[PHONE, DESKTOP].map((viewport) => ({
    name: `layout: ${viewport.width} wide, no scroll at the end when reading a lower panel`,
    viewport,
    async run({ page }) {
      await startMission(page, 'm2');
      await waitForScrollEnd(page);
      await page.evaluate(() => document.getElementById('ppl').scrollIntoView({ behavior: 'instant' }));
      await checkNoScrollAtEnd(page, 'ppl');
    },
  })),
  {
    name: 'layout: phone, no scroll at the end while a finger is down',
    viewport: PHONE,
    async run({ page }) {
      await startMission(page, 'm2');
      await waitForScrollEnd(page);
      await scrollToSystemsEnd(page);
      const spot = await page.locator('[data-k="rate"]').boundingBox();
      const touch = await page.context().newCDPSession(page);
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: spot.x + 5, y: spot.y + 5 }] });
      check(await page.evaluate(() => fingerDown), 'the held finger was not noticed');
      await checkNoScrollAtEnd(page, 'sys');
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      check(!(await page.evaluate(() => fingerDown)), 'lifting the finger was not noticed');
    },
  },
  {
    name: 'layout: phone, still scrolls after swipes on a goal row that was replaced mid-swipe',
    viewport: PHONE,
    async run({ page }) {
      await startMission(page, 'm2');
      await waitForScrollEnd(page);
      const touch = await page.context().newCDPSession(page);
      const send = (type, ...points) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: points });
      const fingerIsDown = () => page.evaluate(() => fingerDown);
      const spot = await page.locator('#mgoals li:first-child').boundingBox();
      const first = { x: spot.x + 30, y: spot.y + 15, id: 0 }, second = { x: spot.x + 60, y: spot.y + 15, id: 1 };

      // two fingers on one row: lifting the first must not look like both are up
      await send('touchStart', first);
      await send('touchStart', first, second);
      await page.evaluate(() => ui());
      await send('touchEnd', second);
      check(await fingerIsDown(), 'one of two fingers was lifted, but both were counted as up');
      await send('touchEnd');
      check(!(await fingerIsDown()), 'both fingers are up, but one is still counted as down');

      // one finger: a real swipe that scrolls the page
      const startY = await page.evaluate(() => scrollY);
      await send('touchStart', first);
      await page.evaluate(() => {
        const row = document.querySelector('#mgoals li');
        ui();
        if (row.isConnected) throw new Error('ui() no longer replaces the goal rows, so this test proves nothing');
      });
      for (let i = 1; i <= 10; i++) await send('touchMove', { ...first, y: first.y - i * 10 });
      await send('touchEnd');
      check(await page.evaluate(() => scrollY) > startY, 'the swipe did not scroll the page');
      check(!(await fingerIsDown()), 'the finger is up, but it is still counted as down');
      await waitForScrollEnd(page);
      await scrollToSystemsEnd(page);
      await finishMission(page);
      check(!(await hiddenOnes(page, '#mtime')).length, 'the page did not scroll to the result');
    },
  },
  {
    name: 'layout: no scroll at the end while a mouse button is down',
    viewport: PHONE,
    async run({ page }) {
      await startMission(page, 'm2');
      await waitForScrollEnd(page);
      await scrollToSystemsEnd(page);
      const spot = await page.locator('[data-k="rate"]').boundingBox();
      await page.mouse.move(spot.x + 5, spot.y + 5);
      await page.mouse.down();
      await checkNoScrollAtEnd(page, 'sys');
      await page.mouse.up();
    },
  },
  {
    name: 'layout: Systems does not move when a mission ends',
    async run({ page }) {
      await page.click('#tabM');
      for (const width of [320, 390, 768, 1024, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        for (const id of await page.evaluate(() => MISSIONS.map((mission) => mission.id))) {
          const moved = await page.evaluate((missionId) => {
            const gap = () => document.getElementById('sys').getBoundingClientRect().top - document.getElementById('mcard').getBoundingClientRect().top;
            startMission(missionId);
            running = false;
            while (S.t < SHIFT - 1) step(0.2);
            ui();
            const before = gap();
            while (!S.mis.done) step(0.2);
            ui();
            return gap() - before;
          }, id);
          check(Math.abs(moved) < 1, `${id} at ${width} wide: Systems moved ${moved}px`);
        }
      }
    },
  },
  {
    name: 'layout: phone, the mission card header keeps its height when a mission ends',
    async run({ page }) {
      await page.click('#tabM');
      for (const width of [320, 390]) {
        await page.setViewportSize({ width, height: 664 });
        for (const id of await page.evaluate(() => MISSIONS.map((mission) => mission.id))) {
          const seen = await page.evaluate((missionId) => {
            const header = document.querySelector('.mhead');
            startMission(missionId);
            running = false;
            // the test font is wide, so also check with narrow letters, like the real font
            const heights = () => ['normal', '-2px'].map((spacing) => {
              header.style.letterSpacing = spacing;
              return header.offsetHeight;
            }).join(' and ');
            while (S.t < SHIFT - 1) step(0.2);
            ui();
            const before = heights();
            while (!S.mis.done) step(0.2);
            ui();
            return { before, after: heights() };
          }, id);
          check(seen.before === seen.after, `${id} at ${width} wide: the header went from ${seen.before}px to ${seen.after}px`);
        }
      }
    },
  },
  {
    name: 'layout: no sideways scrolling, and Systems comes before the Status board',
    async run({ page }) {
      await startMission(page, 'm3');
      for (const width of [320, 390, 768, 1024, 1280, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        await page.waitForTimeout(100);
        const seen = await page.evaluate(() => {
          const top = (id) => document.getElementById(id).getBoundingClientRect().top;
          // the body clips anything too wide, so look at each element as well
          const wide = [...document.querySelectorAll('body *')].filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width && (r.right > innerWidth + 1 || r.left < -1) && !el.closest('.scroll');
          }).map((el) => el.id || el.className || el.tagName);
          return { extra: document.documentElement.scrollWidth - innerWidth, wide, ordered: top('mcard') < top('sys') && top('sys') < top('board') };
        });
        check(seen.extra <= 0 && !seen.wide.length, `too wide at ${width}: ${seen.extra}px, ${seen.wide.join(', ')}`);
        check(seen.ordered, `at ${width} the order is not mission card, Systems, Status board`);
      }
    },
  },
];
