'use strict';

// The command line: ":" then a word, for what has no key: :off, :pass and
// :on for the site you're on, and :settings for the options page. A list
// above the line shows the words it takes; Tab fills one in, and Enter or a
// click runs it.

Vimov.commandLine = (() => {
  // :off, :pass and :on, which the background page does (src/background.js),
  // saying what it did. `keys` is as for Vimov.keys.setSite().
  const site = (keys) => async () => {
    const response = await Vimov.bg('site', { keys });
    if (response?.ok) Vimov.ui.message(response.result);
  };

  // The words the line takes. Each is a command with a key of its own
  // (`command`), or says what it does and runs itself. `args` says what's
  // typed after it, when it has to be.
  const WORDS = {
    off: {
      description: 'Turn Vimov off on this site',
      run: site(null),
    },
    pass: {
      description: 'Leave some keys to this site, such as :pass f j k',
      args: 'Type the keys after it, such as :pass f j k',
      keys: true, // what's typed after it is keys, checked as you type
      what: (keys) => `Leave ${keys.join(' ')} to this site`,
      run: (keys) => site(keys)(),
    },
    on: {
      description: 'Take back every key on this site, after :pass',
      run: site(false),
    },
    settings: { command: 'openOptions' },
  };

  // What a line does: { word, args }, null for an empty line, or { error }
  // for one that can't run (`unknown` when the word isn't one).
  function resolve(text) {
    const line = text.trim().replace(/^:+\s*/, '');
    if (!line) return null;
    const [word, ...args] = line.split(/\s+/);
    const name = word.toLowerCase();
    if (!Object.hasOwn(WORDS, name)) return { error: `Not a command: ${word}`, unknown: true };
    const spec = WORDS[name];
    if (spec.args && !args.length) return { error: spec.args };
    if (!spec.args && args.length) return { error: `:${name} takes nothing after it` };
    if (spec.keys) {
      try {
        return { word: name, args: Vimov.keys.passKeys(args) };
      } catch (err) {
        return { error: err.message }; // "Unknown key <foo>"
      }
    }
    return { word: name, args };
  }

  // What Enter will do, in words.
  function describe({ word, args }) {
    const spec = WORDS[word];
    if (spec.command) return Vimov.describeCommand(spec.command, {}, Vimov.state?.layout);
    return spec.what ? spec.what(args) : spec.description;
  }

  // Does what the line says, from resolve().
  const perform = ({ word, args }) => {
    const spec = WORDS[word];
    return spec.command ? Vimov.actions[spec.command](1, {}) : spec.run(args);
  };

  // What the list offers: each word, what it does, whether more is typed
  // after it, and any keys mapped to the same. [{ line, description, args, keys }]
  function entries(bindings) {
    return Object.entries(WORDS).map(([line, spec]) => ({
      line,
      description: spec.command ? Vimov.describeCommand(spec.command) : spec.description,
      args: !!spec.args,
      keys: [...bindings.values()].filter((binding) => binding.command === spec.command).map((binding) => binding.keys.join('')),
    }));
  }

  // The entries for what's typed: the word's own while typing after it
  // (":pass f j"), else those whose word starts with it, then those with
  // every typed word at the start of one in what they do ("options").
  function filter(list, text) {
    const typed = text.trim().replace(/^:+\s*/, '').toLowerCase();
    if (!typed) return list;
    const [first, ...after] = typed.split(/\s+/);
    const own = list.filter((entry) => entry.line === first);
    if (after.length && own.length) return own;
    const words = typed.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const partsOf = (entry) => `${entry.line} ${entry.description}`.toLowerCase().split(/[^\p{L}\p{N}]+/u);
    const starting = list.filter((entry) => entry.line.startsWith(typed));
    const matching = list.filter(
      (entry) => !starting.includes(entry) && words.length && words.every((word) => partsOf(entry).some((part) => part.startsWith(word))),
    );
    return [...starting, ...matching];
  }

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
    const takeOut = ui.box(list, bar);

    const all = entries(Vimov.state.keymap.bindings);
    let shown = all; // the entries in the list, for what's typed
    let picked = -1; // the entry Tab last filled in, while it's still there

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
            if (!entry.args) {
              input.value = entry.line;
              run();
              return;
            }
            // There's more to type after it.
            input.value = `${entry.line} `;
            narrow();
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
        text = result.unknown && shown.length ? 'Tab fills one in' : result.error;
      } else if (result) {
        text = describe(result);
      }
      preview.dataset.text = text;
      preview.classList.toggle('error', !!result?.error);
      const word = input.value.trim().replace(/^:+\s*/, '').split(/\s+/)[0].toLowerCase();
      mark(picked >= 0 ? picked : shown.findIndex((entry) => entry.line === word));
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
      const entry = shown[picked];
      input.value = entry.args ? `${entry.line} ` : entry.line;
      show();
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
      try {
        const done = perform(result);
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
      status: 'Enter run · Tab fill in · Esc cancel',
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
        takeOut();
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
