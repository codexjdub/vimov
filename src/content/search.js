'use strict';

// The vbar: one box for open tabs, bookmarks, closed tabs, history and the web. The
// background page finds and ranks the results (src/sources.js); this draws
// them and handles the keys.

Vimov.search = (() => {
  const { ui } = Vimov;
  const { el } = ui;
  const TAGS = { tab: 'Tab', bookmark: 'Bookmark', folder: 'Folder', closed: 'Closed', history: 'History', site: 'Site', web: 'Search', url: 'Open' };
  const isSymbol = (word) => Object.hasOwn(Vimov.SEARCH_SYMBOLS, word);
  const CONFIRM_TABS = 10; // a folder with more bookmarks than this asks first

  // What an empty list means, for the source the query searches: with
  // nothing typed, then with words that matched nothing.
  const NOTHING_YET = {
    all: 'No other open tabs yet. Type to search bookmarks, history and the web',
    tabs: 'No other open tabs',
    bookmarks: 'No bookmarks yet',
    history: 'No history yet',
    closed: 'No recently closed tabs',
    web: 'Type what to search the web for',
  };
  const NO_MATCH = {
    tabs: (text) => `No open tabs match “${text}”`,
    bookmarks: (text) => `No bookmarks match “${text}”`,
    history: (text) => `Nothing in your history matches “${text}”`,
    closed: (text) => `No recently closed tabs match “${text}”`,
  };
  function emptyText(query, source) {
    const words = query.trim().split(/\s+/).filter(Boolean);
    const text = words.filter((word) => !isSymbol(word)).join(' ');
    const where = Vimov.searchSource(words, source);
    if (!text) return NOTHING_YET[where] || NOTHING_YET.all;
    return (NO_MATCH[where] || ((t) => `Nothing matches “${t}”`))(text);
  }

  // `text` with the typed words in bold.
  function marked(text, words) {
    const span = el('span');
    if (!words.length) {
      span.textContent = text;
      return span;
    }
    const sorted = [...words].sort((a, b) => b.length - a.length).map(Vimov.keys.escapeRegExp);
    let last = 0;
    for (const m of text.matchAll(new RegExp(sorted.join('|'), 'giu'))) {
      span.append(text.slice(last, m.index), el('b', '', m[0]));
      last = m.index + m[0].length;
    }
    span.append(text.slice(last));
    return span;
  }

  const shortUrl = (url) => url.replace(/^https?:\/\//, '');

  // When a tab was closed, as "Closed 5 minutes ago".
  const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  const UNITS = [['day', 86400], ['hour', 3600], ['minute', 60]];
  function closedWhen(time, now = Date.now()) {
    const seconds = Math.max(0, (now - time) / 1000);
    const [unit, size] = UNITS.find(([, s]) => seconds >= s) || ['second', 1];
    return `Closed ${unit === 'second' ? 'just now' : relative.format(-Math.floor(seconds / size), unit)}`;
  }

  // Line drawings for the rows that aren't a site: a magnifier for a web
  // search, a folder for a bookmark folder.
  const GLYPHS = {
    web: 'M11.5 7a4.5 4.5 0 1 1-9 0a4.5 4.5 0 1 1 9 0M10.3 10.3 14 14',
    folder: 'M2 5a1 1 0 0 1 1-1h3l1.5 1.5H13a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z',
  };
  const SVG = 'http://www.w3.org/2000/svg';

  function glyph(path) {
    const box = el('span', 'icon glyph');
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    const line = document.createElementNS(SVG, 'path');
    line.setAttribute('d', path);
    svg.append(line);
    box.append(svg);
    return box;
  }

  // A hue from 0 to 359 for a site's name, the same every time.
  function hue(name) {
    let h = 0;
    for (const char of name) h = (h * 31 + char.codePointAt(0)) % 360;
    return h;
  }

  // A tile with the first letter of the site's name (github for
  // www.github.com), for a site without an icon. Its soft tint comes from
  // the name, so a site's rows look alike and different sites stand apart.
  function letter(result) {
    let name = '';
    try {
      name = new URL(result.url).hostname.replace(/^www\./, '');
    } catch {}
    name ||= result.title || '';
    const tile = el('span', 'icon letter', (Array.from(name)[0] || '').toUpperCase());
    tile.style.setProperty('--hue', hue(name));
    return tile;
  }

  // The site's icon, when Firefox had one to give (src/sources.js); a page
  // whose rules don't allow the image gets the letter tile instead.
  function icon(result) {
    if (GLYPHS[result.type]) return glyph(GLYPHS[result.type]);
    if (!result.icon) return letter(result);
    const img = el('img', 'icon');
    img.alt = '';
    img.addEventListener('error', () => img.replaceWith(letter(result)), { once: true });
    img.src = result.icon;
    return img;
  }

  function row(result, words) {
    const item = el('li', 'result');
    item.setAttribute('role', 'option');
    const title = result.title || result.url || 'Untitled';
    let detail = [result.folder, result.url && shortUrl(result.url)].filter(Boolean).join(' · ');
    if (result.type === 'web') detail = `Search with ${result.engine}`;
    else if (result.type === 'url') detail = 'Go to this address';
    else if (result.type === 'folder') {
      detail = [result.folder, `${result.count} bookmark${result.count === 1 ? '' : 's'}`].filter(Boolean).join(' · ');
    }
    const text = el('span', 'text');
    const titleLine = marked(title, words);
    titleLine.className = 'title';
    const detailLine = result.type === 'web' ? el('span', '', detail) : marked(detail, words);
    detailLine.className = 'detail';
    // The time isn't searched, so it isn't marked.
    if (result.type === 'closed' && result.closedAt) detailLine.prepend(`${closedWhen(result.closedAt)} · `);
    text.append(titleLine, detailLine);
    item.append(icon(result), text, el('span', `tag ${result.type}`, TAGS[result.type]));
    return item;
  }

  function hint(keys, label) {
    const span = el('span');
    span.append(el('kbd', '', keys), ` ${label}`);
    return span;
  }

  // Opens the bar. `in` limits it to one source; `newTab` makes Enter open
  // results in a new tab (Shift+Enter does the other).
  function open({ in: source = 'all', newTab = false } = {}) {
    const focused = document.activeElement;
    const backdrop = el('div', 'backdrop top');
    const panel = el('div', 'search');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Vimov search');
    const input = el('input');
    input.spellcheck = false;
    input.autocomplete = 'off';
    input.placeholder = Vimov.SEARCH_SOURCES[source] || Vimov.SEARCH_SOURCES.all;
    input.setAttribute('aria-label', input.placeholder);
    const list = el('ol', 'results');
    list.setAttribute('role', 'listbox');
    // One highlight for the selected row, which glides from row to row.
    const marker = el('li', 'marker');
    marker.setAttribute('aria-hidden', 'true');
    const empty = el('div', 'empty');
    empty.setAttribute('role', 'status');
    empty.hidden = true;
    const footer = el('div', 'footer');
    const keys = [
      hint('Ctrl+J/K', 'move'),
      hint('*', 'bookmarks'),
      hint('%', 'tabs'),
      hint('^', 'history'),
      hint('-', 'closed'),
      hint('?', 'web'),
      hint('Shift+Enter', newTab ? 'this tab' : 'new tab'),
    ];
    panel.append(input, list, empty, footer);
    backdrop.append(panel);
    ui.root().append(backdrop);

    let results = [];
    let items = []; // the rows, one for each result
    let selected = 0;
    let confirming = null; // a big folder waiting for a second Enter
    let request = 0;
    let pending = null; // the request for what's in the box now, until it's answered
    let chosen = false;

    const typedWords = () => input.value.trim().split(/\s+/).filter((w) => w && !isSymbol(w));

    function showFooter() {
      if (confirming) footer.replaceChildren(hint('Enter', `again to open ${confirming.count} tabs`));
      else footer.replaceChildren(...keys);
    }

    // Moves the highlight to row i: gliding there, or at once for a new
    // list of results.
    function place(i, glide) {
      const item = items[i];
      if (!item) return;
      if (!glide) marker.style.transition = 'none';
      marker.style.translate = `0 ${item.offsetTop}px`;
      marker.style.height = `${item.offsetHeight}px`;
      if (!glide) {
        marker.getBoundingClientRect(); // the jump is drawn before gliding comes back
        marker.style.transition = '';
      }
    }

    function select(i, glide = true) {
      selected = i;
      confirming = null;
      items.forEach((item, j) => {
        item.classList.toggle('selected', j === i);
        item.setAttribute('aria-selected', String(j === i));
      });
      place(i, glide);
      items[i]?.scrollIntoView({ block: 'nearest' });
      showFooter();
    }

    function render() {
      const words = typedWords();
      items = results.map((result, i) => {
        const item = row(result, words);
        item.addEventListener('mousemove', () => selected !== i && select(i));
        item.addEventListener('click', (e) => choose(i, e.shiftKey));
        return item;
      });
      list.replaceChildren(marker, ...items);
      list.hidden = !results.length;
      empty.hidden = !!results.length;
      empty.textContent = results.length ? '' : emptyText(input.value, source);
      select(Math.min(selected, Math.max(results.length - 1, 0)), false);
    }

    // Asks the background page for results. Answers to older queries that
    // arrive late are dropped.
    function update({ keepSelection = false } = {}) {
      const id = ++request;
      pending = Vimov.bg('search', { query: input.value, in: source }).then((response) => {
        if (id !== request || !backdrop.isConnected) return;
        pending = null;
        results = response?.result || [];
        if (!keepSelection) selected = 0;
        render();
      });
    }

    function choose(i, flip) {
      const result = results[i];
      if (!result || !backdrop.isConnected) return;
      if (result.type === 'folder') {
        if (!result.count) return ui.message('No bookmarks in this folder');
        if (result.count > CONFIRM_TABS && confirming !== result) {
          confirming = result;
          return showFooter();
        }
      }
      chosen = true;
      Vimov.mode.exit(mode);
      Vimov.bg('openResult', { result, newTab: newTab !== flip });
    }

    async function removeSelected() {
      const result = results[selected];
      if (!['tab', 'closed', 'history'].includes(result?.type)) {
        ui.message('Only tabs, closed tabs and history entries can be removed');
        return;
      }
      if ((await Vimov.bg('removeResult', { result }))?.ok) update({ keepSelection: true });
    }

    const move = (by) => results.length && select((selected + by + results.length) % results.length);

    const mode = {
      name: 'search',
      onKey(key) {
        switch (key) {
          case '<esc>':
            Vimov.mode.exit(mode);
            return true;
          case '<down>':
          case '<tab>':
          case '<c-j>':
            move(1);
            return true;
          case '<up>':
          case '<s-tab>':
          case '<c-k>':
            move(-1);
            return true;
          case '<enter>':
          case '<s-enter>':
            // Typed fast, Enter can come before the results for the last
            // letters; wait for them so it opens the right thing.
            Promise.resolve(pending).then(() => choose(selected, key === '<s-enter>'));
            return true;
          case '<s-delete>':
            removeSelected();
            return true;
          default:
            return false; // typed into the box
        }
      },
      onExit() {
        backdrop.remove();
        if (!chosen) focused?.focus?.({ preventScroll: true });
      },
    };

    // Keep typing in the box from reaching the page's own listeners.
    input.addEventListener('input', (e) => {
      e.stopPropagation();
      update();
    });
    input.addEventListener('blur', () => Vimov.mode.exit(mode));
    // Clicks inside the panel keep focus in the box; clicks outside close it.
    panel.addEventListener('mousedown', (e) => {
      if (e.target !== input) e.preventDefault();
    });
    backdrop.addEventListener('mousedown', (e) => {
      if (e.target === backdrop) Vimov.mode.exit(mode);
    });

    showFooter();
    Vimov.mode.enter(mode);
    input.focus();
    update();
  }

  return { open, emptyText, closedWhen };
})();
