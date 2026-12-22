// Dock to Stock test runner.
//
//   node tests/run.js             run every test
//   node tests/run.js missions    run only tests whose name contains "missions"
//
// Each file in tests/checks/ exports a list of tests. See tests/README.md.

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const projectRoot = path.join(__dirname, '..');
const checksFolder = path.join(__dirname, 'checks');
const filters = process.argv.slice(2).map((word) => word.toLowerCase());

const allTests = fs.readdirSync(checksFolder).sort()
  .filter((file) => file.endsWith('.js'))
  .flatMap((file) => require(path.join(checksFolder, file)));
const tests = filters.length
  ? allTests.filter((test) => filters.some((word) => test.name.toLowerCase().includes(word)))
  : allTests;

// Opens the game in a fresh browser tab, runs one test, and returns the error message (or null if it passed).
async function runTest(test, browser) {
  if (test.browser === false) {
    try { await test.run({ root: projectRoot }); return null; } catch (err) { return err.message; }
  }
  const errors = [];
  const context = await browser.newContext({ viewport: test.viewport || { width: 1280, height: 800 } });
  context.setDefaultTimeout(10000);
  try {
    // answer the Google Fonts request with an empty file, so tests work offline
    await context.route(/^https?:/, (route) => route.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    const page = await context.newPage();
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push('console error: ' + msg.text()); });
    page.on('pageerror', (err) => errors.push('page crashed: ' + err.message));
    await page.goto(pathToFileURL(path.join(projectRoot, 'index.html')).href);
    await test.run({ root: projectRoot, page });
  } catch (err) {
    errors.unshift(err.message.split('\n').slice(0, 6).join('\n'));
  } finally {
    await context.close();
  }
  return errors.length ? errors.join('\n') : null;
}

async function main() {
  if (!tests.length) throw new Error('No tests match: ' + filters.join(' '));
  const needsBrowser = tests.some((test) => test.browser !== false);
  const browser = needsBrowser ? await require('playwright').chromium.launch() : null;
  let failed = 0;
  for (const test of tests) {
    const startedAt = Date.now();
    const failure = await runTest(test, browser);
    const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
    console.log(`${failure ? 'FAIL' : 'PASS'}  ${test.name}  (${seconds}s)`);
    if (failure) {
      failed++;
      console.log(failure.replace(/^/gm, '        '));
    }
  }
  if (browser) await browser.close();
  console.log(`\n${tests.length - failed} passed, ${failed} failed, ${tests.length} total`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error('The test runner stopped: ' + err.message);
  process.exit(1);
});
