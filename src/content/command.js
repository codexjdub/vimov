'use strict';

// The command line: ":" then a command by name, as in a keymap line
// (screenshot, reload hard=true), or :settings for the options page. A list
// above it shows every command with its keys, narrowing as you type; Tab
// fills one in and a click runs it. Enter runs the line, and Up and Down
// bring back earlier ones.

Vimov.commandLine = (() => {
  const NAMES = Object.keys(Vimov.COMMANDS);

  // What a command line does: { command, options, count }, null for an
  // empty line, or { error } for one that can't run.
  function resolve(text) {
    const line = text.trim().replace(/^:+\s*/, '');
    if (!line) return null;
    const [, word, rest] = /^(\S+)\s*(.*)$/su.exec(line);
    try {
      if (word.toLowerCase() === 'settings') {
        if (rest) throw new Error(':settings takes nothing after it');
        return { command: 'openOptions', options: {}, count: 1 };
      }
      const name = NAMES.find((n) => n === word) || NAMES.find((n) => n.toLowerCase() === word.toLowerCase());
      if (!name) return { error: `Not a command: ${word}` };
      const options = Vimov.keys.parseOptions(name, rest ? rest.split(/\s+/) : []);
      return { command: name, options, count: 1 };
    } catch (err) {
      return { error: err.message };
    }
  }

  // What Enter will do, in the help's words.
  function describe({ command, options }) {
    return Vimov.describeCommand(command, options, Vimov.state?.layout);
  }

  // What the list offers, in the registry's order: every command as the
  // keymap runs it, with its keys ("copyUrl format=markdown", ym), and each
  // command no plain mapping runs, without keys. openOptions is offered as
  // settings; the command line itself, and commands that need an option
  // (openUrl), only as mapped. [{ line, description, keys }]
  function entries(bindings, layout) {
    const mapped = new Map(); // line → entry
    for (const { keys, command, options } of bindings.values()) {
      const line = [command, ...Object.entries(options).map(([name, value]) => `${name}=${value}`)].join(' ');
      if (!mapped.has(line)) mapped.set(line, { line, command, description: Vimov.describeCommand(command, options, layout), keys: [] });
      mapped.get(line).keys.push(keys.join(''));
    }
    const list = [];
    for (const name of NAMES) {
      if (name === 'commandLine') continue;
      const own = [...mapped.values()].filter((entry) => entry.command === name);
      if (name === 'openOptions') {
        list.push({ line: 'settings', description: Vimov.describeCommand(name), keys: own[0]?.keys || [] });
        continue;
      }
      if (!own.some((entry) => entry.line === name) && !Vimov.COMMANDS[name].required) {
        list.push({ line: name, description: Vimov.describeCommand(name, {}, layout), keys: [] });
      }
      list.push(...own);
    }
    return list.map(({ line, description, keys }) => ({ line, description, keys }));
  }

  // The entries for what's typed: those whose line starts with it, then
  // those with every typed word at the start of a word in their line or
  // what they do ("markdown", "page down", "qr").
  function filter(list, text) {
    const typed = text.trim().replace(/^:+\s*/, '').toLowerCase();
    if (!typed) return list;
    const words = typed.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const partsOf = (entry) =>
      `${entry.line.replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2')} ${entry.description}`.toLowerCase().split(/[^\p{L}\p{N}]+/u);
    const starting = list.filter((entry) => entry.line.toLowerCase().startsWith(typed));
    const matching = list.filter(
      (entry) => !starting.includes(entry) && words.length && words.every((word) => partsOf(entry).some((part) => part.startsWith(word))),
    );
    return [...starting, ...matching];
  }

  const history = []; // lines run, newest last, for as long as the page is open

  function open() {
    const { ui } = Vimov;
    const focused = document.activeElement;
    const bar = ui.el('div', 'find command');
    const input = ui.el('input');
    input.spellcheck = false;
    input.autocomplete = 'off';
    input.setAttribute('aria-label', 'Vimov command');
    const preview = ui.el('span', 'count');
    bar.append(input, preview);
    const list = ui.el('ol', 'commands');
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', 'Commands');
    ui.root().append(list, bar);

    const all = entries(Vimov.state.keymap.bindings, Vimov.state.layout);
    let shown = all; // the entries in the list, for what's typed
    let picked = -1; // the entry Tab last filled in, while it's still there
    let recalled = history.length; // which earlier line Up and Down are on

    function renderList() {
      list.replaceChildren(
        ...shown.map((entry) => {
          const item = ui.el('li');
          item.setAttribute('role', 'option');
          item.append(
            ui.el('span', 'line', entry.line),
            ui.el('span', 'what', entry.description),
            ui.el('span', 'keys', entry.keys.map(Vimov.keyReference.text).join(' ')),
          );
          item.addEventListener('click', () => {
            input.value = entry.line;
            run();
          });
          return item;
        }),
      );
      list.hidden = !shown.length;
      list.scrollTop = 0;
    }

    // The list's row for the line as it is, marked.
    function mark(i) {
      [...list.children].forEach((item, j) => {
        item.classList.toggle('on', j === i);
        item.setAttribute('aria-selected', String(j === i));
      });
      list.children[i]?.scrollIntoView({ block: 'nearest' });
    }

    function show() {
      const result = resolve(input.value);
      let text = '';
      if (result?.error) {
        text = shown.length && !/\s/.test(input.value.trim()) ? 'Tab fills one in' : result.error;
      } else if (result) {
        text = describe(result);
      }
      preview.dataset.text = text;
      preview.classList.toggle('error', !!result?.error);
      mark(picked >= 0 ? picked : shown.findIndex((entry) => entry.line === input.value.trim()));
    }

    // The list narrowed to the line as typed.
    function narrow() {
      shown = filter(all, input.value);
      picked = -1;
      renderList();
      show();
    }

    // Fills in the next entry in the list (the one before with Shift).
    function pick(dir) {
      if (!shown.length) return;
      picked = (picked + dir + shown.length + (picked < 0 && dir < 0 ? 1 : 0)) % shown.length;
      input.value = shown[picked].line;
      show();
    }

    function recall(dir) {
      const i = recalled + dir;
      if (i < 0 || i > history.length) return;
      recalled = i;
      input.value = history[i] ?? '';
      narrow();
    }

    function run() {
      const text = input.value.trim();
      const result = resolve(text);
      if (result?.error) {
        // Stays open to be fixed; the words say what's wrong.
        bar.classList.remove('shake');
        bar.getBoundingClientRect();
        bar.classList.add('shake');
        return;
      }
      Vimov.mode.exit(mode);
      if (!result) return;
      if (history.at(-1) !== text) history.push(text);
      const { command, options, count } = result;
      try {
        const done = Vimov.actions[command](count, options);
        done?.catch?.((err) => console.error('Vimov:', err));
      } catch (err) {
        console.error('Vimov:', err);
        ui.message(`Couldn’t ${describe(result).replace(/^./, (c) => c.toLowerCase())}`);
      }
    }

    input.addEventListener('input', (e) => {
      e.stopPropagation(); // typing here isn't for the page's own listeners
      narrow();
    });
    // Clicking a row mustn't take the focus from the line, which would close it.
    list.addEventListener('mousedown', (e) => e.preventDefault());

    const mode = {
      name: 'command',
      status: 'Enter run · Tab pick · ↑↓ earlier lines · Esc cancel',
      onKey(key) {
        switch (key) {
          case '<esc>':
            Vimov.mode.exit(mode);
            return true;
          case '<enter>':
            run();
            return true;
          case '<tab>':
          case '<s-tab>':
            pick(key === '<tab>' ? 1 : -1);
            return true;
          case '<up>':
          case '<down>':
            recall(key === '<up>' ? -1 : 1);
            return true;
          case '<backspace>':
            // Backspace on an empty line closes it, as in Vim.
            if (input.value) return false;
            Vimov.mode.exit(mode);
            return true;
          default:
            return false; // typed into the line
        }
      },
      onExit() {
        bar.remove();
        list.remove();
        focused?.focus?.({ preventScroll: true });
      },
    };
    input.addEventListener('blur', () => Vimov.mode.exit(mode));
    Vimov.mode.enter(mode);
    input.focus();
    renderList();
    show();
  }

  return { open, resolve, entries, filter };
})();
