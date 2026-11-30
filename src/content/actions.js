'use strict';

// Command implementations. Each is called with (count, options, keyEvent);
// count is 1 when none was typed.

Vimov.actions = (() => {
  const { dom, ui, scroll } = Vimov;
  const settings = () => Vimov.state.settings;
  // Smooth scrolling animates a single press. A held j, k, h or l then glides
  // at this many steps a second; other held keys, and every key with smooth
  // scrolling off, jump on each repeat.
  const GLIDE_STEPS_PER_SECOND = 15;
  const smooth = (event) => settings().smoothScroll && !event?.repeat;
  const step = (n) => settings().scrollStep * n;

  // scrollDown and the like: a step per press (times the count), gliding on
  // while the key is held (src/content/scroll.js).
  const line = (axis, dir) => (n, _, e) => {
    if (!settings().smoothScroll) return scroll.by(axis, { px: dir * step(n) }, false);
    return scroll.press(axis, dir, {
      distance: e?.repeat ? 0 : step(n),
      speed: step(GLIDE_STEPS_PER_SECOND),
      code: e?.code,
    });
  };
  const tabCommand = (cmd) => (count) => Vimov.bg(cmd, { count });

  // The page as a Markdown link, [Title](url): brackets in the title are
  // escaped, and what would end the link early is encoded in the URL.
  function markdownLink(title, url) {
    const text = title.replace(/\s+/g, ' ').trim().replace(/[\\[\]]/g, '\\$&') || url;
    const href = url.replace(/[\s()<>]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`);
    return `[${text}](${href})`;
  }

  // The URL n levels up the path, without query or fragment.
  function upUrl(href, n) {
    const url = new URL(href);
    const parts = url.pathname.split('/').filter(Boolean);
    const kept = parts.slice(0, Math.max(0, parts.length - n));
    url.pathname = kept.length ? `/${kept.join('/')}/` : '/';
    url.search = '';
    url.hash = '';
    return url.href;
  }

  function navigate(href) {
    if (href !== location.href) location.href = href;
  }

  // After gi, until Esc or the focus leaves the text fields: Tab and
  // Shift+Tab go to the next and previous text field on the page, skipping
  // the buttons and links between and going round at the end. Everything
  // else is typed, as in any field. The page has Tab first: a code editor
  // indenting, or a suggestion list taking the one picked, keeps it.
  function fieldByField() {
    const step = (dir) => {
      const fields = dom.textEntries({ everywhere: true });
      if (!fields.length) return;
      const here = dom.deepActiveElement();
      let i = fields.indexOf(here);
      // From a field Vimov doesn't count, such as one in a shadow root: the
      // next one after it in the page.
      if (i === -1) {
        const after = fields.findIndex((field) => here?.compareDocumentPosition?.(field) & Node.DOCUMENT_POSITION_FOLLOWING);
        i = after === -1 ? (dir > 0 ? -1 : 0) : after - (dir > 0 ? 1 : 0);
      }
      // A field can still turn the focus down (one a script just disabled),
      // so on to the one after it, until one takes it.
      for (let tries = 0; tries < fields.length; tries++) {
        i = (i + dir + fields.length) % fields.length;
        const next = fields[i];
        next.focus();
        if (dom.deepActiveElement() !== next) continue;
        if (next.localName === 'input') next.select?.(); // as Tab does
        const rect = dom.visibleRect(next);
        if (rect) ui.flash(rect);
        return;
      }
    };
    // Tab as it bubbles up from the field, once the page's own listeners
    // have had it.
    const onTab = (event) => {
      if (!event.isTrusted || event.defaultPrevented || event.isComposing) return;
      const key = Vimov.keys.fromEvent(event);
      if (key !== '<tab>' && key !== '<s-tab>') return;
      event.preventDefault();
      step(key === '<tab>' ? 1 : -1);
    };
    // Gone to something that isn't a text field: a click, or the page.
    const left = () => setTimeout(() => !dom.isEditable(dom.deepActiveElement()) && Vimov.mode.exit(mode));
    const mode = {
      name: 'fields',
      status: 'Tab next field · Shift+Tab previous · Esc leave',
      shield: false,
      onKey(key) {
        // The page took the field away, which says nothing to focusout:
        // this key is Vimov's, as if gi had never been typed.
        if (!dom.isEditable(dom.deepActiveElement())) {
          Vimov.mode.exit(mode);
          return false;
        }
        if (key !== '<esc>') return false; // Tab goes to the page, then onTab
        dom.deepActiveElement()?.blur?.();
        Vimov.mode.exit(mode);
        return true;
      },
      onExit() {
        removeEventListener('focusout', left, true);
        removeEventListener('keydown', onTab);
      },
    };
    addEventListener('focusout', left, true);
    addEventListener('keydown', onTab);
    Vimov.mode.enter(mode);
  }

  return {
    scrollDown: line('y', 1),
    scrollUp: line('y', -1),
    scrollLeft: line('x', -1),
    scrollRight: line('x', 1),
    scrollHalfDown: (n, _, e) => scroll.by('y', { pages: n / 2 }, smooth(e)),
    scrollHalfUp: (n, _, e) => scroll.by('y', { pages: -n / 2 }, smooth(e)),
    scrollPageDown: (n, _, e) => scroll.by('y', { pages: n }, smooth(e)),
    scrollPageUp: (n, _, e) => scroll.by('y', { pages: -n }, smooth(e)),
    scrollToTop: (n, _, e) => scroll.to('y', false, smooth(e)),
    scrollToBottom: (n, _, e) => scroll.to('y', true, smooth(e)),
    scrollToLeft: (n, _, e) => scroll.to('x', false, smooth(e)),
    scrollToRight: (n, _, e) => scroll.to('x', true, smooth(e)),

    goBack: (n) => history.go(-n),
    goForward: (n) => history.go(n),
    reload: (n, { hard }) => Vimov.bg('reload', { hard }),
    goUp: (n) => navigate(upUrl(location.href, n)),
    goRoot: () => navigate(new URL('/', location.href).href),
    nextPage: () => Vimov.pages.follow('next'),
    previousPage: () => Vimov.pages.follow('previous'),
    copyUrl: (n, { format }) => Vimov.copyText(format === 'markdown' ? markdownLink(document.title, location.href) : location.href),
    openClipboard: (n, { newTab }) => Vimov.bg('openClipboard', { newTab: !!newTab }),
    readerView: () => Vimov.bg('readerView'),

    focusInput: (n) => {
      const fields = dom.textEntries();
      if (!fields.length) return ui.message('No text fields in view');
      const el = fields[Math.min(n, fields.length) - 1];
      el.focus();
      ui.flash(dom.visibleRect(el));
      fieldByField();
    },

    openUrl: (n, { url, newTab }) => {
      let href;
      try {
        href = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`).href;
      } catch {
        return ui.message(`Can’t open ${url}: it isn’t a web address`);
      }
      if (newTab) return Vimov.bg('openUrl', { url: href, active: true });
      return navigate(href);
    },

    enterInsertMode: () => {
      const mode = {
        name: 'insert',
        status: '-- INSERT --',
        shield: false,
        onKey(key) {
          if (key !== '<esc>') return false;
          Vimov.mode.exit(mode);
          return true;
        },
      };
      Vimov.mode.enter(mode);
    },

    linkHints: (n, { action }) => Vimov.hints.start(action),

    find: () => Vimov.find.start(),
    findNext: (n) => Vimov.find.next(1, n),
    findPrevious: (n) => Vimov.find.next(-1, n),

    // The bar opens in the top frame; from an iframe, the background page passes it up.
    search: (n, options) => (window.top === window ? Vimov.search.open(options) : Vimov.bg('openSearch', options)),
    // The screenshot is of the page, so it's taken from the top frame too.
    screenshot: () => (window.top === window ? Vimov.screenshot.start() : Vimov.bg('startScreenshot')),

    nextTab: tabCommand('nextTab'),
    previousTab: tabCommand('previousTab'),
    firstTab: tabCommand('firstTab'),
    lastTab: tabCommand('lastTab'),
    newTab: tabCommand('newTab'),
    closeTab: tabCommand('closeTab'),
    restoreTab: tabCommand('restoreTab'),
    duplicateTab: tabCommand('duplicateTab'),
    moveTabLeft: (n) => Vimov.bg('moveTab', { count: -n }),
    moveTabRight: (n) => Vimov.bg('moveTab', { count: n }),
    togglePinTab: tabCommand('togglePinTab'),

    showHelp: () => Vimov.help.open(),
    // In the top frame, like the vbar: what :off, :pass and :on change is
    // the page in the tab, and an iframe can be too small for the list.
    commandLine: () => (window.top === window ? Vimov.commandLine.open() : Vimov.bg('openCommandLine')),
    openOptions: () => Vimov.bg('openOptions'),
  };
})();
