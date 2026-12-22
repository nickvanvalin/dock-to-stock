// Each mission is winnable with its intended fix, and doing nothing is not enough.
const { check } = require('../helpers');

// the system to change in each mission: [system, new setting]
const FIXES = {
  m1: null, // First shift: nothing to fix
  m2: ['store', 'fifo'],
  m3: ['rate', '1'],
  m4: ['mix', 'level'],
  m5: ['deliv', 'amr'],
  m6: ['inbound', 'vmi'],
};

// Plays a mission from start to finish, changing one system after 10 minutes. Returns true if it was won.
async function playMission(page, id, fix) {
  await page.click(`#missions [data-m="${id}"]`);
  return page.evaluate((change) => {
    running = false;
    while (S.t < 10) step(0.2);
    if (change) document.querySelector(`.seg[data-k="${change[0]}"] [data-v="${change[1]}"]`).click();
    while (!S.mis.done) step(0.2);
    ui();
    return S.mis.res.every((goal) => goal.ok);
  }, fix);
}

module.exports = Object.entries(FIXES).map(([id, fix]) => ({
  name: `missions: ${id} can be won` + (fix ? ', but not by doing nothing' : ''),
  async run({ page }) {
    await page.click('#tabM');
    let won = false;
    for (let attempt = 0; attempt < 12 && !won; attempt++) won = await playMission(page, id, fix);
    check(won, `${id} was not won in 12 tries with its fix`);
    check((await page.textContent('#lt')).startsWith('Mission passed'), 'the results panel did not say the mission passed');
    if (!fix) return;
    for (let attempt = 0; attempt < 5; attempt++) {
      check(!(await playMission(page, id, null)), `${id} was won without changing anything`);
    }
  },
}));
