# Google Chrome — pinned source migration

## Reference

- `codersachin99/legacy-win7@4e63290d783009e1293433c6ccf252abba9c1187`, original `src/modules/apps/chrome.js` (webpack main `7839a`, settings module `90b3`).
- Source manifest program `chrome`: Chrome, Internet, installed executable `Program Files/Google/Chrome/Application/chrome.exe`.
- Imported original source art byte-identically: `chrome-base.d802dcaf.svg` Git blob `aa8a432ff68e4a2d7f1953b6e44222230fcdb206`, `google.d3503fb1.svg` Git blob `a971e1d7a9dbfc34674b15dadd401769d6dffd97`, and `google-mic.2a2ca1d4.svg` Git blob `05068f863ff6234e467561c0fdb5c6163439a7e6`.
- Original Win7-specific icon `chrome.0eddc17a.webp` Git blob `6134df93f5f9037bc2ed99e3fb0ee78ebf79e145` is now imported byte-identically via source Base64 and selected by the app registry.

## Implementation

| Source | React |
| --- | --- |
| One blank tab with empty history | `initialChromeState` |
| Google new tab logo/mic and search form | Exact original SVG assets and functional form |
| Add, activate, close tab; last tab closes window | `ChromeState` pure model, tab strip and shell callback |
| Per-tab Back/Next history, forward truncation | `stepChromeHistory`/`pushChromeHistory` |
| Address, selected-provider search, Google iframe patch | `resolveChromeInput` validates HTTP(S), exact configured provider URLs and source internal routes |
| Reload, Home to blank tab, active title | React tab controls, iframe with load lifecycle |
| Original Chrome menu ten commands, six disabled | Ten ordered menu items, New Tab/Settings/Help/Exit enabled |
| `chrome://chrome/settings` with six providers | Internal Settings panel with source startup/appearance controls and Guest-scoped search engine persistence |
| `chrome://chrome` and `chrome://dino` | Recognized internal routes; original full About content and T-Rex game still **unported** |

## Verification and limits

- Pure unit tests cover source provider list/URLs, internal routing, unsafe schemes, tab closure, history movement, branch truncation and menu enabled/disabled state.
- Playwright desktop/mobile regressions verify blank tab, tab add/close, source menu, address navigation, reload/Home, Settings search-engine change, Guest preference persistence, and unsafe scheme rejection.
- Source URL helpers and Google search patch have been reconstructed, but their exact compiled runtime helper semantics remain to compare.
- Source local virtual PDF/HTML browser, fullscreen/browser-native integration, plugin `xframe` events, the offline T-Rex JavaScript game, exact website embedding behavior, complete error page, all themes and true pixel parity remain unimplemented or unverified.
- This is not a native Chrome installation. Browser iframe CSP and `X-Frame-Options` can prohibit remote website display. No bypass is attempted.
- **Full opt-in CI #43577115840 SUCCESS** at commit `ac1bc402`: 289/289 Vitest across 57 files, 294/294 desktop/mobile Playwright, 43/43 source-art audits, TypeScript, Contacts and Vite production build. This verifies implemented Chrome features, **not** complete original feature/pixel parity. Draft PR #1 remains unmerged, `main` unchanged, no product release.


## Frozen 26b9f0ce local HTML association slice

Original computer.js openFile delegates 4cca.b HTML/HTM and PDF to
Chrome. Frozen chrome.js openFile adds a tab; loadFile sets the filename
title, reads the local VFS file, then assigns HTML srcdoc or invokes
PDFObject with the bundled PDFJS viewer fallback. React now routes
source webpage suffixes from Explorer to Chrome via the existing shell
OPEN_APP file payload. Within that window, add a filename tab next to
the blank tab and seed local history. Read actual Guest VFS bytes,
validate canonical system-drive path, exclude trash, reject missing
or directory entries and use a strict UTF-8 static preview up to 2 MiB.
Inert template parsing retains allowlisted structural HTML elements
only, strips every attribute and active/resource element, and uses
an empty sandbox and restrictive CSP. This is deliberately a safer
static rendering adapter, not identical active HTML, CSS, link or
relative-resource execution. No actual host file URL access, arbitrary
blob URL input, or external fetch is added. PDF and the original
PDFJS viewer fallback remain unported. Existing window opening policy
remains unchanged (new Chrome window per association, not reuse of an
already-open Chrome window). Added model route/history regression and
Vista browser tests for real HTML/HTM uploads, static Unicode rendering,
blocked external requests/active content and Home/Back/Reload.
These tests are unexecuted until focused CI. Prior media checkpoint
47989311024 was still in progress at inspection; avoid duplicate CI.


## Verified HTML/WebM and local Chrome window reuse adapter

CI 47990307482 on 4a32f1d (job 147220684340) passed TypeScript,
904 unit tests in 180 files, 268 focused desktop/mobile Chromium
tests (four skipped), source/artwork/Contacts audits and build.
The static HTML/HTM and WebM metadata scenarios passed.
Frozen chrome.js openFile({path}) invokes addTab({url:path}).
The exact original shell OpenWindow instance selection has not
yet been confirmed. Use the highest-z existing Chrome window for
local file association requests, restore it if minimized, and
append ordered per-window file requests. Normal no-file Chrome
launches retain existing multi-window policy. Consume every new
request (including identical repeated paths) as an independent
tab, preserving mounted tab history and avoiding duplicate
delivery on ordinary shell rerenders. Request history is in-memory
for the window lifetime; remount/tab-session persistence and the
original tab-count limit remain unaudited. No change to static
HTML isolation or PDF support. Added engine tests for ordering,
focus/restore, and ordinary multiple-window launches; Vista
browser test covers two real files, duplicate open, tab close,
independent Home/Back and closing/reopening Chrome.
Request focused verification. This is a window selection adapter,
not a claim of exact original shell routing. Main and frozen
source unchanged. Paired visual acceptance remains pending.
