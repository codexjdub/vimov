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
    refuses: false, // as one disabled since the list was made
    focus() {
      if (!this.refuses) page.focused = this;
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
  // Tab pressed in the field: Vimov's mode sees it first, then the page
  // (`page.takes` when it keeps it for itself), then the window as it
  // bubbles up.
  const tab = (shiftKey = false) => {
    const event = {
      type: 'keydown', key: 'Tab', code: 'Tab', shiftKey, altKey: false, ctrlKey: false, metaKey: false,
      isTrusted: true, isComposing: false, getModifierState: () => false, defaultPrevented: false,
      preventDefault() { this.defaultPrevented = true; },
    };
    if (ctx.Vimov.mode.current?.onKey(shiftKey ? '<s-tab>' : '<tab>', event)) return event;
    if (page.takes) event.preventDefault();
    for (const fn of listeners.keydown || []) fn(event);
    return event;
  };
  return { Vimov: ctx.Vimov, page, body, fields, listeners, leave, tab };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

test('after gi, Tab and Shift+Tab go field to field, round at the ends, until Esc', () => {
  const { Vimov, page, body, tab } = setup();
  Vimov.actions.focusInput(1);
  assert.strictEqual(page.focused.name, 'name');
  const visits = [false, false, false, true].map((shift) => (tab(shift), page.focused.name));
  // The message box is off screen, and still one Tab away.
  assert.deepStrictEqual(visits, ['email', 'message', 'name', 'message']);
  assert.strictEqual(page.focused.selected, false); // a textarea isn't selected, an input is
  assert.strictEqual(tab().defaultPrevented, true); // Firefox's own Tab doesn't go too
  const key = (k) => Vimov.mode.current.onKey(k);
  assert.strictEqual(key('a'), false); // typed into the field
  assert.strictEqual(key('<esc>'), true);
  assert.strictEqual(page.focused, body);
  assert.strictEqual(Vimov.mode.current, null);
});

test('2gi starts at the second field, and Tab selects an input’s text as Firefox’s does', () => {
  const { Vimov, page, tab } = setup();
  Vimov.actions.focusInput(2);
  assert.strictEqual(page.focused.name, 'email');
  tab(true);
  assert.deepStrictEqual([page.focused.name, page.focused.selected], ['name', true]);
});

test('the page has Tab first: a code editor indenting, or a suggestion list taking the one picked, keeps it', () => {
  const { Vimov, page, tab } = setup();
  Vimov.actions.focusInput(1);
  page.takes = true;
  tab();
  assert.strictEqual(page.focused.name, 'name');
  page.takes = false;
  tab();
  assert.strictEqual(page.focused.name, 'email');
});

test('a field that turns the focus down is passed over', () => {
  const { Vimov, page, fields, tab } = setup();
  Vimov.actions.focusInput(1);
  fields[1].refuses = true;
  tab();
  assert.strictEqual(page.focused.name, 'message');
  // With none that takes it, the focus stays where it is.
  fields.forEach((field) => (field.refuses = true));
  tab();
  assert.strictEqual(page.focused.name, 'message');
});

test('a field the page takes away ends it, and the next key is Vimov’s', () => {
  const { Vimov, page, body, listeners } = setup();
  Vimov.actions.focusInput(1);
  page.focused = body; // removed, which says nothing to focusout
  assert.strictEqual(Vimov.mode.current.onKey('j'), false);
  assert.strictEqual(Vimov.mode.current, null);
  assert.deepStrictEqual([listeners.focusout.size, listeners.keydown.size], [0, 0]);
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
  assert.deepStrictEqual([listeners.focusout.size, listeners.keydown.size], [0, 0]);
});
