'use strict';

// src/content/main.js: routing key presses, with the DOM and the page
// replaced by stand-ins.

const test = require('node:test');
const assert = require('node:assert');
const { SHARED, load, run, event } = require('./helpers');

// `frame`: in an iframe at `url`, in a tab showing `top`.
async function setup(stored = {}, local = {}, { frame = null } = {}) {
  const listeners = {};
  const body = { localName: 'body' };
  const field = { localName: 'input', blur() {} };
  const page = { active: body, viewer: false, failing: null };
  const ran = [];
  const messages = [];
  const next = []; // what the list of keys that can follow showed, each time
  const onChanged = event();
  // The background page's memory of the last command, for .
  let remembered = null;
  const sendMessage = async (message) => {
    if (message.cmd === 'remember') remembered = { command: message.command, options: message.options, count: message.count };
    if (message.cmd === 'topUrl') return { ok: true, result: frame?.top };
    return message.cmd === 'lastCommand' ? { ok: true, result: remembered } : {};
  };
  const ctx = load(SHARED, {
    console: { ...console, error() {} }, // failures are logged; keep test output clean
    document: { querySelector: (selector) => (page.viewer && selector === 'largitude-popup:popover-open' ? {} : null) },
    browser: {
      storage: {
        sync: { get: async (defaults) => ({ ...defaults, ...stored }) },
        local: { get: async (defaults) => ({ ...defaults, ...local }) },
        onChanged,
      },
      runtime: { onMessage: event(), sendMessage },
    },
    location: { href: frame?.url ?? 'https://example.com/' },
    addEventListener: (type, fn) => (listeners[type] ||= []).push(fn),
  });
  ctx.window = ctx;
  ctx.top = frame ? {} : ctx;
  ctx.Vimov.ui = { setStatus() {}, message: (text) => messages.push(text), showNext: (rows) => next.push(JSON.parse(JSON.stringify(rows))) };
  ctx.Vimov.dom = { deepActiveElement: () => page.active, isEditable: (el) => el === field };
  ctx.Vimov.find = { clear: () => false };
  run(ctx, ['src/shared/reference.js', 'src/content/core.js']);
  // Every command just records that it ran, with its count, unless it's
  // the one set to fail.
  ctx.Vimov.actions = new Proxy({}, {
    get: (_, command) => (n) => {
      if (page.failing === command) throw new Error('Firefox said no');
      ran.push(`${command}:${n}`);
    },
  });
  run(ctx, ['src/content/main.js']);
  await new Promise((resolve) => setTimeout(resolve, 0)); // settings load

  const fire = (type, key, code, { shiftKey = false, repeat = false } = {}) => {
    const e = {
      type, key, code, shiftKey, isTrusted: true, isComposing: false, repeat,
      altKey: false, ctrlKey: false, metaKey: false, getModifierState: () => false,
      prevented: false, stopped: false,
      preventDefault() { this.prevented = true; },
      stopImmediatePropagation() { this.stopped = true; },
    };
    for (const fn of listeners[type] || []) fn(e);
    return e;
  };
  const press = (key, code, options) => [fire('keydown', key, code, options), fire('keypress', key, code, options), fire('keyup', key, code, options)];
  // Storage changing elsewhere: the options page, or the background page.
  const change = async (area, values) => {
    Object.assign(area === 'local' ? local : stored, values);
    await onChanged.fire(Object.fromEntries(Object.entries(values).map(([k, v]) => [k, { newValue: v }])), area);
    await new Promise((resolve) => setTimeout(resolve, 0));
  };
  return { fire, press, page, body, field, ran, messages, next, change, mode: ctx.Vimov.mode };
}

test('a mapped key runs its command and is hidden from the page', async () => {
  const { press, ran } = await setup();
  const [down, keypress, up] = press('j', 'KeyJ');
  assert.deepStrictEqual(ran, ['scrollDown:1']);
  assert.deepStrictEqual([down.prevented, keypress.prevented, up.stopped], [true, true, true]);
});

test('counts and sequences', async () => {
  const { press, ran } = await setup();
  press('5', 'Digit5');
  press('j', 'KeyJ');
  press('g', 'KeyG');
  press('g', 'KeyG');
  assert.deepStrictEqual(ran, ['scrollDown:5', 'scrollToTop:1']);
});

test('typing in a text field reaches the page', async () => {
  const { press, page, field, ran } = await setup();
  page.active = field;
  const [down, keypress] = press('j', 'KeyJ');
  assert.deepStrictEqual(ran, []);
  assert.deepStrictEqual([down.prevented, keypress.prevented, keypress.stopped], [false, false, false]);
});

test('a key whose keyup went to another tab doesn\'t swallow its next press', async () => {
  const { fire, page, field, ran } = await setup();
  // K switches tabs on keydown, so its keyup lands in the other tab.
  fire('keydown', 'K', 'KeyK', { shiftKey: true });
  assert.deepStrictEqual(ran, ['nextTab:1']);
  // Back on this page, typing k in a text field.
  page.active = field;
  const down = fire('keydown', 'k', 'KeyK');
  const keypress = fire('keypress', 'k', 'KeyK');
  assert.deepStrictEqual([down.prevented, keypress.prevented, keypress.stopped], [false, false, false]);
});

test('keys passed through to a site reach it, digits included', async () => {
  const { press, ran } = await setup({ exclusions: 'example.com 3 f' });
  const [three] = press('3', 'Digit3');
  const [f] = press('f', 'KeyF');
  press('j', 'KeyJ');
  assert.deepStrictEqual([three.prevented, three.stopped, f.prevented], [false, false, false]);
  // 3 went to the page, so it isn't a count for j.
  assert.deepStrictEqual(ran, ['scrollDown:1']);
});

test('an iframe follows the line for the page in its tab, unless one is for the iframe', async () => {
  const embed = { url: 'https://player.example.org/embed/1', top: 'https://example.com/watch' };
  const off = await setup({ exclusions: 'example.com' }, {}, { frame: embed });
  const [j] = off.press('j', 'KeyJ');
  assert.deepStrictEqual([off.ran, j.prevented, j.stopped], [[], false, false]);

  const passing = await setup({ exclusions: 'example.com f' }, {}, { frame: embed });
  const [f] = passing.press('f', 'KeyF');
  passing.press('j', 'KeyJ');
  assert.deepStrictEqual([passing.ran, f.prevented], [['scrollDown:1'], false]);

  const own = await setup({ exclusions: 'example.com\nplayer.example.org k' }, {}, { frame: embed });
  own.press('j', 'KeyJ');
  own.press('k', 'KeyK');
  assert.deepStrictEqual(own.ran, ['scrollDown:1']);

  // A page Vimov is on leaves its iframes on.
  const on = await setup({ exclusions: 'example.net' }, {}, { frame: embed });
  on.press('j', 'KeyJ');
  assert.deepStrictEqual(on.ran, ['scrollDown:1']);
});

test('a mode that ends without taking a key leaves it to Vimov’s keys; one still on hides it', async () => {
  const { press, ran, mode } = await setup();
  const ending = { name: 'fields', shield: false, onKey: () => (mode.exit(ending), false) };
  mode.enter(ending);
  const [j] = press('j', 'KeyJ');
  assert.deepStrictEqual([ran, j.prevented, mode.current], [['scrollDown:1'], true, null]);

  const staying = { name: 'other', onKey: () => false };
  mode.enter(staying);
  const [k] = press('k', 'KeyK');
  assert.deepStrictEqual([ran, k.prevented, k.stopped, mode.current], [['scrollDown:1'], false, true, staying]);
});

test('keys are left to Largitude while its popup is open', async () => {
  const { press, page, ran } = await setup();
  page.viewer = true;
  const [question] = press('?', 'Slash', { shiftKey: true });
  const [r] = press('r', 'KeyR');
  press('z', 'KeyZ');
  assert.deepStrictEqual(ran, []);
  assert.deepStrictEqual([question.prevented, question.stopped, r.prevented, r.stopped], [false, false, false, false]);
  // Once it closes, the keys are Vimov's again, with no z left half typed.
  page.viewer = false;
  press('H', 'KeyH', { shiftKey: true });
  press('?', 'Slash', { shiftKey: true });
  assert.deepStrictEqual(ran, ['goBack:1', 'showHelp:1']);
});

test('a command that fails says what didn\'t work, in plain words', async () => {
  const { press, page, messages } = await setup();
  page.failing = 'reload';
  press('r', 'KeyR');
  page.failing = 'search';
  press('O', 'KeyO', { shiftKey: true });
  assert.deepStrictEqual(messages, [
    'Couldn’t reload the page',
    'Couldn’t search tabs, bookmarks, history and the web, opening in a new tab',
  ]);
});

test('half a second into a sequence, the keys that can follow it are listed', async () => {
  const { press, next } = await setup();
  press('g', 'KeyG');
  assert.deepStrictEqual(next.at(-1), []);
  await new Promise((resolve) => setTimeout(resolve, 600));
  const listed = next.at(-1);
  assert.deepStrictEqual(listed.slice(0, 2), [
    { key: 'gg', description: 'Scroll to the top' },
    { key: 'gu', description: 'Go up one level in the URL' },
  ]);
  assert(listed.some((row) => row.key === 'gt' && row.description === 'Go one tab right'));
  // The next key hides it, and typed quickly it never shows.
  press('g', 'KeyG');
  assert.deepStrictEqual(next.at(-1), []);
  press('g', 'KeyG');
  press('t', 'KeyT');
  await new Promise((resolve) => setTimeout(resolve, 600));
  assert.deepStrictEqual(next.at(-1), []);
});

test('a key that starts a longer sequence is listed with an ellipsis', async () => {
  const { press, next } = await setup({ keymap: 'map gxa scrollDown\nmap gxb scrollUp' });
  press('g', 'KeyG');
  await new Promise((resolve) => setTimeout(resolve, 600));
  assert(next.at(-1).some((row) => row.key === 'gx' && row.description === '…'));
});

test('with tabs down the side, J goes to the next tab and K to the previous one', async () => {
  const { press, ran } = await setup({ tabLayout: 'side' });
  press('J', 'KeyJ', { shiftKey: true });
  press('K', 'KeyK', { shiftKey: true });
  assert.deepStrictEqual(ran, ['nextTab:1', 'previousTab:1']);
});

test('your own J and K mappings win over the tab layout', async () => {
  const { press, ran } = await setup({ tabLayout: 'side', keymap: 'map J previousTab' });
  press('J', 'KeyJ', { shiftKey: true });
  assert.deepStrictEqual(ran, ['previousTab:1']);
});

test('by default J and K follow Firefox: down the side, J goes to the next tab', async () => {
  const { press, ran } = await setup({}, { firefoxVerticalTabs: true });
  press('J', 'KeyJ', { shiftKey: true });
  assert.deepStrictEqual(ran, ['nextTab:1']);
});

test('following Firefox, J and K switch when Firefox\'s layout does', async () => {
  const { press, ran, change } = await setup({ tabLayout: 'firefox' }, { firefoxVerticalTabs: false });
  press('J', 'KeyJ', { shiftKey: true });
  await change('local', { firefoxVerticalTabs: true });
  press('J', 'KeyJ', { shiftKey: true });
  // Firefox's layout counts only when you chose to follow it.
  await change('sync', { tabLayout: 'top' });
  press('J', 'KeyJ', { shiftKey: true });
  assert.deepStrictEqual(ran, ['previousTab:1', 'nextTab:1', 'previousTab:1']);
});

test('the keys that can follow g describe tab commands in the layout\'s words', async () => {
  const { press, next } = await setup({ tabLayout: 'side' });
  press('g', 'KeyG');
  await new Promise((resolve) => setTimeout(resolve, 600));
  const rows = Object.fromEntries(next.at(-1).map((r) => [r.key, r.description]));
  assert.strictEqual(rows.gt, 'Go one tab down');
  assert.strictEqual(rows.gT, 'Go one tab up');
});

// . asks the background page for the last command, so it runs a moment later.
const answered = () => new Promise((resolve) => setTimeout(resolve, 0));

test('. repeats the last command that isn’t scrolling, help or the command line', async () => {
  const { press, ran } = await setup();
  press('x', 'KeyX');
  press('j', 'KeyJ');
  press('?', 'Slash', { shiftKey: true });
  press('.', 'Period');
  await answered();
  assert.deepStrictEqual(ran, ['closeTab:1', 'scrollDown:1', 'showHelp:1', 'closeTab:1']);
});

test('. keeps the count, and a count typed before it replaces it from then on', async () => {
  const { press, ran } = await setup();
  press('2', 'Digit2');
  press('>', 'Period', { shiftKey: true });
  press('>', 'Period', { shiftKey: true });
  press('.', 'Period');
  await answered();
  press('5', 'Digit5');
  press('.', 'Period');
  await answered();
  press('.', 'Period');
  await answered();
  assert.deepStrictEqual(ran, ['moveTabRight:2', 'moveTabRight:2', 'moveTabRight:5', 'moveTabRight:5']);
});

test('. with nothing to repeat says so, and holding it down repeats nothing more', async () => {
  const { fire, press, ran, messages } = await setup();
  press('.', 'Period');
  await answered();
  assert.deepStrictEqual([ran, messages], [[], ['Nothing to repeat yet']]);
  press('x', 'KeyX');
  fire('keydown', '.', 'Period');
  fire('keydown', '.', 'Period', { repeat: true });
  fire('keydown', '.', 'Period', { repeat: true });
  await answered();
  assert.deepStrictEqual(ran, ['closeTab:1', 'closeTab:1']);
});
