'use strict';

// src/content/actions.js: gi and Tab from field to field, with the page
// replaced by stand-ins.

const test = require('node:test');
const assert = require('node:assert');
const { SHARED, load, run } = require('./helpers');

function setup() {
  const listeners = {};
  const page = { focused: null };
  const body = { name: 'body', localName: 'body' };
  const field = (name, localName = 'input') => ({
    name,
    localName,
    selected: false,
    focus() {
      page.focused = this;
    },
    select() {
      this.selected = true;
    },
    blur() {
      page.focused = body;
    },
  });
  // A form taller than the screen: the message box is below it.
  const fields = [field('name'), field('email'), field('message', 'textarea')];
  const ctx = load(SHARED, {
    Node: { DOCUMENT_POSITION_FOLLOWING: 4 },
    addEventListener: (type, fn) => (listeners[type] ||= new Set()).add(fn),
    removeEventListener: (type, fn) => listeners[type]?.delete(fn),
  });
  ctx.Vimov.ui = { setStatus() {}, flash() {}, message() {} };
  ctx.Vimov.dom = {
    textEntries: ({ everywhere = false } = {}) => (everywhere ? fields : fields.slice(0, 2)),
    deepActiveElement: () => page.focused,
    isEditable: (el) => fields.includes(el),
    visibleRect: () => ({ left: 0, top: 0, right: 10, bottom: 10 }),
  };
  run(ctx, ['src/content/core.js', 'src/content/actions.js']);
  const leave = (to) => {
    page.focused = to;
    for (const fn of listeners.focusout || []) fn();
  };
  return { Vimov: ctx.Vimov, page, body, listeners, leave };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

test('after gi, Tab and Shift+Tab go field to field, round at the ends, until Esc', () => {
  const { Vimov, page, body } = setup();
  Vimov.actions.focusInput(1);
  assert.strictEqual(page.focused.name, 'name');
  const key = (k) => Vimov.mode.current.onKey(k);
  const visits = ['<tab>', '<tab>', '<tab>', '<s-tab>'].map((k) => (key(k), page.focused.name));
  // The message box is off screen, and still one Tab away.
  assert.deepStrictEqual(visits, ['email', 'message', 'name', 'message']);
  assert.strictEqual(page.focused.selected, false); // a textarea isn't selected, an input is
  assert.strictEqual(key('a'), false); // typed into the field
  assert.strictEqual(key('<esc>'), true);
  assert.strictEqual(page.focused, body);
  assert.strictEqual(Vimov.mode.current, null);
});

test('2gi starts at the second field, and Tab selects an input’s text as Firefox’s does', () => {
  const { Vimov, page } = setup();
  Vimov.actions.focusInput(2);
  assert.strictEqual(page.focused.name, 'email');
  Vimov.mode.current.onKey('<s-tab>');
  assert.deepStrictEqual([page.focused.name, page.focused.selected], ['name', true]);
});

test('Tab goes back to its usual self once the focus leaves the text fields', async () => {
  const { Vimov, listeners, leave } = setup();
  Vimov.actions.focusInput(1);
  // Clicking into another field keeps it going.
  leave(Vimov.dom.textEntries({ everywhere: true })[2]);
  await tick();
  assert.strictEqual(Vimov.mode.current?.name, 'fields');
  leave({ name: 'send', localName: 'button' });
  await tick();
  assert.strictEqual(Vimov.mode.current, null);
  assert.strictEqual(listeners.focusout.size, 0);
});
