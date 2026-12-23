# Explorer — all-theme source parity

Priority changed by user on 13 December 2026. Explorer/Computer and
the Recycle Bin share the original Computer implementation; do not
finish independent applications before addressing these shell surfaces.

## Immutable source
legacy-win7@26b9f0ce7a1665dee89a7c81824bec09e2c75776
- src/modules/apps/computer.js (aa24d001770ffb3dc20e98486980385772eccd60)
- src/config/icons.registry.json (21db2d896ba9c1477f67239795c0991f0df7fbc7)
- src/styles/apps/computer.css and shared ListView styles
- Actual theme SCSS modules, not one uniform Win7 appearance.

## Audit findings and next implementation sequence
The frozen Computer module shares its navigation, file operations,
toolbar, item view and address/search behavior. Current React retains
many Vista-only or Win7-only gates. Do not assume every visual theme
is complete merely because it launches Explorer. All families require
source comparison, with source-defined differences preserved.

| Family | Next verification focus |
| --- | --- |
| Win7 / Base / Aero 1–4 / Basic 1–4 | Inherited navigation artwork, common Details/Tiles, Computer overview, original toolbar and search |
| Vista | Preserve existing tested behavior; verify paired original visuals and any shared changes |
| Win31 / Win95 / Win98 / Win2k | Original disk/library overrides, classic controls, companion/search and list paint |
| XP variants / Whistler / Longhorn | Original icon registry inheritance, source-specific side pane, address/search and selection |
| Win8 / 8.1 | Inherited artwork, original toolbar and view menu |
| Win10 / Win11 / Win11 dark | Restore missing explicit disk/library icon overrides, original command/toolbar layout, dark paint |
| macOS / ChromeOS / Ubuntu / Kubuntu / Aero Noir / Oxygen / Onebit | Audit actual source treeview and list paint, artwork, navigation, responsive/RTL behavior |

Acceptance per family: real Guest volume/Computer root and disk rows,
Desktop and all mounted library paths, all eight source views, original
toolbar and search controls, selection/rename/clipboard/context menus,
submenus at viewport edges, Bin restoration/deletion, desktop/mobile
browser contracts and paired screenshots. No synthetic host disks or
unsupported capability claims. Keep theme CSS and original registry
aliases distinct; do not mark a family complete based on test presence.

## First cross-theme correction
Five original inherited library icons imported with source=target Git
blob SHA. Explorer now uses imported default registry art for verified
inherited keys rather than generic folder/Computer artwork, keeps
existing imported overrides, corrects Win10/11 generic library aliases,
and selects disk art using the actual drive metadata. Existing explicit
overrides missing in target are still pending; fallback remains visible
rather than referencing a broken asset URL. This is an artwork/dispatch
slice, not a full visual port. Unit/browser regressions authored; exact
head CI not yet run. Previous WordPad CI still active at inspection.

## Modern navigation artwork checkpoint
Seven original Win10 assets restored at 0381c4d; each source and
target Git blob SHA matches the frozen inventory. Win10 uses its
original Documents, Downloads and all five disk variants. Win11 and
Win11 dark share the Win10 connected/disconnected removable icons
as specified in the source registry. Commit 72dd4ea maps these
assets and extends unit tests and real Explorer browser acceptance
to Win11 dark, exact modern library/system disk URLs and decoding.
No synthetic drives or filesystem changes. Prior combined CI
49069216169 on 4000bb5 remains active; these new commits are not
covered by it. Do not overlap CI. Next verify prior run, restore
historical Win31/95/98/2000 navigation overrides, then shared
Computer overview, collapsible navigation, toolbar and address
layout. No full visual parity claim. Explorer-first priority,
main, frozen source and releases unchanged.

## Classic navigation artwork checkpoint
Fourteen referenced classic image blobs match the frozen source inventory
(6113c2d), including three generic folder images that may already be
present. Explicit Win31, Win95 and Win2k registry aliases are now mapped
in the scoped Explorer resolver (f5b6d53). Win98 uses the existing Win95
shell-family adapter; the exact original theme alias is not yet traced.
Tests cover every mapped library and disk variant and real desktop/mobile
Explorer navigation for all four themes. Prior combined CI 49069216169
on 4000bb5 was still running at inspection, so these tests remain unrun.
Do not overlap CI; inspect that result before verifying accumulated head.
Next audit and migrate shared Computer overview and collapsible navigation,
including actual mounted disk data, toolbar and address behavior. Theme
paint and paired source screenshots are outstanding. No full parity claim.
Explorer-first priority, source lock, main and releases unchanged.


## Modern Computer overview rollout
Shared sourceMountedComputerDisk resolves actual root drive metadata,
theme artwork, validated capacity and explicit fallback provenance;
existing Vista model callers retain their compatibility wrapper.
Win10/11/11dark now start default Computer windows at the mounted Guest
Computer root rather than the adapter's "/" directory. Explicit folder,
archive, Find and Bin launches keep their existing routes. The shared
overview renders mounted disk groups, disabled source optical device,
Details disk columns, Tiles/Content capacity and estimated browser
storage quota (not physical disk capacity). Virtual root writes and
drop targets are guarded; opening a mounted drive restores ordinary
folder operations. Modern overview only uses shared list geometry;
source Win10/11 collapse and progress track values inform the paint.
Exact dark palette, progress fill, toolbar/address layout and paired
screenshots are provisional or pending. Existing Vista test locators
are retained; neutral mounted disk/overview locators added.
Model commit b977829, implementation c252590. New browser tests exercise
all three modern themes and real Guest folder transitions, independent
groups, optical disabled state, quota and root write protection.
Prior CI 49069216169 remains in progress at inspection; no overlap.
New commits are not covered by that run. Next inspect prior results
and verify the accumulated head, then extend overview to Win7/Aero/
Basic and remaining themes after auditing their old root assumptions.
Explorer-first priority, main, source lock and releases unchanged.

## 13 December 2026 — Win7 variant overview rollout and combined CI

Previous focused CI 49069216169 on 4000bb5 completed SUCCESS
(job 150938624739); optional visual capture skipped. Modern/classic
navigation and modern overview commits after 4000bb5 require verification.

Enabled mounted Computer overview for Aero 1–4 and Basic 1–4 at
c8dd9c5. Win7-family default registry artwork, real Guest disk groups,
quota and virtual-root write guards reuse the shared model. Aero and
Basic 1 use pinned .win7 collapse/meter paint (identical relevant
declarations to Vista); Basic 2–4 use the original classic 16px
meter and flat fill, with provisional currentColor adaptation.
Extended real browser overview regression to all eight variants;
updated Win10 toolbar assertions for grouped lists and root write
protection while preserving writable Documents behavior.
Canonical Win7/base rollout deferred: old migration tests and app
save dialogs assume writable "/" root. Audit and move those fixtures
to actual mounted Guest folders before enabling canonical Win7.
Request one focused exact-head CI for accumulated work. Full suite
and paired visual evidence remain outstanding. Explorer stays first.
Main, legacy pin and releases unchanged.


## 13 December 2026 — Base/Win8 overview and canonical Win7 preparation

Base, Win8 and Win8.1 enabled in shared overview model at c8f12e4.
Actual mounted Guest disk rows, groups, capacity, optical stub and
root write guards reuse the earlier implementation. Win8/8.1 use
pinned theme-win8-scss.js #039 collapse title, source hover and
#e6e6e6/#acacac progress track. Fill remains provisional.
Base inherits Win7 gradient meter paint. Added six desktop/mobile
overview scenarios and adjusted Win8 toolbar assertions for grouped
lists and non-writable Computer root.

Canonical Win7 still intentionally deferred. Audit found VirtualFileDialog
defaults to "/", Notepad explicitly uses "/" for Open and its unsaved
Save As location, and older tests expect persisted files at that root.
Simply changing default Computer would make those files harder to
discover. No persisted user files moved or deleted. First fixture batch
e35deeb migrates ten test files (atomic import, drag, Organize, Bin,
context, selection/rename, breadcrumb/history) to mounted Documents
and adjusts exact URI assertions. Next audit app dialog source defaults,
provide a safe route for preexisting adapter-root files without data loss,
migrate remaining clipboard/save/search/other fixtures, and enable
canonical Win7 only after those dependencies are addressed. Do not use
synthetic disks or silently change expected file-operation semantics.

Prior CI 49070237402 on 81a2d22 is in_progress at inspection; this slice
is outside that run. No overlapping CI requested.
Explorer remains first; paired visual evidence and runtime checks for
this slice are pending. Main, source pin and releases unchanged.


## 13 December 2026 — Preserve earlier adapter-root files

Added a conditional Earlier saved files navigation entry to mounted
Computer themes at 1183420. It detects actual existing top-level VFS
entries outside the mount infrastructure and opens their original
adapter root, without changing persisted paths or synthesizing a disk.
The old root and mount ancestors cannot be used as new Explorer write
destinations or renamed/deleted/copied as mount entries; ordinary
earlier files can still be copied into mounted Documents and nested
folders can be opened. The route is explicitly a React compatibility
adaptation, not a source Windows navigation item. Added unit tests
for detection and mount ancestry plus desktop/mobile browser cases
for old snapshot preservation, copying, nested access and clean boot.

Frozen notepad.js 212–240 and 882–890 pass null location for a new
Save As dialog and the actual parent for an existing file. Exact
shared dialog default location not established in this audit; no
speculative default change or automatic migration of saved files.
Canonical Win7 remains deferred while its older save/search and
clipboard fixtures and shared dialog locations are reconciled.
Prior CI 49070237402 on 81a2d22 is in_progress at inspection; latest
changes are not covered by that run. No overlapping CI requested.
Next: trace the original shared dialog module, finish mounted save
locations and remaining canonical Win7 fixtures, then enable its
overview. Explorer first; no main, frozen source or release changes.


## 13 December 2026 — Mounted Notepad document locations and Explorer verification

Previous focused CI 49070237402 at 81a2d22 completed SUCCESS. This
covers only the prior focused taskbar/window/program browser subset,
not later Base/Win8 changes or the earlier-files regression.
Frozen notepad.js imports d917 (Open) and 9d9e (Save); definitions
remain unlocated in the examined split source files. Commit 3576468
implements an explicit compatibility default for the known seeded
Guest volume: new Notepad Open and Save As use mounted Documents;
existing-file Save As keeps its actual parent. Custom or absent
mounts retain existing behavior. Optional shared dialog locations
provide direct Documents and Earlier saved files access. No persisted
data moved. Other document apps retain their existing defaults.
Unit coverage for mount recognition and browser coverage for new saves,
legacy open, existing-parent Save As and non-destructive copy. Updated
Explorer, clipboard, Notepad and search fixtures to mounted paths.
Added opt-in [explorer-check] browser subset including new earlier-file
tests and affected prior fixtures; all ordinary build/source gates
remain intact. Requested exact-head CI. Runtime outcome pending.
Canonical Win7 remains deferred pending remaining root-based fixtures
and other app dialog audit. This default is a compatibility decision,
not proven original d917/9d9e behavior. Explorer first; main, source
pin and releases unchanged.


## 13 December 2026 — Canonical Win7 mounted Computer overview

Canonical Win7 now opts into the real mounted Computer overview
(117fcb5), inherits the original Win7-family disk meter/group styling,
and retains the Win7 address bar and View menu. New files belong in
mounted folders; Earlier saved files remains a compatibility entry
for previously saved adapter-root data. No automatic file relocation.
The mounted Computer root search now starts at actual disk roots,
as pinned computer.js listSearch uses disks.map(path) for an empty
scope. Folder-scoped searches preserve their previous behavior.
Updated 15 affected browser spec files at 920e1be to use real writable
folders, including the supplied custom-volume Bin restoration test.
The unbacked Desktop shortcut regression now uses a seeded earlier
file rather than writing to the virtual overview. Added Computer
root search acceptance and extended the Explorer-focused CI subset.
Prior Explorer CI 49071341693 on 6d0864b is in_progress at inspection;
this canonical rollout is outside its tested commit. No overlapping CI requested; inspect prior result before another run.
Other document apps retain their earlier default paths, reachable
through the compatibility route. Shared dialog source IDs d917/9d9e
remain unresolved. Additional full-suite fixture assumptions and
paired visual acceptance may need repair. Next verify canonical Win7,
then migrate XP/classic overview and navigation across all themes.
Explorer-first priority, source lock, main and releases unchanged.


## 13 December 2026 — Verify canonical Win7 before further rollout

Explorer CI 49071341693 on 6d0864b completed SUCCESS (job
150945390534): 970 unit tests in 193 files, 364 browser tests passed,
4 skipped; optional visual capture skipped. This validates the
Base/Win8 and earlier-file/Notepad checkpoint, not later canonical
Win7 commits. Request one exact-head [explorer-check] CI covering
the expanded subset and canonical Win7 mounted overview/search.
Do not launch overlapping verification. Next audit XP and classic
source disk artwork and per-theme collapse/progress paint; preserve
their existing address/search and toolbar behavior. No release,
main or frozen reference changes.


## 13 December 2026 — XP-family Computer overview

Canonical Win7 verification requested at e6bf010 (prior CI 49071341693
on 6d0864b succeeded: 970 unit tests, 364 browser tests passed and
4 skipped). Canonical run 49100488786 is in_progress
at inspection. New XP changes are outside that checkpoint.

Enabled all seven XP variants (winxp, E/G/N/R/S/Z) at 29ebfa9.
Existing original XP registry supplies disk and optical artwork.
Frozen theme-winxp-scss.js lines 758–789 and 2888–2898 show
bold collapse titles, directional 2px gradient underline, 4px
group padding and intentionally hidden Computer capacity meter.
Imported exact seven --collapse-title colors from lines
3357,3451,3534,3694,3968,4225,4495; keep capacity text and Details
metadata. Adapted gradient underline width to available pane space,
and retained shared disclosure and original XP folder/navigation
paint. Added seven theme browser scenarios (two browser projects)
and model regression; moved older XP Up and Search Companion
fixtures into mounted Documents, and adapted View test to grouped
lists. Included Search Companion spec in next focused CI subset.
Runtime and paired screenshots for this checkpoint remain pending.
Do not infer success or overlap CI. Next verify canonical run and
repair observed issues; audit classic Win31/95/98/2000 overview paint
and explicit classic root-dependent fixtures before enabling them.
Explorer first; main, frozen source and releases unchanged.


## 13 December 2026 — Classic Computer overview and combined verification

Canonical CI 49100488786 on e6bf010 completed FAILURE with 444 browser
passes, 4 skips and 2 failures (same stale original-text-icon assertion
in both browser projects). Source icons.registry.json text points to
text.76e36c46.webp; target Git blob 9cd50f2d07b27c2fc70f9a417953ca0dd3981ff8
matches frozen inventory. Commit a382865 corrects that expectation
and asserts decoded image bytes; no application behavior weakened.

Enabled Win31/95/98/2k Computer overview at da6e9d1. Frozen
theme-win9x-scss.js 555–561, 1141–1157 supplies bold headings without
separator, 16px inset meter, directional padding and flat accent colors
#00007b/#0608a6/#082767. Win31 source 434–440,649–655,1018–1020
supplies no heading separator, black border and white selected meter.
Win31 shared track geometry and common disclosure remain adaptations.
Win98 still uses provisional Win95 registry family mapping. Actual
mounted metadata, capacity, Details columns and virtual root guards
are retained. Added four theme scenarios (eight browser project cases)
including directional paint and selection contrast; updated Win31
Search Dialog fixture to mounted Documents. Expand focused CI to include
existing classic/XP context and classic file-list regressions.
Request one combined exact-head run for correction, XP and classic
changes. Runtime and paired screenshots pending. 27/36 theme IDs now
have shared overview implementation, not complete Explorer parity.
Next: remaining nine custom/Longhorn/Whistler overview IDs, then
shared collapsible navigation and address/toolbar. Explorer first;
main, frozen source and releases unchanged.


## 13 December 2026 — Longhorn/Whistler overview and exact-head verification

Combined CI 49104740577 on 134e962 succeeded (job 151050656459):
972 unit tests across 193 files, 524 browser passes, 4 skips; optional
visual capture skipped. Canonical Win7, XP and classic overview
regressions passed; corrected text icon assertion passed.

Enabled winLS, winLP, winW overview at bc11fbb. Existing XP-derived
disk/navigation artwork is reused, matching frozen winLP and winW
registry overrides and the existing Slate inheritance adapter.
Source system/vue-app.css shared progress track: 15px, rgba(0,0,0,.2666666667)
border, #08f meter and #d00 error. Source computer.css max-width 90%.
theme-winlonghorn-scss.js 3087–3113 supplies Slate gradient header,
6px radius, expanded top-only radius, #e2e2e2 border and #52667b
disclosure color; theme-winW-scss.js 782–784 supplies black group
separator. Shared heading/disclosure geometry and Slate inherited
registry provenance remain adaptations; no paired screenshot claim.
Added three desktop/mobile scenarios, unit disk identity tests
and registry assertions. No assets needed. Existing toolbar and
address behavior retained pending later migration. Exact-head
Explorer CI requested; no overlapping run. Corrected catalog count:
36 configured IDs plus canonical win7 = 37, of which 30 have
overview implementation. Seven remaining: macos, chromeos, ubuntu,
kubuntu, aeroNoir, oxygen, onebit. Next audit these, then shared
collapsible navigation and toolbar/address parity. Explorer first;
main, frozen source and releases unchanged.


## 13 December 2026 — Complete mounted Computer overview rollout

Imported missing macOS Desktop artwork at 15cc4d5; original and target
blob SHA 623a065a56e61e8d8ebf7f60e55c26d6eab91cbb. All other seven
themes' existing disk and library registry aliases matched the frozen
icons.registry.json. Mapped macOS Desktop and enabled macos, chromeos,
ubuntu, kubuntu, aeroNoir, oxygen and onebit at 3269122. Source
theme styles provide macOS/ChromeOS 6px meters, Kubuntu/Oxygen borders,
Aero Noir track gradients and Onebit selection-aware contrast; common
vue-app.css defaults supply remaining track properties. Missing shell
palette tokens retain currentColor fallbacks; full background and
disclosure geometry and exact theme paint are not accepted as complete.
Added seven desktop/mobile overview scenarios and model/registry tests.
Static catalog comparison confirms all 37 IDs now use mounted overview.
CI 49123360232 on 718b257 remains active; this slice is outside that run,
no overlapping CI requested. Next inspect run and verify accumulated head.
Then migrate the shared collapsible navigation tree (currently Vista-only
grouping), source toolbar/address and file view parity, followed by
paired visual acceptance. Explorer-first priority unchanged; source pin,
main and releases untouched.

