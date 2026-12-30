# Vimov

Vim-style keyboard browsing for Firefox: scrolling, link hints, find, one
search box for tabs, bookmarks, history and the web, tab commands, full-page
screenshots, and a command line, with a small config language that's easy to
read.

## Features

- **Scrolling** with `j` `k` `h` `l`, by half pages and to either end, gliding
  smoothly while a key is held, in the page or the panel you last clicked in.
- **Link hints**: press `f` and type the label beside a link, button or field to
  click it, or open it in a new tab or copy its URL.
- **Find** in the page, starting from where you're reading, with every match
  highlighted.
- **The vbar**: one box for open tabs, bookmarks, tabs closed lately, history and
  a web search, with pages you visit often and lately ranked higher.
- **Tabs**: next and previous (following Firefox's vertical tabs), first and
  last, new, close, reopen, duplicate, move and pin, each showing for a moment
  where you landed.
- **Pages**: back and forward, the page's own "next" and "previous" links, up
  the URL, reload, copy the URL or a Markdown link, open the URL on the
  clipboard, Reader View.
- **Screenshots** from the top of the page down to as far as you've scrolled,
  feeds included.
- **Forms**: `gi` goes to a text field, then Tab goes from field to field.
- **Repeat** the last command with `.`, in whichever tab you're on.
- **Per site**: turn Vimov off, or leave some keys to the site, with the
  toolbar button, `:off`, `:pass` and `:on`, or a list of excluded sites.
- **Your own keys**: map, unmap and set options for any command; `?` lists them
  all, and a pause in a sequence shows the keys that can follow.
- **Your week with Vimov**: links followed, distance scrolled and tabs switched,
  counted on this computer only.

## Try it

1. Open `about:debugging#/runtime/this-firefox` in Firefox 140 or later.
2. Click **Load Temporary Add-on…** and pick `manifest.json` in this folder.
3. Press `?` on any page for the list of keys.

Temporary add-ons last until Firefox restarts. To keep it running while you
edit, use [web-ext](https://github.com/mozilla/web-ext), which reloads on save:

```bash
npx web-ext run
```

`npx web-ext build` makes the zip for addons.mozilla.org; `web-ext-config.mjs`
keeps development files out of it. The listing text lives in
`store/amo-listing.md`, and `sh dev/screenshots.sh` retakes its screenshots
(with `node dev/serve.mjs` running).

## Keys

Every key can be changed on the options page (see [Configure](#configure)), and
`?` on any page lists them with your own mappings.

### Scrolling

| Keys | Does |
| --- | --- |
| `j` `k` | Scroll down and up |
| `h` `l` | Scroll left and right |
| `d` `u` | Scroll down and up half a page |
| `gg` `G` | Go to the top and the bottom |
| `zH` `zL` | Scroll all the way left and right |

### Pages

| Keys | Does |
| --- | --- |
| `H` `L` | Go back and forward in history |
| `r`, `R` | Reload; reload without the cache |
| `gu`, `gU` | Go up one level in the URL; go to the site's root |
| `'` `;` | Follow the page's "next" and "previous" links |
| `yy`, `ym` | Copy the URL; copy the page as a Markdown link, `[Title](url)` |
| `p` `P` | Open the URL on the clipboard (or search for its text), here or in a new tab |
| `gr` | Open the page in Reader View |
| `gs` | Take a screenshot (see [Screenshots](#screenshots)) |
| `gi` | Focus the first text field in view (`2gi` the second); Tab then goes from field to field |
| `i` | Pass every key to the page until Esc |

### Links and find

| Keys | Does |
| --- | --- |
| `f` | Link hints: click a link, button or field |
| `F` | Link hints: open a link in a new background tab |
| `yf` | Link hints: copy a link's URL |
| `/` | Find in the page |
| `n` `N` | Go to the next and previous match |

### Search

| Keys | Does |
| --- | --- |
| `o` `O` | Search tabs, bookmarks, closed tabs, history and the web in the vbar, opening the result here or in a new tab |
| `b` `B` | Search bookmarks only, here or in a new tab |
| `T` | Search open tabs only |

### Tabs

| Keys | Does |
| --- | --- |
| `K` `J` (or `gt` `gT`) | Go to the next and previous tab (with tabs down the side, `J` is next and `K` previous) |
| `g0` `g$` | Go to the first and last tab |
| `t` | Open a new tab |
| `x` (or `ZZ`) | Close the tab |
| `X` | Reopen the last closed tab |
| `yt` | Duplicate the tab |
| `<<` `>>` | Move the tab left and right (up and down with tabs down the side) |
| Alt+P | Pin or unpin the tab |

### Other

| Keys | Does |
| --- | --- |
| `.` | Repeat the last command, other than scrolling |
| `?` | List every key, with your own mappings |
| `:` | The command line: `:off`, `:pass f j k` and `:on` for the site you're on; `:settings` (see [The command line](#the-command-line)) |
| Esc | Leave a text field, close hints or find, and clear find's highlights |

### Commands without a key

These are on the options page for you to map, as in `map gm openUrl url=https://mail.google.com`:

| Command | Does |
| --- | --- |
| `scrollPageDown`, `scrollPageUp` | Scroll down and up a whole page |
| `openUrl url=…` | Open that address (`newTab=true` for a new tab) |
| `openOptions` | Open the options page, as `:settings` does |
| `linkHints action=newTabFg` | Open a link in a new tab and switch to it |
| `linkHints action=hover`, `action=focus` | Hover over or focus an element |
| `search in=history`, `in=closed` | Search only history, or only the tabs closed lately |

### Inside Vimov's boxes

These keys can't be changed.

| Where | Keys |
| --- | --- |
| The vbar | Ctrl+J and Ctrl+K (or Tab and Shift+Tab, or the arrow keys) move down and up the results; Enter opens one, Shift+Enter in a new tab (or here, from `O` and `B`); Shift+Delete closes a tab or removes a history entry or closed tab; `*` `%` `^` `-` `?` limit the search; Esc closes it |
| Find | Type to search; Enter goes to the match, and Enter again follows a link there; Ctrl+J and Ctrl+K go to the next and previous match while typing; Esc goes back to where you were |
| Link hints | Type a label; Backspace takes back the last letter; Esc or a click cancels |
| After `gi` | Tab and Shift+Tab go to the next and previous text field; Esc leaves the field |
| The command line | Enter runs it; Tab and Shift+Tab fill in a command from the list, and a click runs one (or fills in `pass`); Esc, or Backspace on an empty line, closes it |
| The help (`?`) | `/` filters it (Enter keeps the filter, Esc drops it); `j` `k` `d` `u` scroll it; Esc or `?` closes it |
| After `i` | Esc gives the keys back to Vimov |
| A screenshot | Esc, scrolling or a click stops it |

A count repeats or scales a command: `5j` scrolls five steps, `3K` goes three
tabs on. Holding `j`, `k`, `h` or `l` glides smoothly rather than jumping
(unless smooth scrolling is off). After `J`, `K`, `g0`, `g$`, `<<` or `>>`, the
tab you land on says where it is for a moment ("Tab 4 of 9"), with a dot
sliding over from the tab you left.

`.` repeats the last command in whichever tab you're on, so `x` then `.`
closes the next tab too, and `>>` then `.` moves a tab one further. It keeps
the command's count, and a count before it (`3.`) replaces that from then on.
Scrolling, `?` and `:` aren't repeated: `.` after `j` still repeats the `x`
before it. Holding `.` down does it once, so a held key can't close a row of
tabs. It's forgotten when Firefox quits.

To fill in a form, `gi` puts you in the first text field on screen (`2gi` the
second), and Tab and Shift+Tab then go from text field to text field, skipping
the buttons, links, checkboxes and dropdowns between, and going round at the end. Fields
further down the page count too; disabled ones, and those behind an open
dialog, don't. A field that has a use for Tab keeps it: a code editor
indenting, or a list of suggestions taking the one picked. Esc leaves the
field; clicking something that isn't a text field gives Tab back to the page.

`?` lists every key with your own mappings, opposite commands on one row
(`j / k  Scroll down / up`), then the keys inside the vbar, find, the command
line and hints.
Type `/` there to filter it (`/tab`, `/ctrl`); Enter keeps the filter, Esc
drops it. Link hints and find show their own keys in the corner while open.
Pause half a second after the first key of a sequence, such as `g`, and the
keys that can follow it show above the corner of the page. A first install
opens a welcome page with the same list.

While a [Largitude](https://github.com/codexjdub/Largitude) popup is open,
Vimov leaves every key to it, so Largitude's own keys (`?`, `o`, `r`, `f` and
the rest) work.

`'` looks for a link marked `rel="next"`, then one whose text starts with
"Next" or "Newer" (or 下一页 and 下一章 in Chinese), or ends in an arrow such
as `›` or `»`; `;` does the same for "Prev", "Previous" and "Older" (上一页,
上一章). On a US keyboard neither needs Shift, and `;` sits left of `'`, as
back sits before forward. Vimium and Tridactyl use `]]` and `[[`;
Vimov leaves `[` and `]` alone because video speed extensions use them. To
have them anyway, add `map ]] nextPage` and `map [[ previousPage`.

Firefox doesn't let extensions into Reader View, so Vimov's keys don't work
there. Leave it with Firefox's own shortcut (Ctrl+Alt+R, or ⌘⌥R on a Mac),
the Reader View button in the address bar, or the back button.

## The command line

`:` opens a line at the bottom of the page, with every command it takes listed
above it:

| Command | Does |
| --- | --- |
| `:off` | Turn Vimov off on the site you're on |
| `:pass f j k` | Leave just those keys to the site |
| `:on` | Take every key back, after `:pass` |
| `:settings` | Open the options page |

Typing narrows the list, by a command's name or by words in what it does
(`:options`); the line says what Enter will do, or what's wrong. Typed in an
iframe, `:` opens the line in the page around it, since that's the site these
change. More on [turning Vimov off on a site](#turning-vimov-off-on-a-site)
below.

## The vbar

`o` opens the vbar, one box for everything: open tabs in every window,
bookmarks and their folders, tabs you closed lately, history, and a web search
with your default engine. Every word you type has to appear in a result's title, URL or
folder, in any order. Among results that match about as well, open tabs
come first, then bookmarks, and pages you've visited often and lately move
up.

With nothing typed, `o` lists your five most recently used tabs, then your
most visited sites (the ones on Firefox's new-tab page), then your other tabs
if there's room: 10 results in all. In a private window it lists only your
private tabs.

Results show the site's icon when Firefox already has it from an open tab or
your top sites, and a letter otherwise. Vimov never fetches icons, which would
tell sites what you have open.

- Ctrl+J and Ctrl+K (or Tab and Shift+Tab, or the arrow keys) move down and
  up the results.
- `O` and `B` open results in a new tab; Shift+Enter does the opposite of the
  key you pressed.
- A word on its own limits the search, as in Firefox's address bar:
  `*` bookmarks, `%` tabs, `^` history, `?` the web; and `-` the tabs you
  closed lately, latest first, saying how long ago.
  A closed tab also turns up in a plain search, in place of its history entry.
- Start with a search engine's keyword (set in Firefox's search settings) or
  `@` and its name to search with it: `@wikipedia vim`.
- Enter switches to a tab, reopens a closed tab with its back and forward
  history (as `X` does), opens a page, or opens every bookmark in a folder
  (asking first for more than 10). Shift+Delete closes a tab, removes a
  history entry or forgets a closed tab; bookmarks are never removed.
- Type `v` and a space in Firefox's address bar for the same search on pages
  Vimov can't run on, such as the new-tab page.

## Screenshots

`gs` takes a screenshot from the top of the page down to as far as you've
scrolled, and opens it in a new tab, where you can copy it or save it as a PNG.
So scroll as far as you want it to go first: on a feed that keeps loading more,
that's where it stops.

Vimov scrolls back to the top and down again a screen at a time, and takes a
picture of each screen as it shows. Feeds that keep only the posts near the
screen, such as X, come out whole this way, where Firefox's own "Save full
page" leaves them blank. Parts of the page that stay put while it scrolls, such
as a top bar or a side menu, show only at the top; a header that sticks while
its table scrolls past shows where the table starts. A scrollbar drawn over the
page, as on a Mac, is left out. Esc stops it, and so does scrolling or
clicking. A page too long for one image comes as a few, since Firefox keeps an
image under 32,767 pixels tall.

In a web app that scrolls a panel rather than the page, such as Gmail, it takes
the largest one you've scrolled. Frames in the page come out as they show on
screen; one with a scrollbar of its own shows only the part in view.

## Configure

The options page (`about:addons` → Vimov → Preferences) takes mappings on top
of the defaults:

```
map <c-d> scrollHalfDown
map F linkHints action=newTabFg
map gm openUrl url=https://mail.google.com
unmap x
```

Each line is `map <keys> <command> [option=value …]`, `unmap <keys>`, or
`unmapAll` to start from nothing; `#` starts a comment. Keys are the
characters they type (`j`, `G`, `$`) or names in angle brackets (`<esc>`,
`<enter>`, `<tab>`, `<space>`, `<up>`, `<f1>`), with modifiers before the key:
`<c-d>` Ctrl, `<a-p>` Alt or Option, `<m-k>` Cmd, `<s-tab>` Shift with a named
key. Sequences are written together: `gg`, `g<c-d>`. Every command, with its
options and default keys, is listed on the options page.

The options page also sets the hint characters (`sadfjklewcmpgh` by default;
labels are built from them in order), the step for `j` and `k` (60 pixels),
smooth scrolling, and which way `J` and `K` go through your tabs.

The options page also shows your week with Vimov: links followed with hints,
the distance scrolled with Vimov's keys and tabs switched with them, since
Monday, with last week's beside them. They're counted on this computer only
(in `storage.local`) and never sent anywhere.

### Turning Vimov off on a site

Excluded sites are a URL pattern per line, optionally followed by keys to
pass through to the page. `*` matches anything within the site name or the
path, and a pattern without a path covers the whole site:

```
mail.google.com
*.youtube.com f j k l
https://docs.google.com/*
```

An iframe follows the line for the page it's in, unless a line is for the
iframe's own address: turning Vimov off on a site turns it off in the videos
and editors embedded there too.

The toolbar button does this for the site you're on: click it to turn Vimov
off there (it adds the site to excluded sites, and the button shows "off"),
click again to turn it back on. If a pattern of your own covers the site, the
button opens the options page instead of changing it.

The command line does it from the keyboard: `:off` turns Vimov off on the
site, and `:pass f j k` leaves just those keys to it (`github.com f j k` in
excluded sites), which `:on` takes back. Once Vimov is off, it ignores every
key there, `:` too, so the toolbar button turns it back on, as it does after
`:pass` with `:` among the keys. A key Vimov doesn't know, such as `<foo>`,
isn't saved. Like the button, they never change a pattern of your own.

### Vertical tabs

`J` and `K` follow Firefox's tab layout: with vertical tabs, `J` goes down to
the next tab and `K` up to the previous one (the help then says "down / up"),
and they switch back when Firefox does. Firefox 142 and later tell extensions
the layout; on 140 and 141 Vimov treats tabs as across the top. Zen Browser
keeps its tabs down the side whatever Firefox's setting says, so Vimov goes by
Zen's own mark in `runtime.getBrowserInfo()` there (Zen from February 2026 on).
A sidebar extension for tabs, such as Sidebery or Tree Style Tab, can't be
seen; choose "Down the side" for it. Reading it
takes the `browserSettings` permission, which Firefox words as "Read and modify
browser settings"; Vimov only reads `browserSettings.verticalTabs`. Under Tabs
in the options you can set "Across the top" or "Down the side" yourself, and
your own `map` lines for `J` and `K` win either way.

## Development

- `src/content/` runs in every page; `main.js` routes keys to the active mode
  or the keymap, and `actions.js` holds the command implementations.
- `src/shared/` is used by both the content script and the options page: the
  command registry, default keymap and key-notation parser.
- `src/background.js` does the tab work a content script can't, the
  address-bar keyword and the toolbar button; `src/sources.js` finds and ranks
  results for the vbar and the keyword.
- `test/` has Node tests that load the scripts with stand-in browser APIs:
  `npm install` once, then `npm test`. `npm run lint`, `npm run build` and
  `npm start` (Firefox with Vimov loaded) run the pinned web-ext.
- `dev/playground.html` is a page of tricky cases (hidden and covered links,
  shadow DOM, inner scrollers, text split across elements). Open it in Firefox
  with Vimov loaded, or run the content scripts in any browser through the
  harness: `node dev/serve.mjs`, then open
  `http://127.0.0.1:8765/dev/playground.html?harness`.
- `dev/feed.html` is a feed that keeps only the posts near the screen, as X
  does, with a side menu that stays put and a header that sticks: a page to
  try `gs` on. `dev/demo.html` is the made-up article in the store
  screenshots.

## Releasing

Publishing a GitHub release submits that version to addons.mozilla.org
(`.github/workflows/release.yml`):

1. Bump `version` in `manifest.json`, commit and push.
2. `gh release create v<version> --title "Vimov <version>" --notes "…"`. The
   notes become AMO's release notes, so write them as plain text.

The workflow checks the tag matches the manifest, runs the tests and lint,
submits with `web-ext sign` (reviewer notes come from `store/reviewer-notes.txt`) and
attaches the zip to the release. Mozilla reviews each version before it
reaches users. It needs the `AMO_JWT_ISSUER` and `AMO_JWT_SECRET` repository
secrets, from AMO's API key page. Pre-releases are skipped, so nothing
reaches AMO until the release is marked as a full release. Everything the
workflow runs is pinned (actions by commit, web-ext by `package-lock.json`),
since those steps hold the AMO keys.

## Limits

Firefox doesn't run extensions on `about:` pages, `addons.mozilla.org`, the
PDF viewer or Reader View, so Vimov can't work there; the `v` address-bar
keyword still searches from them. Link hints and find cover the frame that has
focus; hints across iframes are planned.

## License

[MIT](LICENSE)
