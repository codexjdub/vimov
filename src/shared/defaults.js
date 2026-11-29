'use strict';

// Default key mappings and settings. Storage holds only the user's settings;
// their keymap lines are applied on top of DEFAULT_KEYMAP.

Vimov.DEFAULT_KEYMAP = `# Scrolling
map j scrollDown
map k scrollUp
map h scrollLeft
map l scrollRight
map d scrollHalfDown
map u scrollHalfUp
map gg scrollToTop
map G scrollToBottom
map zH scrollToLeft
map zL scrollToRight

# Page
map H goBack
map L goForward
map r reload
map R reload hard=true
map gu goUp
map gU goRoot
map ' nextPage
map ; previousPage
map yy copyUrl
map ym copyUrl format=markdown
map p openClipboard
map P openClipboard newTab=true
map gr readerView
map gs screenshot
map gi focusInput
map i enterInsertMode

# Links
map f linkHints
map F linkHints action=newTab
map yf linkHints action=copyUrl

# Find
map / find
map n findNext
map N findPrevious

# Search
map o search
map O search newTab=true
map b search in=bookmarks
map B search in=bookmarks newTab=true
map T search in=tabs

# Tabs
map K nextTab
map J previousTab
map gt nextTab
map gT previousTab
map g0 firstTab
map g$ lastTab
map t newTab
map x closeTab
map ZZ closeTab
map X restoreTab
map yt duplicateTab
map << moveTabLeft
map >> moveTabRight
map <a-p> togglePinTab

# Other
map . repeat
map ? showHelp
map : commandLine
`;

// With tabs down the side, J goes down to the next tab and K up to the
// previous one. Applied on top of DEFAULT_KEYMAP, under the user's lines.
Vimov.VERTICAL_TABS_KEYMAP = `map J nextTab
map K previousTab
`;

Vimov.DEFAULT_SETTINGS = {
  keymap: '',
  exclusions: '',
  hintChars: 'sadfjklewcmpgh',
  scrollStep: 60,
  smoothScroll: true,
  // Which way J and K go: 'firefox' (whichever Firefox shows; see
  // src/background.js), 'top' (tabs across the top) or 'side' (down the side).
  tabLayout: 'firefox',
};

// Whether this is Zen Browser, which always shows tabs down the side, in a
// sidebar of its own: Firefox's vertical tabs setting stays off there. Zen
// calls itself Firefox but adds `zen` to runtime.getBrowserInfo() (since
// February 2026). For the background and options pages; content scripts
// can't ask.
Vimov.isZen = async () => {
  try {
    return !!(await browser.runtime.getBrowserInfo?.())?.zen;
  } catch {
    return false;
  }
};

// Whether tabs run down the side, from the settings and, for 'firefox',
// what the background page last read from Firefox.
Vimov.verticalTabs = (settings, firefoxVertical) =>
  settings.tabLayout === 'side' || (settings.tabLayout === 'firefox' && firefoxVertical === true);

// Lower-cases and de-duplicates hint characters. Returns null when fewer than
// two remain.
Vimov.normalizeHintChars = (chars) => {
  const unique = [...new Set([...String(chars).toLowerCase()].filter((c) => /\S/.test(c)))];
  return unique.length >= 2 ? unique.join('') : null;
};
