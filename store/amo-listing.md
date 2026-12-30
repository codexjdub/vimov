# AMO listing

Text for the addons.mozilla.org Developer Hub, kept here so later versions can
reuse it. AMO descriptions accept plain text with line breaks and a few HTML
tags (`<b>`, `<i>`, `<code>`, `<a>`, `<ul>`, `<li>`); Markdown isn't rendered.

## Upload

- Platforms: Firefox (desktop) only. Vimov is keyboard-driven, so leave Firefox
  for Android unticked.
- Source code: no. The package is the source as written, with no build,
  minification or bundling.

## Describe add-on

**Name:** Vimov

**Add-on URL:** `vimov`

**Summary** (250 characters max):

> Browse from the keyboard with Vim-style keys: scroll with j and k, follow links with hints, find on the page, search tabs, bookmarks and history from one box, and switch tabs without the mouse. Remap anything with a few readable lines.

**Description:**

```
Vimov lets you browse without reaching for the mouse, using keys borrowed from Vim. Press ? on any page to see them all.

<b>Move around</b>
<ul>
<li>j, k, h, l to scroll (hold them to glide); d and u for half a page; gg and G for the top and bottom</li>
<li>Scrolling follows whatever you're looking at, including sidebars and inner panes</li>
<li>H and L for back and forward, gu to go up a level in the URL</li>
<li>' and ; follow a page's "next" and "previous" links, through search results, forums and article series</li>
<li>p opens the URL on the clipboard (or searches for the text), P in a new tab; gr opens Reader View</li>
<li>gs takes a screenshot from the top of the page down to as far as you've scrolled, even on feeds like X, to copy or save as a PNG</li>
<li>yy copies the URL, ym copies it as a Markdown link: [Title](url)</li>
</ul>

<b>Follow links with hints</b>
<ul>
<li>f labels every link and button on screen; type a label to click it</li>
<li>F opens the link in a new tab, yf copies its URL</li>
<li>Hints find buttons that are only wired up with JavaScript, custom checkboxes and elements inside shadow DOM</li>
</ul>

<b>Find on the page</b>
<ul>
<li>/ searches as you type and highlights every match, with a running count</li>
<li>n and N jump between matches, or Ctrl+J and Ctrl+K while you type; landing on a link lets you press Enter to follow it</li>
<li>Case-insensitive unless you type a capital letter</li>
</ul>

<b>Search everything from one box</b>
<ul>
<li>o searches open tabs, bookmarks, tabs you closed lately, history and the web together; b searches bookmarks, T open tabs</li>
<li>Type * for bookmarks, % for tabs, ^ for history or ? for the web, just like Firefox's address bar, and - for tabs you closed lately</li>
<li>Ctrl+J and Ctrl+K move through the results; Enter switches to a tab, reopens a closed one with its back and forward history, opens a page or a whole bookmark folder; Shift+Enter opens it in a new tab</li>
<li>Your search engine keywords work too: @wikipedia vim</li>
<li>Type v and a space in the address bar for the same search on the new-tab page</li>
</ul>

<b>Tabs</b>
<ul>
<li>K and J (or gt and gT) for the next and previous tab, g0 and g$ for the first and last. With Firefox's vertical tabs, or in Zen, J goes down to the next tab and K up</li>
<li>The tab you land on shows where it is for a moment: Tab 4 of 9</li>
<li>t, x, X and yt to open, close, reopen and duplicate tabs</li>
<li>. repeats the last command, in whichever tab you're on: x then . closes the next tab too</li>
</ul>

<b>Make it yours</b>
Mappings are plain lines on the options page, checked as you type:
<code>map &lt;c-d&gt; scrollHalfDown</code>
<code>map F linkHints action=newTabFg</code>
<code>map gm openUrl url=https://mail.google.com</code>
<code>unmap x</code>

Turn Vimov off on sites with their own shortcuts, or let just a few keys through:
<code>mail.google.com</code>
<code>*.youtube.com f j k l</code>
Or click the toolbar button to turn Vimov off for the site you're on, and again to turn it back on. From the keyboard, type :off, or :pass f j k to leave just those keys to the site (:on takes them back).

Typing in a text field always goes to the page; Esc leaves the field. gi jumps into a text field, and Tab then goes from field to field, skipping buttons and links. Press i to send every key to the page until Esc.

Vimov collects no data and makes no network requests. Your tabs, bookmarks and history are only searched on your computer, and the weekly counts on the options page (links followed, distance scrolled, tabs switched) stay there too.

Firefox doesn't let extensions run on about: pages, addons.mozilla.org, the PDF viewer or Reader View, so Vimov can't work there.
```

**Categories:** Tabs, Other

**Tags:** keyboard, vim, navigation, productivity, accessibility

**Support email:** leave empty

**Support website:** https://github.com/codexjdub/vimov/issues

**Homepage:** https://github.com/codexjdub/vimov

**License:** MIT

**Privacy policy:** none needed; Vimov collects no data
(`data_collection_permissions` is `none` in the manifest).

## Screenshots

In [`screenshots/`](screenshots/), 1280×800, uploaded under Images in this
order with these captions. They show `dev/demo.html`, a made-up article page;
take them again with `sh dev/screenshots.sh` when the UI changes.

1. `1-hints.png`: Press f and type a label to click any link, button or field.
2. `2-vbar.png`: Press o for one box that searches open tabs, bookmarks, history and the web.
3. `3-help.png`: Press ? on any page for every key, your own mappings included.
4. `4-find.png`: Press / to find on the page; n and N step through the matches.
5. `5-next.png`: Pause after a first key to see the keys that can follow it.

## Notes to reviewer

In [`reviewer-notes.txt`](reviewer-notes.txt). The release workflow sends them
with every version; paste them by hand only when uploading through the website.

## Version notes (0.14.2)

```
- Pages can no longer see what you type in Vimov's boxes (the vbar, the command line, the find bar and the help's filter), nor what you paste or enter with an input method there. Key presses were already kept from them; the text events that come with typing weren't. In a tab that was open when Vimov updated, this starts once the page is reloaded.
- A screenshot that's gone now says it's kept until its tab closes or Firefox restarts, and that gs takes it again.
```

## Version notes (0.14.1)

```
- No change to how Vimov works. The README now lists every feature and key, including the keys inside the search box, find, hints and the command line, and the commands you can give a key yourself.
```

## Version notes (0.14.0)

```
- Turning Vimov off on a site, with the toolbar button or :off, turns it off in the videos and editors embedded there too.
- : opens the command line in the page itself, even from an embedded frame, so its list isn't cut off.
- Hints, the vbar, find and the command line work over a site's own dialogs and pop-ups.
- After gi, Tab stays among a dialog's fields, skips disabled ones, and leaves Tab to code editors and suggestion lists.
- :pass won't save a key it doesn't know, such as <foo>.
- Screenshots show a sticky header where its section starts, catch the top of a panel above the window, leave out the scrollbar, and can still be opened after a while.
```

## Version notes (0.13.0)

```
- Next and previous page move from } and { to ' and ;, which need no Shift. To keep } and {, add "map } nextPage" and "map { previousPage" on the options page.
- :off turns Vimov off on the site you're on, :pass f j k leaves it those keys, and :on takes every key back, as the toolbar button does.
- After gi, Tab and Shift+Tab go from text field to text field, skipping the buttons and links between them. Esc leaves the field.
```

## Version notes (0.12.0)

```
- The vbar finds tabs you closed lately. Type - in it to see just those, newest first with how long ago; they turn up when you search, too. Enter reopens one with its back and forward history, and Shift+Delete removes it from the list.
- . repeats the last command in whichever tab you're on, so x then . closes the next tab too. A count before it, such as 3., replaces the command's own. Scrolling isn't repeated.
- The command line takes only :settings now, since every other command has a key (? lists them all).
```

## Version notes (0.11.0)

```
- Press : and every command is listed above the line, with its keys. Type to narrow the list, by a command's name or by what it does; Tab fills one in, and a click runs it.
- gs takes a screenshot, and ym copies the page as a Markdown link: [Title](url).
- The help (?) lists the commands that have no key, to type after :.
- The command line no longer takes Vim's words such as :q, :tabnew, :e and :b. Type a command's name instead, or :settings for the options page.
```

## Version notes (0.10.0)

```
- :screenshot takes a screenshot from the top of the page down to as far as you've scrolled, and opens it in a new tab to copy or save as a PNG. Feeds that keep only the posts near the screen, such as X, come out whole, and a page too long for one image comes in a few parts.
- Parts of the page that stay put, such as a top bar, show only at the top. Esc, scrolling or clicking stops it.
- To give it a key, add a line such as map gS screenshot in the options.
```

## Version notes (0.9.1)

```
- Link hint labels pop up as they appear, the ones you rule out shrink away as you type, and the one you pick sinks in.
- The vbar's highlight glides from result to result, and find matches glow as you reach them.
- After J, K, g0 or g$, the tab you land on shows where it is ("Tab 4 of 9"), with a dot sliding over from the tab you left.
- Press : for a command line: run any command by name, or Vim's :q, :tabnew, :e and :b. Tab completes the name, and Up brings back the last line. ZZ closes the tab.
- The options page shows your week with Vimov: links followed, distance scrolled and tabs switched, counted on your computer only.
- In Zen Browser, J goes down to the next tab and K up, following Zen's sidebar.
```

## Version notes (0.8.1)

```
- Link hint labels sit just in front of their links instead of covering the first letters, so you can read what each one is for.
- If you scroll with the mouse or trackpad while labels are showing, they move with their links.
- Holding j, k, h or l flows straight from the first step into a smooth glide and eases to a stop when you let go, without the pause there used to be.
- In the help, the header stays in place while you scroll, and the bottom fades while there's more below.
- Sites without an icon in the vbar get a softly tinted letter, and messages in the corner fade out instead of vanishing.
```

## Version notes (0.8.0)

```
- J and K follow Firefox's vertical tabs from the start: with tabs down the side, J goes down to the next tab and K up to the previous one, and they switch back when Firefox does (Firefox 142 and later).
- For this, Vimov now asks to "Read and modify browser settings". It only reads whether your tabs are vertical, and never changes a setting.
- Under Tabs in the options you can still set the direction yourself. If you already chose one, it stays.
```

## Version notes (0.7.1)

```
- Vimov's original icon is back.
```

## Version notes (0.7.0)

```
- A new look: one amber color throughout, flatter link-hint labels, a calmer vbar, softer panels that follow your system's light or dark mode, and a simpler icon. Panels appear with a short animation, which stays off when your system asks for less motion.
- Using vertical tabs? Under Tabs in the options, choose tabs down the side, so J goes down to the next tab and K up to the previous one, or let Vimov follow Firefox's own setting (Firefox 142 and later).
- Press / in the help (?) to filter the keys by what they do, by the keys themselves or by section.
- Link hints and find list their keys in the corner of the page while they're open.
- An empty vbar says why: no other open tabs, no bookmarks yet, or nothing matching in what you searched.
```

## Version notes (0.6.0)

```
- Pause after the first key of a sequence, such as g, and the keys that can follow it are listed in the corner of the page.
- A shorter help (?): opposite commands share a row, as in j / k, and the keys that work inside the vbar, find and link hints are listed too.
- The vbar shows each site's icon when Firefox already has it from your open tabs or top sites, and its first letter otherwise. Vimov never downloads icons.
- A first install opens a welcome page with the keys to start with.
- After an update, anything the old version left open on a page, such as the vbar or find highlights, is cleared.
- When a command fails, Vimov says so in plain words ("Couldn’t reload the page") rather than with a technical error.
```

## Version notes (0.5.2)

```
- While a Largitude popup is open, Vimov leaves every key to it, so Largitude's own keys work: ? lists them, O opens the image, R turns it, F flips it and Z shows its actual size.
- New installs put Vimov's button on the toolbar rather than in Firefox's Extensions menu.
```

## Version notes (0.5.1)

```
Fixes:
- { goes to the previous page, not the first, on page lists such as « ‹ 1 2 3 › », and a "Next.js" link no longer counts as the next page.
- With nothing typed, o in a private window lists only your private tabs, not your most visited sites.
- The vbar, link hints and find work while a page shows a dialog, and j scrolls the dialog rather than the page behind it.
- Digits you pass through to a site, such as YouTube's seek keys, reach it.
- An excluded site's pattern matches only that site, not other pages whose address mentions it. A pattern such as https://example.com now covers the whole site.
- Ctrl and Alt keys follow your keyboard layout, so Ctrl+J and Ctrl+K in the vbar work on Dvorak and AZERTY.
- Saving the options no longer undoes a change made with the toolbar button.
- Browser shortcuts work while the help is open.
- Vimov's keys keep working on SVG images.
- n finds text in a section you opened after searching.
```

## Version notes (0.5.0)

```
The vbar (the search box on o) now ranks by use: among results that match about as well, pages you visit often and lately come first, open tabs and bookmarks included. With nothing typed, o lists your five most recently used tabs, then your most visited sites from Firefox's new-tab page, then your other tabs. For this, Vimov now asks for Firefox's top sites, which Firefox describes as access to your browsing history, as it already does for Vimov's history search.
```

## Version notes (0.4.2)

```
} and { now follow next and previous links on Chinese sites: 下一页 and 上一页, and the next or previous chapter, episode or article (下一章, 下一话, 下一篇), in simplified and traditional Chinese.
```

## Version notes (0.4.1)

```
Next and previous page move from ]] and [[ to } and {, so the [ and ] keys of video speed extensions work again. To use ]] and [[ as in Vimium, add "map ]] nextPage" and "map [[ previousPage" on the options page.
```

## Version notes (0.4.0)

```
New: ]] and [[ follow a page's "next" and "previous" links, through search results, forums and article series. p opens the URL on the clipboard, or searches for its text, and P does the same in a new tab. gr opens Reader View.

Vimov now asks to read the clipboard, which it does only when you press p or P.
```

## Version notes (0.3.0)

```
New: a toolbar button turns Vimov off for the site you're on, and back on. Holding j, k, h or l now glides smoothly instead of jumping. The Search bar is quicker, looking up tabs, bookmarks and history at the same time, and n and N in find no longer re-read the whole page on every press. Fixed: picking a tab among the address-bar suggestions could load its page instead of switching to it.
```

## Version notes (0.2.2)

```
Link hints no longer cover each other: a hint that would hide another moves beside it. Fixes: a key that switched tabs could swallow the next press of that key on the page you left; searching for words like "constructor" found nothing; find now scrolls to matches deep in long plain-text pages; bookmark folders without a name no longer break the Search bar; address-bar results opened in a background tab stay in the background; excluding a site no longer also excludes addresses that merely start the same way.
```

## Version notes (0.2.1)

```
Ctrl+J and Ctrl+K move through results in the Search bar, and step through matches while you type in the find bar. Esc after a search now clears the last match too, so nothing stays highlighted.
```

## Version notes (0.2.0)

```
New: one Search bar for open tabs, bookmarks, history and the web (o, O, b, B, T), with Firefox's * % ^ ? shortcuts, search engine keywords, opening whole bookmark folders, and Shift+Delete to close tabs or remove history entries. Type v and a space in the address bar for the same search on pages Vimov can't run on. openUrl maps a key to a site.

Vimov now asks to access tabs, bookmarks and history so it can search them. Nothing leaves your computer.
```

## Version notes (0.1.0)

```
First release: scrolling, link hints, find, tab and history commands, a help overlay, and an options page for key mappings and excluded sites.
```
