// Shared helpers for the Dock to Stock tests.

// Throws an error (which fails the test) when the condition is false.
function check(condition, message) {
  if (!condition) throw new Error(message);
}

// Stops the real-time clock, then moves the simulation forward by this many plant minutes.
function runMinutes(page, minutes) {
  return page.evaluate((total) => {
    running = false;
    for (let done = 0; done < total; done += 0.2) step(0.2);
    ui();
  }, minutes);
}

module.exports = { check, runMinutes };
