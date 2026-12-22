// Every JavaScript file must at least parse, and index.html must load all of them.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { check } = require('../helpers');

module.exports = [{
  name: 'syntax: every file in js/ parses and is loaded by index.html',
  browser: false,
  async run(t) {
    const html = fs.readFileSync(path.join(t.root, 'index.html'), 'utf8');
    for (const file of fs.readdirSync(path.join(t.root, 'js'))) {
      execFileSync(process.execPath, ['--check', path.join(t.root, 'js', file)], { stdio: 'pipe' });
      check(html.includes(`src="js/${file}"`), `index.html does not load js/${file}`);
    }
  },
}];
