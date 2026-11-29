'use strict';

// Command registry, shared by the content script (dispatch, help overlay) and
// the options page (validation, reference). Implementations live in
// src/content/actions.js.

globalThis.Vimov = globalThis.Vimov || {};

(() => {
  const HINT_ACTIONS = {
    click: 'Click a link, button or field',
    newTab: 'Open a link in a new background tab',
    newTabFg: 'Open a link in a new tab and switch to it',
    copyUrl: 'Copy a link’s URL',
    hover: 'Hover over an element',
    focus: 'Focus an element',
  };

  const SEARCH_SOURCES = {
    all: 'Search tabs, bookmarks, history and the web',
    tabs: 'Search open tabs',
    bookmarks: 'Search bookmarks',
    history: 'Search history',
    closed: 'Search recently closed tabs',
  };
  // Words that limit the vbar to one source, as in Firefox's address bar,
  // and - for closed tabs, which the address bar doesn't list.
  const SEARCH_SYMBOLS = { '*': 'bookmarks', '%': 'tabs', '^': 'history', '-': 'closed', '?': 'web' };

  // `options` maps option names to types: an array lists the allowed values,
  // otherwise 'boolean', 'number' or 'string'. `required` lists options a
  // mapping must set. `description` may depend on the options.
  const COMMANDS = {
    scrollDown: { category: 'Scrolling', description: 'Scroll down' },
    scrollUp: { category: 'Scrolling', description: 'Scroll up' },
    scrollLeft: { category: 'Scrolling', description: 'Scroll left' },
    scrollRight: { category: 'Scrolling', description: 'Scroll right' },
    scrollHalfDown: { category: 'Scrolling', description: 'Scroll down half a page' },
    scrollHalfUp: { category: 'Scrolling', description: 'Scroll up half a page' },
    scrollPageDown: { category: 'Scrolling', description: 'Scroll down a page' },
    scrollPageUp: { category: 'Scrolling', description: 'Scroll up a page' },
    scrollToTop: { category: 'Scrolling', description: 'Scroll to the top' },
    scrollToBottom: { category: 'Scrolling', description: 'Scroll to the bottom' },
    scrollToLeft: { category: 'Scrolling', description: 'Scroll all the way left' },
    scrollToRight: { category: 'Scrolling', description: 'Scroll all the way right' },

    goBack: { category: 'Page', description: 'Go back in history' },
    goForward: { category: 'Page', description: 'Go forward in history' },
    reload: {
      category: 'Page',
      description: (o) => (o.hard ? 'Reload, bypassing the cache' : 'Reload the page'),
      options: { hard: 'boolean' },
    },
    goUp: { category: 'Page', description: 'Go up one level in the URL' },
    goRoot: { category: 'Page', description: 'Go to the root of the site' },
    nextPage: { category: 'Page', description: 'Follow the link to the next page' },
    previousPage: { category: 'Page', description: 'Follow the link to the previous page' },
    copyUrl: {
      category: 'Page',
      description: (o) => (o.format === 'markdown' ? 'Copy the page as a Markdown link' : 'Copy the page URL'),
      options: { format: ['url', 'markdown'] },
    },
    openClipboard: {
      category: 'Page',
      description: (o) =>
        o.newTab ? 'Open the URL on the clipboard in a new tab, or search for its text' : 'Open the URL on the clipboard, or search for its text',
      options: { newTab: 'boolean' },
    },
    readerView: { category: 'Page', description: 'Open the page in Reader View' },
    screenshot: { category: 'Page', description: 'Take a screenshot, from the top of the page down to as far as you’ve scrolled' },
    focusInput: { category: 'Page', description: 'Focus the first text field in view (nth with a count)' },
    enterInsertMode: { category: 'Page', description: 'Pass every key to the page until Esc' },
    openUrl: {
      category: 'Page',
      description: (o) => (o.url ? `Open ${o.url}` : 'Open a URL') + (o.newTab ? ' in a new tab' : ''),
      options: { url: 'string', newTab: 'boolean' },
      required: ['url'],
    },

    linkHints: {
      category: 'Links',
      description: (o) => HINT_ACTIONS[o.action || 'click'],
      options: { action: Object.keys(HINT_ACTIONS) },
    },

    find: { category: 'Find', description: 'Find in page' },
    findNext: { category: 'Find', description: 'Go to the next match' },
    findPrevious: { category: 'Find', description: 'Go to the previous match' },

    search: {
      category: 'Search',
      description: (o) => SEARCH_SOURCES[o.in || 'all'] + (o.newTab ? ', opening in a new tab' : ''),
      options: { in: Object.keys(SEARCH_SOURCES), newTab: 'boolean' },
    },

    // `vertical`: the description with tabs down the side.
    nextTab: { category: 'Tabs', description: 'Go one tab right', vertical: 'Go one tab down' },
    previousTab: { category: 'Tabs', description: 'Go one tab left', vertical: 'Go one tab up' },
    firstTab: { category: 'Tabs', description: 'Go to the first tab' },
    lastTab: { category: 'Tabs', description: 'Go to the last tab' },
    newTab: { category: 'Tabs', description: 'Open a new tab' },
    closeTab: { category: 'Tabs', description: 'Close the tab' },
    restoreTab: { category: 'Tabs', description: 'Reopen the last closed tab' },
    duplicateTab: { category: 'Tabs', description: 'Duplicate the tab' },
    moveTabLeft: { category: 'Tabs', description: 'Move the tab left', vertical: 'Move the tab up' },
    moveTabRight: { category: 'Tabs', description: 'Move the tab right', vertical: 'Move the tab down' },
    togglePinTab: { category: 'Tabs', description: 'Pin or unpin the tab' },

    // `repeats: false`: . doesn't repeat it (src/content/main.js). Scrolling
    // is a key already, and help and the command line only open a box.
    repeat: { category: 'Other', description: 'Repeat the last command, other than scrolling', repeats: false },
    showHelp: { category: 'Other', description: 'Show this help', repeats: false },
    commandLine: { category: 'Other', description: 'Open the command line: :off, :pass and :on for this site, :settings', repeats: false },
    openOptions: { category: 'Other', description: 'Open the options page' },
  };

  Vimov.COMMANDS = COMMANDS;
  Vimov.SEARCH_SOURCES = SEARCH_SOURCES;
  Vimov.SEARCH_SYMBOLS = SEARCH_SYMBOLS;
  // The source a vbar query searches: its last symbol word, or `source`.
  // Own properties only, so words like "constructor" stay search words.
  Vimov.searchSource = (words, source) =>
    words.reduce((where, word) => (Object.hasOwn(SEARCH_SYMBOLS, word) ? SEARCH_SYMBOLS[word] : where), source);
  Vimov.CATEGORIES = ['Scrolling', 'Page', 'Links', 'Find', 'Search', 'Tabs', 'Other'];

  // Whether . repeats the command `name`.
  Vimov.repeats = (name) =>
    Object.hasOwn(COMMANDS, name) && COMMANDS[name].category !== 'Scrolling' && COMMANDS[name].repeats !== false;

  // `layout` is { verticalTabs }, for the words of the tab commands.
  Vimov.describeCommand = (name, options = {}, layout = {}) => {
    const { description, vertical } = COMMANDS[name] || {};
    if (layout.verticalTabs && vertical) return vertical;
    if (!description) return name;
    return typeof description === 'function' ? description(options) : description;
  };
})();
