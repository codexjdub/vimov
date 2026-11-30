'use strict';

// src/content/search.js: what the vbar says when it has nothing to list.

const test = require('node:test');
const assert = require('node:assert');
const { SHARED, load, run } = require('./helpers');

const ctx = load(SHARED, { browser: {} });
ctx.Vimov.ui = { el() {}, root() {}, box: () => () => {}, message() {} };
run(ctx, ['src/content/search.js']);
const { emptyText, closedWhen } = ctx.Vimov.search;

test('an empty vbar says what found nothing, in the source the query searches', () => {
  assert.strictEqual(emptyText('zzz', 'tabs'), 'No open tabs match “zzz”');
  assert.strictEqual(emptyText('zzz', 'bookmarks'), 'No bookmarks match “zzz”');
  // A symbol word picks the source, as in the address bar; the last one wins.
  assert.strictEqual(emptyText('% zzz', 'all'), 'No open tabs match “zzz”');
  assert.strictEqual(emptyText('zzz * qq ^', 'all'), 'Nothing in your history matches “zzz qq”');
  // "constructor" is a word, not a symbol.
  assert.strictEqual(emptyText('constructor', 'tabs'), 'No open tabs match “constructor”');
  assert.strictEqual(emptyText('zzz', 'all'), 'Nothing matches “zzz”');
  assert.strictEqual(emptyText('zzz -', 'all'), 'No recently closed tabs match “zzz”');
});

test('with nothing typed, an empty vbar says there\'s nothing yet', () => {
  assert.strictEqual(emptyText('', 'tabs'), 'No other open tabs');
  assert.strictEqual(emptyText('  ', 'bookmarks'), 'No bookmarks yet');
  assert.strictEqual(emptyText('^', 'all'), 'No history yet');
  assert.strictEqual(emptyText('?', 'all'), 'Type what to search the web for');
  assert.strictEqual(emptyText('-', 'all'), 'No recently closed tabs');
  assert.strictEqual(emptyText('', 'all'), 'No other open tabs yet. Type to search bookmarks, history and the web');
});

test('a closed tab says how long ago it closed', () => {
  const now = Date.UTC(2026, 10, 28, 12);
  const before = (seconds) => closedWhen(now - seconds * 1000, now);
  assert.deepStrictEqual(
    [before(20), before(60), before(5 * 60 + 40), before(2 * 3600), before(30 * 3600), before(3 * 86400)],
    ['Closed just now', 'Closed 1 minute ago', 'Closed 5 minutes ago', 'Closed 2 hours ago', 'Closed yesterday', 'Closed 3 days ago'],
  );
});
