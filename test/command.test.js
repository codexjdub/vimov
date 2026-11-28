'use strict';

// src/content/command.js: what a command line runs, and what Tab offers.

const test = require('node:test');
const assert = require('node:assert');
const { SHARED, load, run, plain } = require('./helpers');

const ctx = run(load(SHARED), ['src/content/command.js']);
const { resolve, entries, filter } = ctx.Vimov.commandLine;
const ran = (text) => plain(resolve(text));

test('commands run by name, with options as in a keymap line', () => {
  assert.deepStrictEqual(ran('scrollToTop'), { command: 'scrollToTop', options: {}, count: 1 });
  assert.deepStrictEqual(ran(':reload hard=true'), { command: 'reload', options: { hard: true }, count: 1 });
  // Case doesn't matter, as long as there's no exact match.
  assert.strictEqual(ran('  scrolltotop ').command, 'scrollToTop');
  assert.deepStrictEqual(ran('linkHints action=bogus'), {
    error: 'action must be one of: click, newTab, newTabFg, copyUrl, hover, focus',
  });
  assert.deepStrictEqual(ran('openUrl'), { error: 'openUrl needs url=…' });
});

test(':settings opens the options page; Vim’s words are gone', () => {
  assert.deepStrictEqual(ran('settings'), { command: 'openOptions', options: {}, count: 1 });
  assert.strictEqual(ran(':Settings').command, 'openOptions');
  for (const word of ['q', 'wq', 'tabnew', 'e', 'b', 'set', 'tabm']) assert.deepStrictEqual(ran(word), { error: `Not a command: ${word}` });
});

test('lines that can\'t run say why', () => {
  assert.strictEqual(resolve(''), null);
  assert.strictEqual(resolve(' : '), null);
  assert.deepStrictEqual(ran('xyzzy'), { error: 'Not a command: xyzzy' });
  assert.deepStrictEqual(ran('settings now'), { error: ':settings takes nothing after it' });
  // Only Vimov's own words: nothing from Object.prototype.
  assert.deepStrictEqual(ran('constructor'), { error: 'Not a command: constructor' });
});

test('the list offers every command as the keymap runs it, with its keys', () => {
  const list = plain(entries(ctx.Vimov.keys.buildKeymap('').bindings));
  const at = (line) => list.find((entry) => entry.line === line);
  assert.deepStrictEqual(at('copyUrl'), { line: 'copyUrl', description: 'Copy the page URL', keys: ['yy'] });
  assert.deepStrictEqual(at('copyUrl format=markdown'), { line: 'copyUrl format=markdown', description: 'Copy the page as a Markdown link', keys: ['ym'] });
  assert.deepStrictEqual(at('linkHints action=newTab').keys, ['F']);
  assert.deepStrictEqual(at('closeTab').keys, ['x', 'ZZ']);
  // Commands with no key are there too.
  assert.deepStrictEqual(at('scrollPageDown'), { line: 'scrollPageDown', description: 'Scroll down a page', keys: [] });
  // The options page as settings; not the command line itself, or openUrl, which needs a url.
  assert.deepStrictEqual(at('settings'), { line: 'settings', description: 'Open the options page', keys: [] });
  for (const line of ['openOptions', 'commandLine', 'openUrl']) assert.strictEqual(at(line), undefined);
  // In the registry's order.
  assert.deepStrictEqual(list.slice(0, 2).map((entry) => entry.line), ['scrollDown', 'scrollUp']);
});

test('typing narrows the list: lines that start with it, then words anywhere', () => {
  const list = entries(ctx.Vimov.keys.buildKeymap('').bindings);
  const lines = (text) => plain(filter(list, text)).map((entry) => entry.line);
  assert.strictEqual(lines(' ').length, list.length);
  assert.deepStrictEqual(lines('scrollTo'), ['scrollToTop', 'scrollToBottom', 'scrollToLeft', 'scrollToRight']);
  assert.deepStrictEqual(lines('markdown'), ['copyUrl format=markdown']);
  assert.deepStrictEqual(lines(':SCREEN'), ['screenshot']);
  // "Take a screenshot, from the top of the page down to…" has both words too.
  assert.deepStrictEqual(lines('page down'), ['scrollHalfDown', 'scrollPageDown', 'screenshot']);
  assert.deepStrictEqual(lines('se'), ['search', 'search newTab=true', 'search in=bookmarks', 'search in=bookmarks newTab=true',
    'search in=tabs', 'settings', 'openClipboard', 'openClipboard newTab=true']); // "…or search for its text"
  assert.deepStrictEqual(lines('zzz'), []);
});
