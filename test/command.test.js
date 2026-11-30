'use strict';

// src/content/command.js: what a command line runs, and what its list offers.

const test = require('node:test');
const assert = require('node:assert');
const { SHARED, load, run, plain } = require('./helpers');

const ctx = run(load(SHARED), ['src/content/command.js']);
const { resolve, entries, filter } = ctx.Vimov.commandLine;
const ran = (text) => plain(resolve(text));

test('the line takes :off, :pass with keys after it, :on and :settings', () => {
  assert.deepStrictEqual(ran('off'), { word: 'off', args: [] });
  assert.deepStrictEqual(ran(' :Pass f  j <c-d> '), { word: 'pass', args: ['f', 'j', '<c-d>'] });
  assert.deepStrictEqual(ran('on'), { word: 'on', args: [] });
  assert.deepStrictEqual(ran('settings'), { word: 'settings', args: [] });
  // Commands by name and Vim's words are gone: everything else has a key.
  for (const word of ['scrollToTop', 'screenshot', 'q', 'tabnew', 'set']) {
    assert.deepStrictEqual(ran(word), { error: `Not a command: ${word}`, unknown: true });
  }
});

test('lines that can’t run say why', () => {
  assert.strictEqual(resolve(''), null);
  assert.strictEqual(resolve(' : '), null);
  assert.deepStrictEqual(ran('settings now'), { error: ':settings takes nothing after it' });
  assert.deepStrictEqual(ran('off github.com'), { error: ':off takes nothing after it' });
  assert.deepStrictEqual(ran('pass'), { error: 'Type the keys after it, such as :pass f j k' });
  // Keys are checked as they're typed, and written as Vimov writes them.
  assert.deepStrictEqual(ran('pass f <foo>'), { error: 'Unknown key <foo>' });
  assert.deepStrictEqual(ran('pass <C-d> jj f'), { word: 'pass', args: ['<c-d>', 'j', 'f'] });
  // Only the line's own words: nothing from Object.prototype.
  assert.deepStrictEqual(ran('constructor'), { error: 'Not a command: constructor', unknown: true });
});

test('the list offers each word, whether keys follow it, and any keys that do the same', () => {
  const list = (keymap) => plain(entries(ctx.Vimov.keys.buildKeymap(keymap).bindings));
  assert.deepStrictEqual(list(''), [
    { line: 'off', description: 'Turn Vimov off on this site', args: false, keys: [] },
    { line: 'pass', description: 'Leave some keys to this site, such as :pass f j k', args: true, keys: [] },
    { line: 'on', description: 'Take back every key on this site, after :pass', args: false, keys: [] },
    { line: 'settings', description: 'Open the options page', args: false, keys: [] },
  ]);
  assert.deepStrictEqual(list('map gO openOptions')[3].keys, ['gO']);
});

test('typing narrows the list, by the word or by what it does', () => {
  const list = entries(ctx.Vimov.keys.buildKeymap('').bindings);
  const lines = (text) => plain(filter(list, text)).map((entry) => entry.line);
  assert.deepStrictEqual(lines(' '), ['off', 'pass', 'on', 'settings']);
  assert.deepStrictEqual(lines(':se'), ['settings']);
  assert.deepStrictEqual(lines('o'), ['off', 'on', 'settings']);
  assert.deepStrictEqual(lines('options'), ['settings']);
  assert.deepStrictEqual(lines('key'), ['pass', 'on']);
  assert.deepStrictEqual(lines('scroll'), []);
  // Typing after a word keeps its row, whatever the keys are.
  assert.deepStrictEqual(lines('pass x y'), ['pass']);
});
