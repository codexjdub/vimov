'use strict';

// src/content/ui.js: what the page can see of typing in Vimov's boxes.

const test = require('node:test');
const assert = require('node:assert');
const { load, run } = require('./helpers');

const TEXT_EVENTS = ['beforeinput', 'input', 'textInput', 'compositionstart', 'compositionupdate',
  'compositionend', 'paste', 'cut', 'copy'];

// ui.js with enough of a DOM to build its host. Events reach the window's
// listeners aimed at the host, as the shadow root's are retargeted for the
// page, or at one of the page's own elements.
function setup() {
  const windowListeners = {};
  const focused = { dispatched: [], dispatchEvent: (event) => focused.dispatched.push(event) };
  const shadow = { activeElement: focused, append() {} };
  const host = { style: {}, attachShadow: () => shadow, matches: () => true, showPopover() {} };
  const documentElement = { append: (node) => (node.parentNode = documentElement) };
  const ctx = load([], {
    Vimov: {},
    document: {
      documentElement,
      querySelector: () => null,
      querySelectorAll: () => [],
      createElementNS: (ns, tag) => (tag === 'vimov-ui' ? host : { tag }),
    },
    addEventListener: (type, fn, capture) => (windowListeners[type] ||= []).push({ fn, capture }),
    Event: class {
      constructor(type) {
        this.type = type;
      }
    },
  });
  run(ctx, ['src/content/ui.js']);
  const fire = (type, target) => {
    const event = { type, target, data: 'secret', stopped: false };
    event.stopImmediatePropagation = () => (event.stopped = true);
    for (const { fn } of windowListeners[type] || []) fn(event);
    return event;
  };
  return { ui: ctx.Vimov.ui, windowListeners, host, shadow, focused, fire };
}

test('text events are listened for on the window, in the capture phase, as ui.js loads', () => {
  const { windowListeners } = setup();
  for (const type of TEXT_EVENTS) {
    assert.strictEqual(windowListeners[type]?.length, 1, type);
    assert.strictEqual(windowListeners[type][0].capture, true, type);
  }
});

test('text events from Vimov’s boxes stop at the window, before the page’s listeners', () => {
  const { ui, host, focused, fire } = setup();
  ui.root(); // the host is made
  for (const type of TEXT_EVENTS) {
    assert.strictEqual(fire(type, host).stopped, true, type);
  }
  // The box's own input listeners get an input of their own, with nothing
  // typed in it; nothing else is sent on.
  assert.strictEqual(focused.dispatched.length, 1);
  assert.strictEqual(focused.dispatched[0].type, 'input');
  assert.strictEqual('data' in focused.dispatched[0], false);
});

test('an input with nothing focused in the UI is still stopped', () => {
  const { ui, host, shadow, fire } = setup();
  ui.root();
  shadow.activeElement = null;
  assert.strictEqual(fire('input', host).stopped, true);
});

test('the page’s own fields keep their text events, before and after the UI is made', () => {
  const { ui, host, focused, fire } = setup();
  const field = { localName: 'input' };
  assert.strictEqual(fire('input', host).stopped, false); // no UI yet: not Vimov's
  ui.root();
  for (const type of TEXT_EVENTS) {
    assert.strictEqual(fire(type, field).stopped, false, type);
  }
  assert.strictEqual(focused.dispatched.length, 0);
});
