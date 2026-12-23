# Dock to Stock tests

These tests open the game in a real (hidden) Chrome browser, click buttons like a player would, and check the results. Run them after every change.

| File | What it checks |
| --- | --- |
| `checks/syntax.js` | Every file in `js/` has no typos that stop it from loading. |
| `checks/smoke.js` | The game loads and the clock runs, Pause stops it, Restart resets it, and nothing is wider than a phone screen. |
| `checks/plant.js` | Every plant design runs a full shift, every system button works mid-shift, and every disruption can be started and cleared. |
| `checks/missions.js` | Each mission can be won with its intended fix, and missions 2 to 6 can't be won by doing nothing. |
| `checks/layout.js` | The plant and the Systems buttons can be seen together on a phone and a desktop, tapping the floor shows the lesson, the mission card shows the result, the page only scrolls to it when it should, and nothing is too wide at six screen widths. |

Any error in the browser console also fails the test.

## How to run them

You need Node.js 18 or newer and Playwright. In the project folder, once:

```
npm install playwright
npx playwright install chromium
```

Then:

```
node tests/run.js              run everything
node tests/run.js missions     only tests with "missions" in their name
```

`npm install` creates `package.json`, `package-lock.json` and `node_modules`. Don't commit them.

## Good to know

- The game has random breakdowns. The mission tests play each mission up to 12 times and need one win with the fix, and play 5 times and expect no wins without it.
- The tests move the simulation forward directly by calling `step()`, so a full 8-hour shift takes a moment instead of minutes.
- The tests don't use the internet. The Google Fonts request gets an empty answer.

## How to add a test

Add a file to `tests/checks/` that exports a list of tests. Each has a `name` and a `run(t)` function. `t.page` is the open game. Use `check(condition, message)` from `tests/helpers.js` to fail with a message. Set `browser: false` if no browser is needed, or `viewport: { width, height }` for another screen size.
