'use strict';

// src/content/command.js: what a command line runs, and what its list offers.

const test = require('node:test');
const assert = require('node:assert');
const { SHARED, load, run, plain } = require('./helpers');

const ctx = run(load(SHARED), ['src/content/command.js']);
const { resolve, entries, filter } = ctx.Vimov.commandLine;
const ran = (text) => plain(resolve(text));

test(':settings opens the options page, and is all the line takes', () => {
  assert.deepStrictEqual(ran('settings'), { command: 'openOptions', options: {}, count: 1 });
  assert.strictEqual(ran(' :Settings ').command, 'openOptions');
  // Commands by name and Vim's words are gone: everything else has a key.
  for (const word of ['scrollToTop', 'screenshot', 'q', 'tabnew', 'set']) assert.deepStrictEqual(ran(word), { error: `Not a command: ${word}` });
  assert.deepStrictEqual(ran('reload hard=true'), { error: 'Not a command: reload' });
});

test('lines that can\'t run say why', () => {
  assert.strictEqual(resolve(''), null);
  assert.strictEqual(resolve(' : '), null);
  assert.deepStrictEqual(ran('settings now'), { error: ':settings takes nothing after it' });
  // Only the line's own words: nothing from Object.prototype.
  assert.deepStrictEqual(ran('constructor'), { error: 'Not a command: constructor' });
});

test('the list offers each word, with any keys that do the same', () => {
  const list = (keymap) => plain(entries(ctx.Vimov.keys.buildKeymap(keymap).bindings));
  assert.deepStrictEqual(list(''), [{ line: 'settings', description: 'Open the options page', keys: [] }]);
  assert.deepStrictEqual(list('map gO openOptions')[0].keys, ['gO']);
});

test('typing narrows the list, by the word or by what it does', () => {
  const list = entries(ctx.Vimov.keys.buildKeymap('').bindings);
  const lines = (text) => plain(filter(list, text)).map((entry) => entry.line);
  assert.deepStrictEqual(lines(' '), ['settings']);
  assert.deepStrictEqual(lines(':se'), ['settings']);
  assert.deepStrictEqual(lines('options'), ['settings']);
  assert.deepStrictEqual(lines('scroll'), []);
});
