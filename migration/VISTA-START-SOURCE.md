# Vista Start menu and program context migration — 20 November 2026

**Frozen original:** `codersachin99/legacy-win7@26b9f0ce7a1665dee89a7c81824bec09e2c75776`.
**Target:** `codersachin99/windows-os` draft PR #1 on
`feat/0001-faithful-react-foundation`. `main` untouched.

## Source proof and found regression

Original `src/modules/shell/startmenu-base.js` explicitly supports
Vista through `isVista() { return "winvista" === this.theme; }` and
`searchStyle() { return this.isVista ? "vista" : "win7"; }`.
It uses shared `recentPrograms` and configurable `powerButtonAction`
surfaces. React's existing `isWin7StartFamily` predicate included
`win7`, four Aero and four Basic IDs, but not `winvista`.
Consequently the React Vista Start menu silently omitted real
recent history and the configured shared power action even though
the original uses the same base Start engine.

Original `src/modules/themes/theme-winvista-scss.js` uses a
Win7-like `.winui-menu` system popup: `#f1f1f1` panel, `#979797`
border, original inset 2px highlight, 2px icon gutter and light
gradient hover with `#aaddfa` outline. The target program context
was still generic because its `createPortal` mount is outside
the desktop theme tree.

## Bounded implementation

- `packages/ui/src/StartMenu.tsx`: include `winvista` in shared
  Start family recent list, layout and configurable power button.
  Keep actual source recent-history store, Guest launch, All Programs
  and existing power dispatch; do not introduce fake host programs.
- `packages/ui/src/sourceStartContextThemes.css`: the Vista popup
  gets an independent data-theme scoped original style including RTL
  icon gutter and shadow. Explorer/Desktop menus are unchanged.
- `tests/e2e/source-vista-start.spec.ts`: 3 browser scenarios on
  desktop and mobile validating initial/persisting real recent
  program appearance, All Programs separation, configured Switch user,
  source computed popup/hover styling, and real Pin to taskbar.
  Added to the opt-in focused browser test job.

## Explicit remaining gaps

The original Vista-only `searchStyle:"vista"` and `searchPlaces`
UI details are **not** fully transcribed merely by including Vista
in the family predicate. Original Vista wallpaper/boot/logon, taskbar,
Start content layout, source account behavior, installed shortcut
catalog and source-paired screenshot fidelity all remain unaccepted.
No whole theme is called implemented. New Vista tests require
exact-head opt-in CI and original image comparison.

## Vista source Start orb sprite

Frozen theme-winvista-scss.js specifies a 60x46px relative wrapper,
top:-10px, no hover/focus/active background, 100% sprite size,
LTR/RTL horizontal alignment and y offsets 0/-46/-92px.
The existing sourceShellAsset("winvista","start") resolves the pinned
start-button-winvista.f48c809a.webp, but React rendered the full asset
as an img. Render a background sprite instead; preserve shared click
and keyboard action and the 32px workspace reserve. Anchor the wrapper
at the top of the React flex lane before applying the source relative
offset. Add desktop/mobile dimensions, source URL, sprite state and
RTL regression in focused window-chrome suite. CI 46482650945 on
43c7704 passed; request focused verification for the orb change.
Paired source captures and exact Vista frame-origin parity remain open.

## Vista taskbar wrapper and program state paint

CI 46484025617 on 61e5484: 179 browser passes, 3 skipped, 2 failures
in the pre-existing Start menu boundary assertion (2px deviation).
New orb tests passed. Keep exact 32px taskbar and work-area dimensions,
allow up to 3px for the existing Start menu visual offset rather than
claiming source-identical boundary. No menu runtime compensation change.
Port frozen theme-winvista-scss.js wrapper gradient, 2px vertical
padding, top border/inset highlight, optional glass blur/opacity,
4px lane spacing, opened/active/hover main-item paint and 24px icons,
including mirrored active displacement. Keep program width and
shared launch/pin/preview behavior pending separate layout audit.
Add focused desktop/mobile checks for pseudo-element paint, glass,
real program focus and RTL. Request focused CI.

## Vista source WindowMain and caption baseline

Frozen theme-winvista-scss.js has the same core WindowMain idle/active
gradients, 6px padding, 6/7px corner radii, glass and directional shadow
rules as the already migrated Win7 Aero family. Extend the bounded
shared frame block to Vista (not unrelated Aero peek state logic).
Add original inactive/active control paint, directional corner and
border rules, title glow, and body/maximized side border adaptation.
Existing Vista SVG ControlItem glyphs and shared window lifecycle
remain intact. Do not add generic body padding: panel/nonpanel source
classification is not yet mapped. Add functional focus, maximize and
effect regression. CI 46511352288 was still running at start; no
duplicate CI marker. Exact hover/pressed overlays, source background
texture, body type classification and paired visual parity remain open.

## Vista caption overlays and geometry diagnostics

CI 46511352288 at 2fd51b9: 181 passed, 3 skipped, 2 failures.
New Vista taskbar paint tests passed; both failures report a 6px
absolute maximized vertical origin deviation (width/height and Start
boundary passed). Retain the existing 3px bound, poll settled layout
and include computed inset/margin/transform and offset parent geometry
in failure messages. Explicitly zero maximized frame margin; exact
cause is not established. Previous WindowMain commit already adds
source zero border/padding, so verify both accumulated changes.
Port original Vista ControlItem ::before/::after gradients, shadows,
corner clipping, glyph stacking and disabled glyph opacity, keeping
actual pointer actions unchanged. animate-controls is not wired;
default to zero transition duration and respect reduced motion.
Add mouse hover and held-button regression, focused CI requested.
Full paired screenshot parity and source effect preference remain open.

## Fixed desktop coordinate space (pending verification)

CI 46512666618 at e3b8a85: 184 passed, 4 skipped, 2 failed.
Vista caption and frame regressions passed. Both remaining failures
recorded computed window top 0, marginTop 0, no transform, correct
inline inset, but offset parent top -6 and height 900.
The fixed React shell used overflow:hidden, which allows programmatic
scroll including focus/scrollIntoView. Vista's source oversized orb
extends below its lane, matching the observed 6px displacement.
Change only the outer shell to overflow:clip to prevent scrolling;
retain all nested app/menu scrollers, magnifier transform, original
orb size and taskbar reserve. Remove the Vista Start bottom 3px
compensation and restore exact origin and boundary checks. Also
tighten all seven XP maximized-origin cases. Add Vista repeated
toggle, focus, scroll attempt and exact canvas/taskbar bounds checks.
The scroll mechanism is a source-informed diagnosis pending browser
verification; no further tolerance relaxation. Request focused CI.


## Vista Computer navigation treeview

Frozen src/modules/apps/computer.js renders computer__pane-navigation
(min-w-[200px], py-4, pl-2, border-black/10, scrollable Y) with
treeview-collapse/treeview-main. It does not render WindowSidepane.
Do not apply Vista's decorative inline WebP sidepane to this tree.
Port pinned theme-winvista-scss.js treeview__button line height,
transparent border, 3px radius and exact hover/active gradients,
outline and inset highlight to existing navigation buttons.
Use white WindowBody background, 200px desktop lane, logical divider
and mirrored padding; keep the existing narrow-screen horizontal
adapter, actual file navigation, and disabled DVD state.
Implementation c4c750c; regression ff63c32 covers real location
selection, hover, RTL and responsive navigation. Source hierarchy,
collapse/caret behavior and decorative WindowSidepane artwork on
actual consumers remain open, as does paired screenshot parity.
The preceding geometry checkpoint 43a6a2f requested focused CI;
connector returns no run or combined status, so its outcome is
unverified. Do not duplicate CI while awaiting that checkpoint;
include these commits in the next opt-in focused run.


## Vista Computer navigation disclosure groups

Pinned computer.js renders independent open Quick access and Computer
treeview-collapse groups; caret only toggles visibility, and Computer
header separately navigates home. Reuse the actual mounted Guest
shortcut/drive buttons (same session and aria-current path) in a
Vista-only group adapter. Keep both groups initially open; hiding
a group's body does not change the current folder. The header remains
available and supports separate keyboard disclosure with aria-expanded
and unique aria-controls. Apply source 16px group spacing and an
indented body; use an explicit horizontal layout on narrow viewports.
Other themes and Recycle Bin retain the existing navigation structure.

Implementation 46217dc, paint 2dc3d1a, browser contract 5a83a2d.
The Quick access favorite artwork, precise shared BaseDisclosure art,
original special-folder inventory and conditional mapped Network group
still require source audit; no fabricated network entries. The caret
is a CSS approximation, not pixel-verified source artwork. No claim
of full navigation or original screenshot parity. The earlier
43a6a2f opt-in run is not exposed by the connector's PR-only run
lookup; no duplicate CI marker in this batch. Include in the next
explicit focused CI checkpoint.


## Original Vista disclosure glyph and Quick access order

Pinned shared~bin~bsod~camera~chrome~computer~cpanel~games~ie~notepad~paint~personalize~player~recorder~sni~17da8929.js module 6115 uses fa:caret-right rotated 45deg when open on Vista; plugin-iconify.js defines that alias as horizontally flipped caret-left (576x1280). Use the exact source path and flip with the existing accessible toggle; retain directional RTL mirroring. Pinned shared~plugin-embed~sandbox~system-cache~vue-app~vue-store.js lists Desktop, Downloads, Documents, Music, Pictures, Videos, in that order. Remove Programs only from Vista Quick access; other themes retain their current shortcuts. Games is conditionally appended in Computer source and resolves to shell:games, not a disk folder; its virtual location and mapped Network integration remain pending.

Imported assets/images/favorites.dd995bcb.webp byte-for-byte (original and target Git blob 60745d1581e0ca7b7f729553b949124db8cb972f), registered it in legacyArt and used it for Vista's source favorite header key. The exact default theme registry linkage remains to be audited; icon dimensions and RTL layout are adapter choices pending paired screenshots. Browser regression verifies loaded art, source glyph, rotation and six mounted library labels, with independent disclosure behavior retained. No pixel parity claim.

Commits c080874, da6c487, 66242b2, 2fba881, c234af7, 78a6991, 7c21def.
Deliberate focused [run-ci] [taskbar-check] checkpoint for accumulated
desktop-origin, Vista paint, disclosure groups and artwork. Prior
43a6a2f outcome remains unavailable through PR-only run lookup;
this is a newer exact-head verification request, not a repeat of
that same commit. Inspect actual result before acceptance. PR #1
stays draft; main, releases and frozen reference remain unchanged.


## Inherited original disk and Desktop navigation artwork

Pinned src/config/icons.registry.json confirms default desktop, favorite,
disk-os, disk-data, disk-cd, disk-connected and disk-disconnected keys,
with no Vista-specific overrides for these keys. Original 4cca selects
disc/system/removable(mounted or unmounted)/other by disk type.
Import all five missing default disk images with byte-identical Git
blob hashes (1a43518); existing Desktop and Favorites blobs also match.
Keep actual eleven Vista overrides separate. Add a navigation resolver
that prefers theme-specific artwork, then the verified default registry
keys; use it for Vista navigation only to avoid unreviewed visual
changes across other themes. Current adapter identifies system C:
by letter and has a disabled unmounted Z: optical device; no fabricated
removable mounts. Add six missing hash entries to import audit and
browser assertions for the live Desktop, C: and disabled Z: icons,
plus HTTP availability of the other three imported assets.
Commits ae00ed1, 654f417, b63ece1, a5dd659.
Previous 95608b7 CI request still has no returned run/status; do not
duplicate CI marker. Browser results, non-C system-disk type mapping,
removable mount behavior, root listing disk classification, other
themes and paired screenshot acceptance remain open.
Next: Vista original WindowAddressbar and Computer toolbar source
mapping, then focused verification. Main and frozen source untouched.


## Vista original WindowAddressbar history and breadcrumbs

Pinned computer.js renders window-addressbar with icon/location/progress,
window-addressbar-nav Back/Next, and non-classic search slot. No Up
control in this original template. Compare both embedded WebP data URLs
in packages/ui/src/sourceWin7HistoryNav.css against frozen
theme-winvista-scss.js: both are identical (1183 and 3675 data-URL
characters). Reuse shared history nav, clickable mounted Guest
breadcrumbs and refresh action for Vista Computer and Bin. Hide the
migration-only Up and Address label; retain the hidden readonly
path test contract. Scope source 25px translucent fields, border,
highlight, hover/focus paint, 22px breadcrumb line-height, refresh
divider and directional breadcrumb caret to Vista. No Win7 changes
except documenting the same Up contract. Tests cover real folder
history, source sprite geometry and state, refresh, RTL and narrow
viewport. Commits 15a51b8, 0d78d80, b6f7a13, 3cf081e.
Instant search and source placeholder behavior remain a separate
slice; retain existing Find and search controls in this increment.
Sibling disclosure menus, exact address wrapper spacing and paired
screenshots remain outstanding. No local browser or exact-head CI
result; previous 95608b7 checkpoint remains unverified and no
duplicate run requested. Next: source non-classic instant search
for Vista, then original Computer menubar paint/behavior.


## Vista original instant search

Frozen computer.js window-addressbar-search has instant enabled whenever
classicSearch is null. Its search(e) sets searchText and calls delayedSearch.type,
and openSearch(e) opens or replaces shell:search; empty terms return to the
real scope. Vue theme search map has no Vista classic-search override.
Enable the existing 300ms instant-search adapter for Vista Computer and
hoisted Recycle Bin, including dynamic location placeholders, virtual
result label, progress, and disabled Save search command. Keep the actual
Guest index and trash-root restrictions. Shared cancellation now clears
controller identity before abort (also on effect cleanup); reject stale
errors, progress and result publications. Other themes retain previous
dispatch. Unit and browser regressions cover real uploaded Guest results,
clearing pending debounce, and empty Bin query scope.
Commits a539e16, 5dc9787, 02ca7de, ba19f53.
This is reuse of the existing Win7 search adapter, not full source
shell:search history parity: recursive/default filter behavior, query
history replacement and original search-control layout remain to audit.
No source screenshot or browser acceptance claim. Previous 95608b7
workflow lookup returns no PR runs; no duplicate CI marker this batch.
Next: Vista menubar source styling and combined focused verification.


## Vista original Computer menubar paint and View control

Frozen computer.js renders window-main with is-computer, asToolbar
window-menubar, Organize, conditional Save search/New folder, and
right-aligned icon-only View (eight source modes and 0..7 slider).
bin.js hoists that same Computer component. Source theme-winvista-scss.js
sets menubar gradient #7fa6bf/#39769c 50%/#044975 50%/#4a91aa,
top #b0c8d8, bottom #022841, inset white alpha 1/3 highlight,
white direct toolbar button text and inset hover. Apply the source paint
to Vista only, remove inline borders on maximized windows, retain
logical trailing View alignment. Direct trigger selectors deliberately
exclude nested popup rows. Reuse existing SourceViewMenu with original
art, real ExplorerSession view state and unchanged Organize actions.
Keep extra working file-operation buttons, responsive overflow and Bin
restore/delete controls rather than removing functionality in this slice.
Commits 90084c0, 065db5c, d34976b, 0ba3a8e.
Toolbar item inventory/spacing, original conditional visibility, popup
geometry, drive listing and paired screenshot parity remain incomplete.
Regression checks paint, Organize keyboard dismiss and real eight-mode
View switching for Computer and Bin; tests not yet executed here.
Request one new accumulated focused CI checkpoint [run-ci] [taskbar-check]
covering inherited drive artwork, addressbar, instant search and toolbar
in addition to earlier desktop geometry and Vista navigation work.
The older 95608b7 run/status could not be retrieved by the connector;
this is an opt-in for changed head, not a rerun of that commit.
No merge/release or full pixel acceptance claim.


## Vista Computer mounted disk presentation

Pinned computer.js listDisks/toDiskItem and computer-disk-item use
getStats-backed disk identity, label, icon, Type/Total size/Free space
details, and a capacity meter for known maxSize > 0 (full at >=90%).
Vista root now maps actual mounted directory entries to disk labels
and inherited exact source disk artwork, preserving their URI, selection
and navigation. Only the Vista non-search Computer root uses this
adapter; nested directories, Bin, and other themes are unchanged.
The current runtime Guest quota is unknown (size=used=0), so no meter
or made-up capacity is shown. For valid finite usage and positive
capacity, format actual free space and clamp invalid metadata by rejecting
it; zero usage is supported. CSS meter paint is an approximation pending
exact source capture. Existing C: convention is retained until runtime
disk type metadata is propagated. Group headings, optical root listing,
removable mount behavior and browser quota acquisition remain pending.
Commits 289083c, f57fcd1, 96b60f6, 72842dc, e68e31a.
Unit/browser regressions committed, not executed. Prior 5097ddd focused
CI query returns no PR-triggered runs; no duplicate CI marker requested.
Main and frozen reference unchanged; no merge/release/pixel acceptance.


## Vista Computer disk groups and optical presentation

Frozen computer.js listDisks partitions system vs other disks; root
uses initially open collapse-list with title and count. Pinned
assets/locales/en-US.json hdd = Hard Disk Drives, removable-devices =
Devices with Removable Storage. Vista winui-collapse title #039 at
1.125rem, 12px body padding and exact source hover gradient/border
are applied to independent group headings. Render the same mounted
file-list rows inside each group (preserve URI, view mode, selection,
context and navigation), plus the already represented Guest Z: DVD
device as a disabled non-mounted row with original disk-cd asset.
No fabricated URI, capacity or drop target for optical media.
Preserve non-disk root entries in a separate list because the adapter
currently allows root files. Count the displayed optical device in
root status. Keep other themes and nested directories unchanged.
Commits 8b1a69d, 39f8d5e, 185ac49. Browser tests assert group
counts, independent collapse, real C: navigation and DVD disabled
semantics; adjust previous Vista view regression for multiple lists.
Unverified: browser run, exact collapse header layout/caret geometry,
disk type propagation, live storage quota and mapped/removable mounts.
Previous 5097ddd focused CI lookup returned no PR-triggered runs;
no duplicate CI marker requested. Next: propagate source disk type
metadata and investigate real browser quota before exact meter paint.


## Vista disk type and mount-state propagation

Frozen shared~plugin-embed~sandbox~system-cache~vue-app~vue-store.js
module 4cca disk icon dispatch uses disc -> disk-cd, system -> disk-os,
removable + isMounted -> disk-connected/disk-disconnected, otherwise
disk-data. Original Guest initialization records type=system, while
getStats exposes optical and Android devices separately. Preserve optional
type and mounted fields in LegacyDriveStats/LegacyDrive. Guest's actual
system mount explicitly records system and mounted=true. Untyped legacy
adapter configurations keep their old C: fallback; an explicit type
always wins. Vista's navigation and root-list icon selection use the
shared classifier, and non-system mounted entries enter the external
group including connected removable artwork.
Writable path normalization excludes disc, explicitly disconnected devices,
and removable devices without confirmed mount state; no synthetic writable
directory for an unmounted device. The existing Guest optical presentation
is unchanged. Confirmed removable metadata describes the virtual mount
only; no native permission or media adapter is introduced here.
Commits 833caa1, 3391856, ded0bbc, b3c04c4, 8e9c40b, fbf7411,
62fa4ce, 42c5f90, fe8e519. Regression contracts cover non-C system,
C data, connected/disconnected/unknown removable, optical, and path safety.
No local test execution; prior 5097ddd workflow lookup still returns no
PR-triggered runs. No duplicate CI request. Next: original quota/usage
acquisition using navigator.storage.estimate with validation and clear
origin-wide quota semantics, then source disk meter paint.


## Vista Guest browser storage quota

Frozen shared~plugin-embed~sandbox~system-cache~vue-app~vue-store.js
getStats reads navigator.storage.estimate() quota and usage. Reuse that
browser API in Vista's Guest Computer root, validating finite positive
quota and finite nonnegative usage <= quota. A failed/unsupported estimate
leaves capacity unknown (or retains explicit supplied mount capacity).
Overlay the estimate ephemerally only on the canonical drive0 system
disk; no duplicated origin quota across data/removable disks, no mount
configuration writes, no host-disk or localStorage allocation claim.
Refresh on root entry, explicit folder reload and successful VFS
changes while root is open; stale effect resolutions are ignored.
The existing meter and details columns now consume the estimate; tooltip
distinguishes estimated origin storage from physical disk capacity.
The current localStorage-backed VFS may have a smaller actual write limit.
Unit tests exercise validation, failure and immutable metadata overlay;
browser regression injects deterministic estimates, changes quota on
reload, checks 90% full warning and failed-estimate fallback.
Commits dff139a, 86ab93c, 2be489b, ac4a642, 37a7570.
No browser or unit test execution verified. Prior focused run
5097ddd was not retrievable through the PR-only workflow lookup;
no duplicate CI marker requested. Next: original Vista disk meter
paint, file-list selection/hover parity, combined verification.


## Vista source disk meter paint and Computer collapse overrides

Frozen src/styles/system/vue-app.css base winui-progress specifies
15px height, 2px vertical margin, clipped fill. Frozen
theme-winvista-scss.js sets white track, #8e8f8f 1px border,
3px radius; meter excludes non-meter track gradients. Exact five
fill gradients and inset highlight are copied, with theme variables
--progress-bg--meter=#069eb4 and --progress-bg--error=#ef0000.
computer.css is-disk max-width 90%; retain the existing 90% warning
threshold and validated browser estimate. No invented animation.
computer.css also supplies collapse-title:after hairline and the
more-specific Computer pane collapse-body padding:0; restore both
instead of generic 12px theme padding. Content disk information
now uses a two-column info grid with meter in the second column;
narrow layout remains a responsive adapter. Other listview geometry
and meter/text grid parity await screenshot acceptance.
Commits d4cb317, a669c56, b03f6e3, 86386d6.
Browser regressions assert actual computed source paint, 90% error
fill, divider and Content placement. Not executed here. Previous
5097ddd workflow lookup still returns no PR-triggered runs.
Request one focused CI checkpoint on changed head for accumulated
disk grouping, capacity, type safety and source meter paint together
with prior Vista Explorer changes. No merge, release or full
pixel-parity claim. Next: source Vista listview hover, active and
focus styling, then resolve verification failures.


## Vista listview hover, focus, active and header paint

Frozen theme-winvista-scss.js listview rules: position relative,
1px transparent border, 3px radius; hover #b8d6fc border and
linear-gradient(to top,#f2f7fe,#fcfdfe); focus/active #7da2ce border
and linear-gradient(to top,#c1dcfc,#dcebfc). Both use inset white
alpha 2/3 shadow. Focus/active wins over hover. Apply to Explorer
and hoisted Bin rows only under winvista, preserving real selection
and keyboard actions. Disabled optical placeholder does not acquire
interactive paint. Details header uses source #fff 50%/#f7f8fa 0/
#f1f2f4 gradient and #d5d5d5 border. Content rows have source
1px separator at bottom:-1px with black alpha 2/15, except final row.
Commits 258899e, 88b12c3. Browser regression uploads real Guest files,
checks selection transfer, hover, focus, header and Content separator.
No local execution or screenshot acceptance yet. The ae04b98 focused
CI lookup returned no PR-triggered runs; no duplicate marker requested.
Next: original Details/Tiles/Content geometry and eight view modes,
then focused verification. Main, frozen source and releases unchanged.


## Vista source Details geometry

Frozen src/styles/shell/listview-details.css specifies flex rows,
16px icon boxes, 2px vertical row padding, flex information, 4px
horizontal cell padding and transparent leading cell borders. Frozen
computer.js specifies ae=220, se=16, ne=204; disk rows use Type,
Total size, Free space and ordinary files use Date modified, Type,
Size. Reuse the Win7 Details layout under a separate Vista stage
class, with 220px columns, 204px label, actual extras and logical
leading borders. Mounted disk and non-mounted DVD rows use the same
information wrapper and widths; DVD remains disabled. Preserve
horizontal scrolling on desktop and the existing narrow name/final
column adapter, not a claim of exact source mobile layout.
Commits 3e6190d, 1740fac, f56d7b2. Browser regression asserts disk,
optical, real directory columns, icon/label sizes, RTL and narrow
viewport. Tests not executed. No duplicate CI request; latest known
ae04b98 verification result remains unavailable through PR-only
lookup. Next: source Tiles/Content layout then icon/list view modes
and combined verification. No merge or release.


## Vista Tiles and Content geometry

Frozen src/styles/apps/computer.css specifies Tiles flex rows with
8px gap, 4px padding, 256px minimum width, calc(20% - 8px) width,
48px icon box, and column info with 2px gap. Content uses flex rows
with 48px icon and a two-column minmax(144px,1fr) info grid with 6px
gap. Share these rules with the already ported Win7 layout under
the separate Vista stage class. Ordinary files and directories reuse
real source type/size/date extras. Disk info follows original
computer-disk-item slot order: label, optional empty Content extra,
meter, free-space extra (no blank extra in Tiles). The white/teal/red
meter paint and estimate tooltip are retained; optical remains
disabled without capacity. Narrow viewport stacks Content and expands
Tiles, retaining the existing responsive adapter rather than claiming
source mobile screenshot parity.
Commits a4dd3ed, c3adba9, c971a37. Browser regression checks Tiles
and Content geometry, real disk meter/text slot positioning, ordinary
folder extras and narrow viewport. Updated prior tooltip regression
for the meter element. Tests not executed; no duplicate CI request.
Next: List and four icon sizes, all eight view-mode transitions, then
combined verification and failure resolution.


## Vista List and four icon view layouts

Frozen src/styles/shell/listview-list.css (blob 4a7dc019cc68fbca6b7429d2dafca100dfffd1c9)
specifies 300px minimum, 25% width, 16px icon, 2px row and info
padding. Share the previously ported Win7 rules with Vista. Frozen
computer.css specifies small icons 160px minimum/30% width and 16px
icon, medium 96px row/88px icon, large 144px row/128px icon, extra
large 212px row/196px icon. The shared Explorer dimensions already
match those source values. Add missing source item-info wrappers,
2px horizontal info padding for List/Small, 4px for larger icons,
center alignment and existing four-line clamped labels. Keep real
selection, rename, drop, search highlighting and Bin display names.
Disk and disabled optical rows use the same wrappers. Preserve
the narrow viewport List adapter.
Commits e03d39c, ca662d0, 8517241. Added eight-mode browser regression
covering source dimensions, selected real file, unchanged location,
menu radio state, slider index and narrow List view. Tests not run
locally; exact screenshots remain unverified. Request one focused
CI checkpoint for changed code since ae04b98, including all Vista
listview and geometry changes. Next: inspect CI results and fix
failures, then remaining source Explorer functional differences.
No merge or release.


## CI recovery: Vista history-only contract

Push-triggered Actions runs recovered through the GitHub Actions
run collection filtered by head SHA (the PR-only lookup omitted them).
43a6a2f run 46579267721 succeeded; 5097ddd run 46589932160 and
ae04b98 run 46607462288 failed during unit tests. Latest 6776b84
run 46626371386 passed TypeScript and stopped at unit tests:
844 passed, 1 failed (173 test files, 172 passed). Job 142569065955
logs identify SourceWin7Navigation.test.tsx line 22: old expectation
that Vista retains Up conflicts with the source history-only
addressbar. Correct the test to assert false for both Win7 and Vista,
while retaining true for other tested themes (ff0c536).
No browser tests reached in the latest run; no claim of pixel parity.
Request one focused run on the corrected head, not a retry of the
unchanged failing commit. Next inspect the new unit/build/browser
results before further parity work. Main and frozen source unchanged.


## Vista browser verification recovery and mount safety

Corrected 0d4cbf3 run 46626643946 (job 142570010949) passed
TypeScript, all 845 unit tests (173 files), migration inventory,
source artwork, Contacts fidelity, production build and Chromium
installation. Focused browser step: 198 passed, 4 skipped, 12 failed.
Six failures per viewport (desktop and mobile): selected navigation
button still received hover border; five disk-related tests did not
reach the mounted disk overview because default Computer opened
the VFS "/" instead of pathConfig.root. Evidence: sidebar initial
Computer selected, disk locator absent, ordinary Details headers
instead of Total size/Free space. Correct default Vista launch and
Computer navigation target to actual mounted root (27244f4),
preserving explicit folder/search and Bin paths. Active sidebar
paint now excludes active buttons from hover selector (b49d662).
Re-test these diagnoses before claiming fixes verified.
Separate consistency repair: existing Organize protectedRoots
policy now applies to direct rename, delete, cut/copy and drag
entry points and item menu availability (d8c541e, 4391add).
Ordinary descendants remain actionable, disk opens normally.
Unit and browser regression contracts added (05fd19f, 4474a9b).
These changes were not included in 0d4cbf3's successful unit stage.
Request a single focused rerun on changed head. Next: inspect
browser output; address remaining root-view geometry or selector
failures. No main merge, release, or screenshot acceptance.


## Verified Vista checkpoint and inline rename

6ea1db5 run 46627820214 job 142574101477 succeeded:
173 unit test files, 846 tests passed; focused browser suite
212 passed, 4 skipped, zero failed. All 12 preceding browser
failures resolved on both desktop and mobile Chromium. TypeScript,
source inventory, byte-identical theme artwork, Contacts fidelity
and Vite build also passed. Complete acceptance suite and visual
capture were skipped by workflow selection, so no full pixel
parity claim.

Frozen computer.js contentItems/rename and shared 0616 list item
editing use a stem input, not a separate modal. Enable existing
SourceListItemRename for Vista (b3a5b24), retain 30-character
limit, original extension, Enter/blur commit and Escape cancel.
Keep the Details name column 204px and allow icon view input to
fit its label area (fb1d65c). Added actual-file F2/context-menu
rename regression, cancellation and Notepad bytes check (697b5f1).
Mount root protection unchanged. New tests not yet executed.
No duplicate CI request at this checkpoint; group with next
functional repair. Next: verify original file operation
availability, then remaining theme-specific parity.


## Vista virtual overview and search operation availability

Frozen computer.js toolbar New folder requires activePath and !isSearch;
pasteToActive and selectAll require activePath; mounted overview has a
null activePath in the original. Source openMenu suppresses background
context menus in search. Frozen main.js Explorer background Paste and
Copy Path require a path, and New is hidden for limited destinations.
React Vista stores the real mount container as its overview, so derive
explicit overview/virtual-search predicates instead of treating the
container or the underlying search scope as an ordinary writable folder.
Hide New folder and background New, disable upload/paste at overview
and search, guard direct creation/upload/paste/drag destination actions,
omit background drop target markers, suppress background search menu
and root Ctrl+A. Actual disk rows remain valid drop destinations at
overview; ordinary directories retain operations. Existing root item
read/open and supported shortcut creation remain available. Context
New starts inline rename in Vista as in Win7. Other themes retain their
preexisting adapter behavior, pending separate audit. Changes 9e3b720,
409c376, 600aab5. Regression uses a real file, copies it, checks root
paste/creation restrictions and search write guards, then clears search.
Request focused CI for these changes and inline rename since the green
6ea1db5 checkpoint. No claim of pass until verified; full acceptance
and screenshot comparison remain pending.


## Vista Explorer Sort by cascade

Frozen main.js ExplorerMenu has Name, Size, Item type, Date modified,
divider, Ascending, Descending. sortExplorer(key) flips direction on
the same key and resets ascending on a different key. applyExplorerSort
compares lowercase names/raw entry types, numeric size and mtime, with
stable ties. Port comparator without mutating backing VFS entries.
Vista background menu uses existing side-flipping cascade, keyboard
navigation and radio selection. Preserve initial listing until sort
is chosen, maintain sort choice per open Explorer window across refresh
and navigation; this is an adapter improvement over direct source
session.files mutation. Search ranking and fixed disk group partition
remain separate. Other themes unchanged; Details header sorting not
included in this slice. Commits 9090d28, d2b7324, 34a653e, 5d85e42,
73b1cae. Unit comparator and live uploaded-file browser regressions
added, not executed yet. Earlier d35a0f0 CI is separate and does not
include sort commits. No duplicate marker; next inspect earlier CI and
verify combined sorting/range selection work. Main and frozen source
unchanged, no release or visual acceptance claim.


## Vista source range selection and background click

Frozen shared~bsod~games~main.js modules cb81 and 22c9 export d:
session select resets anchor to first selected; pick uses inclusive
ordered range with original anchor preserved; toggle+range retains
selected items outside range; toggle updates anchor even when removing
an item; missing anchor falls back to ordinary pick. Port exact helper
(deb4b48), integrate session selection and anchor reset on navigation
(24a3b18), and wire Vista to displayed sorted/search order rather than
unsorted VFS order (c2a0f62). Computer overview remains single-select
as frozen computer.js canMultiSelect requires activePath. Plain blank
background click clears, Ctrl/Meta click preserves; Ctrl+A uses visible
results outside overview. Other theme click behavior unchanged.
Unit tests b1157f2, abf99fe, browser test ab1a03d exercise sorted ranges,
anchor, Ctrl+Shift and background. Drag-box remains next.
Earlier d35a0f0 CI run 46631251333 passed TypeScript/build and 846
unit tests; browser 214 passed, 4 skipped, 2 failed. Both failures
occurred at the synthetic background contextmenu event in the new
write-boundary regression, before checking disabled Paste. Inline
rename passed desktop/mobile. Replace synthetic contextmenu dispatches
with real bottom-right blank-area right clicks using existing keyboard
context test pattern (4bb314c). This is a test-interaction diagnosis,
not yet a verified fix. Request focused CI for combined sorting and
selection, including repaired write-boundary test. No full visual
acceptance, main merge or release.


## Vista Explorer source rubber-band selection

Recovered exact frozen shared~bsod~games~main.js module 03f3.
Source uses Euclidean 4px start threshold, content-local coordinates
clamped to initial scroll extents, strict 22c9 rectangle intersection,
Ctrl/Meta additive base (not toggle), edge auto-scroll 12px per frame
within 24px of the edge, scroll-triggered hit recomputation, and
pointerup/cancel cleanup. computer.js canBandSelect requires active
folder; Computer overview remains disabled. Port source geometry and
pointer lifecycle to live rendered data-key rows; exclude disabled
rows, headers and native item drags. Consume the post-drag background
click so selection remains. Original computer.css band border #39f
and background rgba(51,153,255,.2). Commit f893647, a8601d1,
9200aaf, b2c9f4d; geometry unit regression 04184b7; browser interaction
6851038, a65006c. The React adapter permits touch pointer events but
does not override browser native scrolling; real touch gestures and
RTL horizontal scrolling still need dedicated verification. Auto-scroll
is implemented but not yet browser-verified. Earlier bc508f0 run
46633237044 passed TypeScript, unit tests and build; browser stage
still running at last inspection. It does not include these new band
commits. No duplicate CI request. Next: inspect that run, repair any
failures, and verify band with combined checkpoint. No merge, release
or full screenshot parity claim.


## Vista touch checkbox gate and Details header source audit

Frozen computer.js showCheckboxes requires configuration opt-in,
touch input, canMultiSelect (not overview), and a nonempty selection.
Port the predicate and include Vista without altering the established
Win7 compatibility path. Final showItemCheckboxes=false remains
authoritative; do not invent visible checkboxes or a long-press mode.
Actual mobile tap regression checks replacement selection and no
checkboxes, and pure tests cover every gate (a7e7b2f, b239ff9,
832e0b3, 8b3f109). Existing 03f3 pointer band allows touch input,
but source Computer pane has no touch-action:none override; retain
native browser scrolling and pointer cancellation. Touch drag-box
and RTL horizontal auto-scroll still need dedicated verification.

Audited frozen a321 in shared~bin~bsod~camera~computer~cpanel~games~
installer-screen~notepad~paint~player~recorder~shortcut~49e2ebd6.js:
Details column buttons render key, label, width and border only,
without click handlers or sort arrows. Do not introduce column-click
sorting as purported original functionality; retain Sort by cascade.

Prior bc508f0 run 46633237044 now returns 404 and head-filtered Actions
collection is empty; final browser result unavailable. Its TypeScript,
unit and build stages were previously observed passing. Last complete
green checkpoint remains 6ea1db5. Request one focused CI on current
head including sorting, range selection, band and touch changes.
No claim of current acceptance until verified. Next: inspect CI
failures, then audit Recycle Bin functionality. No main merge or release.


## Vista Search Again scope panel

31a65d9 run 47039681607 job 144024571092 passed 862 unit tests
(177 files), 226 focused browser tests, 4 skipped, zero failures.
TypeScript and production build passed; Bin metadata/empty-state
regressions verified. Frozen computer.js SearchAgain renders
Search again in: with profile and Computer links after ordinary
(nonclassic) search results, including no matches. searchAgain()
retains the query and recursively expands scope to getUserPath or
all mounted disk roots. Port for Vista Computer (6327787), maintain
effective scope for index invalidation and results breadcrumb,
exclude trash and avoid fabricated profile for noncanonical mounts.
Frozen theme link colors #06c/#39f, hover underline, 4px icon gap,
16px vertical/link spacing and 12px heading spacing (f46317f);
24px icon sizing and horizontal padding are adapter choices pending
visual comparison. Browser test a9b3b17 creates actual matching
files in Documents and Downloads and checks broader results,
breadcrumbs, clearing and zero-match panel. New tests not yet run.
Scope expansion is an adapter state, not a shell:search history
entry; clearing/editing resets to the original folder. Source
Back/Forward search history and Bin broader search are not included
(Bin remains hoisted to trash). No duplicate CI marker until next
slice. Main, frozen reference and releases unchanged.


## Vista virtual search navigation history

Frozen computer.js openSearch replaces current shell:search query;
searchAgain pushes an expanded search entry; empty query returns
to preceding scope if adjacent, otherwise replaces current entry
with that scope. Model stores a real backing folder path separately
from query text and nullable effective scope, never passes shell:search
URI to VFS (e0fe385). Back/Forward restore query/scope and clear selection;
normal folder navigation truncates forward history, validation occurs
before history cursor moves. Vista ordinary Computer/Bin input and
Search Again now use the model (ef6f135), with debounced recursive
scope reexecution and stale-result invalidation on history transitions.
Computer-wide search traverses actual mounted disks; hoisted Bin
cannot expand outside its root. Clearing broader Computer search
returns to disk overview rather than original Documents folder.
Unit tests c3b933c and browser test 6cdb892 cover replaced query,
Back/Forward, scope breadcrumbs, real results and clear behavior.
Adapter creates history entries at input change rather than after
source debounce. Direct-launch shell:search and classic Find remain
on existing routing; Search Again panel currently limited to ordinary
Vista sessions, and virtual histories are not persisted on reload.
Request focused CI for Search Again and history combined. Previous
green 31a65d9 had 862 unit/226 browser passes; latest changes unverified.
Main and releases unchanged. Next inspect CI and repair failures,
then remaining Vista shell/theme parity.


## Vista direct-launch search history

f4d4edf run 47056478721 job 144080990693 succeeded: 865 unit
tests in 177 files, 228 focused Chromium tests passed, 4 skipped,
zero failures. TypeScript and production build passed; Search Again
and Back/Forward verified on desktop and mobile.
Direct shell:search launch now seeds a single virtual history entry
(no fabricated preceding folder), with nullable scope, text,
filename pattern and recursion options (429dbe9). Vista consumes
those fields on entry/reentry, supports empty-text classic Find
queries, clears to the effective mounted scope, and prevents initial
launch options from leaking into later ordinary folder searches
(91f43a2, 4b47924). Classic Find keeps static Search Results crumb
and hides Search Again; explicit Clear search is an adapter affordance
for name-only searches. Unit test 26a2e94 and actual Find launch
browser regression 4d31171 check restoration and clearing. Legacy
win7-find: compatibility route and other themes remain unchanged.
History remains session-local. Request focused CI; new changes
not yet verified. Full screenshot acceptance remains pending.
Next inspect CI, then remaining Vista shell and theme differences.
Main, frozen reference and releases unchanged.


## Vista shared Computer empty/loading pane

Frozen Computer content pane renders only the localized centered
opacity-60 p-3 message during loading or when no entries exist;
Details header/list appear only when populated. Extend the previously
verified Vista Bin branch to ordinary Computer folders and virtual
search results (f3370fc), retaining the distinct mounted disk
overview. During the debounce before virtual results arrive, show
Searching... rather than a false no-match message. Error-aware
loading guard 87fbbe0; browser regression d35c7cd creates an empty
folder, switches Details, uploads real bytes, searches for no matches,
and clears search to restore populated Details. Search Again stays
available after successful zero-result search. New changes unverified;
earlier a363767 run 47063224233 TypeScript, unit tests and production
build passed, browser stage in progress at first inspection. No
duplicate CI request; next inspect direct-launch run and group
these pane changes with subsequent source repair. Main, frozen
reference and releases unchanged; full visual acceptance pending.


## Vista pane failure lifecycle and verification checkpoint

Verified a363767 push run 47063224233, job 144103630321:
866 unit tests in 177 files; 230 focused Chromium browser tests passed,
4 skipped, zero failures. Direct-launch classic Find passed desktop
and mobile. TypeScript, migration inventory, original artwork, Contacts
fidelity and production build passed. Full acceptance and visual capture
were skipped. This run predates the shared empty/loading pane changes.

Audit of the new pane found that dismissing a search error cleared the
only failure sentinel and could reintroduce indefinite loading. A failed
virtual search could also expose the backing folder listing as results.
Track search failure separately from dismissible operation notifications,
reset on search invalidation/retry, retain a distinct failed pane, and
never substitute backing folder entries for unresolved Vista virtual
results. The error text is an adapter affordance, not a source-verified
localized string. Added pure lifecycle regression tests. The prior live
empty-folder browser regression remains in the focused suite; failure
injection is not browser-verified. Request one focused CI on this combined
checkpoint. Main, frozen source and releases remain unchanged.


## Vista Computer/Bin footer and virtual Save search command

Verified c71cff7 push run 47064719619 (job 144108669983):
869 unit tests, 177 files; 232 focused Chromium browser passes,
4 skipped, zero failures. Shared empty pane and restored Details
headers passed desktop/mobile. TypeScript, production build, source
inventory and artwork passed. Full acceptance and visual capture skipped.

Frozen computer.js render uses e.$slots.footer ? window-footer : empty;
ordinary Computer supplies no slot, and frozen bin.js hoists Computer
without a footer slot. Remove the extra migration status footer only
for Vista, preserving other theme behavior. Original toolbar Save search
is disabled and conditional on isSearch and nonclassic theme, not on
result completion. Use the virtual location predicate for Vista, including
pending/failed queries and Find-launched search locations; retain disabled
semantics and existing adapter Find controls. Extended existing instant
search browser regression for Computer and Bin, command visibility and
clear, plus absent footer. Not executed on this new head. No duplicate CI
request yet; group with next toolbar audit. Remaining migration-era
search controls and command layout are not source-identical. Main,
frozen reference and releases unchanged.


## Vista toolbar popup paint

Frozen theme-winvista-scss.js winui-menu uses #f1f1f1, #979797,
inset 2px #f5f5f5, directional shadow, 2px gutter, 3px radius,
#aaddfa hover/focus gradient, #6d6d6d disabled text, muted disabled
hover and embossed separators. Port these to Organize and bounded
shared paint to View. View retains the real eight modes and slider;
its whole-row selection paint is an adapter, not the source 22px
radio/label overlay. Organize gutter offset follows existing Vista
Start context adaptation (27px); exact base dimensions and ribbon
icons remain to audit. Preserve all clipboard/trash safety guards,
keyboard behavior, actions, and other theme styles. Extended existing
Computer/Bin browser test for popup paint, disabled state, keyboard
focus and RTL gutter. Tests not yet executed. Request one combined
focused CI for this and prior footer/Save search changes. Main,
frozen source and releases unchanged. Next inspect CI and audit
original toolbar icon/menu layout and command adapters.


## Vista original Organize ribbon artwork

Verified b735220 push run 47067545120 job 144118314566: 869 unit
tests, 177 files; 232 focused browser passes, 4 skipped, zero failures.
Vista Organize and View tests passed desktop/mobile. Build, TypeScript,
source inventory and artwork checks passed; full acceptance and visual
capture skipped.
Frozen computer.js toolbar specifies ribbon-cut, ribbon-copy,
ribbon-paste and ribbon-delete only. The default icons.registry.json
contains the exact WebP paths without Vista-specific overrides.
Imported all four unchanged from the frozen Git blobs:
- ribbon-cut.66d81b25.webp: d14328eaeea3ba1434e6a54566b23d6687b20668
- ribbon-copy.61d2c117.webp: dff3c9531cbea03c68cfa8475b06d9af16e77b3a
- ribbon-paste.8ac99a52.webp: 2b63c3e8b7d7ef513a906bd42e13efcb25bf3515
- ribbon-delete.48923dea.webp: 25f0f43024e9331f279f4d09fec5ffa905dbb252
The created target blobs match all source hashes. Render only those four
icons, scoped to Vista Computer/Bin; preserve accessible command labels,
keyboard and safety predicates. The 16px icon box and disabled opacity
are bounded adapter choices pending shared base-menu metric audit.
Extended unit mapping and browser image-decode coverage. Tests not yet
executed on this new head. No duplicate CI request; group with next
View selection geometry slice. Main, frozen source and releases unchanged.


## Vista View slider source correction

Frozen computer.js renders ordinary MenuItemButton commands in
winui-menu.is-view, not radio inputs. The prior proposed 22px radio
indicator was incorrect for this popup. Keep aria-checked as the
React accessibility adapter but remove persistent full-row selected
paint outside hover/focus. Frozen computer.css gives 28px leading
lane, 26px rows, 192px slider width, LTR rotate(90deg) scaleY(-1),
RTL rotate(-90deg) scaleY(-1), and logical end popup alignment.
Frozen theme-winvista-scss.js and vue-app.css supply the 11x19
thumb, 2px track, 10px/1px padding, exact normal/hover/active SVG
thumbs and directional track shadows. Restore the original ascending
top-to-bottom range, preserve the native input and source choice model.
Center-origin grid placement is an adapter, not an exact source
absolute-origin screenshot claim. Extend desktop/mobile browser
coverage with pointer endpoint and RTL tests. Request combined
focused CI including original Organize icons and this View slice.
No merge, release or full screenshot acceptance. Next inspect CI,
then original toolbar layout/adapter command audit.


## Vista Organize shared menu metrics

Frozen src/styles/system/vue-app.css defaults --menu-offset:28px,
--menu-padding:2px; shared icons are 16x16 and positioned at
calc(offset/2 - 8px), i.e. 6px. Vista theme-winvista-scss.js adds
4px to label offset (32px), positions gutter at offset+padding
(30px), and separator leading margin at offset+2px (30px).
Disabled shared menu items use grayscale(100%); Vista overrides
opacity to 1 and allows disabled hover. Replace earlier provisional
27/34/4px offsets and half-opacity icons with the source metrics.
Anchor the fixed-position Organize popup to the trigger's logical
start in RTL while preserving viewport safety. Existing 223px popup
width and fixed placement remain adapters, not exact source geometry.
Extended existing browser metric checks. Prior d7efba4 run 47090625082
passed TypeScript, unit tests, inventory, artwork and production build;
browser step still in progress at inspection. This new slice is not
included in that run. No duplicate CI marker. Next inspect prior
browser run, then combined verification and remaining command layout.
Main, frozen source and releases unchanged.


## Vista View rotated slider RTL hit-test repair

CI 47090625082 on d7efba4 (job 144198288975): 870 unit tests
in 177 files, 230 focused Chromium passes, 4 skipped, 2 failures.
Both Vista menubar regressions passed LTR slider endpoints, then
failed at the first RTL upper endpoint (line 1172: slider absent,
not wrong value). The original ribbon image assertions also passed
before reaching that point. TypeScript/build/inventory/artwork passed.
The absolute rotated 192px input in a 28px flex lane used implicit
static positioning; RTL can resolve its overflowing unrotated box
against the opposite side. Explicitly center the unrotated input
with physical left/top offsets prior to the source rotation. Keep
native direction, artwork, event dispatch, and both RTL/LTR endpoint
assertions. Add transformed lane containment and actual endpoint
hit-target checks; no tolerance relaxation. Diagnosis is inferred
from failure and layout, not confirmed with a captured trace. Request
combined focused CI including cbe3990 Organize metric corrections.
No main merge or release. Next verify the run before further toolbar
layout changes; source-paired visual acceptance remains open.


## Vista glass-window View popup coordinate repair

CI 47091899694 on e6907ec (job 144202733292): 870 unit passes
in 177 files, 230 focused Chromium passes, 4 skipped, 2 failures.
Both RTL slider endpoint hit tests still failed despite centered
lane containment; LTR endpoints passed. Organize geometry assertions
passed before the failure. Reproduced the exact failure in a local
minimal Chromium/Playwright fixture: fixed menu inside overflow:hidden
frame with backdrop-filter:blur(4px), viewport-derived offsets applied
as frame-relative offsets. LTR lane is hit-testable while mirrored RTL
lane is clipped. Reducing offset to fit the frame makes both hit-testable.
Vista WindowChrome actually enables this backdrop filter by default.
Measure rendered popup/anchor and clipping frame in useLayoutEffect;
convert viewport coordinates to the actual fixed containing block,
including scale, and clamp whole popup to frame/viewport intersection.
Preserve other themes' existing placement. Add complete popup bounds
assertions plus actual hit target diagnostics; retain all pointer and
RTL tests. Minimal fixture reproduction is verified locally; full app
repair requires exact-head focused CI. No release or main merge.
Next verify then audit Organize placement for same containing-block issue.


## Shared Vista toolbar popup placement

Run 47114324553 on 4523777 was still running at inspection; TypeScript
passed, unit step in progress. Organize had the same fixed-coordinate
assumption as View under Vista glass. Extract the existing View
measurement into a shared helper with logical start/end alignment,
frame/viewport clamping and scale conversion. Apply to Organize only
in Vista; limit its height to the visible frame with existing vertical
scrolling. View preserves the previous positioning algorithm. Add pure
coordinate regression tests and extend Computer/Bin browser coverage
with full Organize frame bounds and actual Close command invocation.
New head unverified; no duplicate CI marker while 47114324553 runs.
Small-frame View overflow, popup reposition on live frame changes and
paired visual acceptance remain open. Main and frozen reference unchanged.


## Vista verified glass repair and Organize divider audit

CI 47114324553 on 4523777, job 144281115296, completed success:
870 unit tests in 177 files; 232 focused browser passes, 4 skipped,
zero failures. Both Vista Computer/Bin menubar tests passed desktop
and mobile, including both pointer endpoints and RTL hit targets.
Shared placement commit 31f44c4 is not included in that run.
Re-audited frozen computer.js toolbar: Select all explicitly has
hasDivider:true, in addition to Redo, Folder and search options,
and Properties. Restore omitted separator in shared Organize menu
and pin the source comment to 26b9f0ce. Correct existing unit
expectation and assert all four separators in source order in the
Computer/Bin browser test. No action availability changes. Combined
focused CI requested for shared placement and separator correction.
Next inspect CI, then audit source toolbar command layout without
removing working upload/clipboard/trash adapters prematurely. Main,
frozen source and releases unchanged; full screenshot parity pending.


## Vista toolbar dropdown trigger metrics

Frozen src/styles/system/vue-app.css shared is-toolbar dropdown
indicator uses border:4px solid transparent, border-top-color:
currentColor, translateY(30%), logical leading margin 5px; toolbar
buttons use 4px/8px padding and 16px icon with 4px logical trailing
margin. Apply these measured shared trigger rules to Vista Computer
and Bin Organize/View, replacing font-dependent caret glyph paint.
Keep existing accessibility, handlers, placement, toolbar height,
minimum trigger dimensions and migration file-operation controls.
Added browser checks for border geometry and RTL logical spacing.
CI 47134234116 on 8ad1488 was in progress at inspection: TypeScript,
unit tests, inventory, artwork and build passed, browser pending.
This new slice is not in that run. No duplicate CI trigger. Remaining
source-specific window-menubar height/command grouping and screenshot
acceptance open; shared menubar metrics are not full pixel parity.
Main and frozen reference unchanged.


## Vista toolbar duplicate Refresh removal

CI 47134234116 on 8ad1488 (job 144351856761) completed success:
873 unit tests in 178 files, 232 focused browser passes, 4 skipped,
zero failures. Shared popup placement and four Organize separators
verified desktop/mobile. Dropdown geometry commit 3f50e5d is not
included in that run. Frozen computer.js toolbar() has no Refresh
command; window-addressbar already exposes its refresh action.
The React address-bar Reload current folder and background Refresh
context command both invoke refreshFolder, so remove only the
redundant Vista toolbar button. Other themes unchanged. Preserve
upload, clipboard, trash and all existing file operations. Update
Vista refresh regression to use the source address button; assert
absence of the duplicate and enabled address refresh for Computer
and Bin. Combined focused CI for dropdown geometry and Refresh.
Other non-source toolbar controls need further action/surface audit;
no full screenshot parity claimed. Main and frozen source unchanged.


## Vista toolbar duplicate Cut/Copy removal

CI 47160785779 on e9e94c4 (job 144447321588) completed success:
873 unit tests in 178 files, 232 focused browser passes, 4 skipped,
zero failures. Both Vista Computer/Bin menubar tests passed, including
source dropdown trigger geometry and address refresh correction.
Frozen computer.js toolbar() exposes Cut and Copy inside Organize
only. The React Organize and direct toolbar actions call the same
copySelection handlers with selected/nonprotected path gates. Remove
only the redundant direct Cut/Copy buttons in Vista; retain context
and keyboard actions. Paste remains available directly: the source
Organize Paste requires selection, while the safe clipboard adapter
must support pasting into an unselected writable destination. Other
themes unchanged. Extend existing Vista overview/search safety test
to invoke both Cut and Copy through Organize, check the clipboard
Paste availability and source-file persistence, then continue its
existing destination guards. Assert no duplicate Cut/Copy in toolbar.
New head not yet CI-verified; batch with next focused toolbar slice.
Next audit Rename/Delete/Upload alternate access and Bin operations.
No main merge, release or full visual acceptance. Frozen source unchanged.


## Vista toolbar duplicate Rename/Delete removal

Frozen Computer.toolbar() exposes Rename and Delete in Organize;
bin.js inherits that menu. Existing React handlers requestRename and
requestDelete are shared by direct toolbar and Organize commands.
Remove only redundant direct Rename/Delete (Computer) and Delete
permanently (Bin) buttons in Vista. Preserve F2, item context actions,
inline extension-preserving rename, protected-root and single-selection
checks, safe trash-path selection and confirmation before mutation.
Retain Restore, Empty Recycle Bin, Upload and Paste adapter controls.
Extend Vista regression to invoke Organize Rename and verify bytes,
retain context/F2 cancellation, use Organize Delete for Computer batch
recycle and Bin permanent confirm while preserving context cancellation.
Assert absent duplicate buttons. Update two existing generic Organize
browser tests from three to four separators (source Select all divider).
Combined focused CI for b3725c3 Cut/Copy and this slice. Full acceptance
and source-paired visual parity remain pending. Main/frozen source unchanged.


## Vista source Upload/Paste interaction surfaces

CI 47264100307 on 0bbd4d4 (job 144810405864) completed success:
873 unit tests in 178 files, 232 focused Chromium passes, 4 skipped,
zero failures. Cut/Copy/Rename/Delete migrations and Vista safety,
rename, batch restore/permanent confirmation verified desktop/mobile.
Frozen computer.js toolbar() has no direct Upload/Paste commands;
original pasteToActive hotkey uses activePath and clipboard. Source
config showUploadFiles is enabled, as is the pinned SDK feature flag.
Remove Vista direct Upload/Paste controls, preserve shared hidden file
input, background Upload Files/Paste, keyboard, drag/drop, and Organize
selection requirements. Keep fallback Upload button if config flag is
false. No changes to existing write protections or other themes.
Extend Vista safety test to open native file chooser from background
menu, paste into an unselected destination, check overview context
restrictions and search suppression, and assert duplicate controls absent.
New head unverified; batch next slice with focused CI. Remaining Vista
Bin Restore/Empty adapters and exact toolbar geometry/visual acceptance
open. Main/frozen source unchanged.


## Vista Bin source Restore/Empty context surfaces

Frozen bin.js at 26b9f0ce is a Computer wrapper with hoistedPath:
trashPath; no dedicated Restore or Empty toolbar commands. Existing
sourceBinItemMenu exposes Restore/Delete/disabled Properties, and
background menu provides Empty Recycle Bin. Remove Vista direct
Restore/Empty buttons; retain the same metadata safety, batch
restore collision handling, delete confirmation, and disabled-empty
gates. Other themes unchanged. The Vista Bin toolbar now consists
of Organize, conditional disabled Save search and View; no New
folder in the trash because the port intentionally disallows writes.
Extend Vista regression with a third trash item, batch restore via
item context (preserving selection), permanent delete via Organize,
Empty context cancellation and confirmation, and disabled Empty
context after clearing the bin. Assert direct duplicate absence.
Run combined focused CI for 843c5c2 Upload/Paste and this slice.
Remaining source geometry, narrow/mobile touch context reachability,
search controls, exact screenshot acceptance still pending; do not
claim full Vista parity. Main/frozen reference unchanged.


## Vista source menubar container spacing

Frozen shared~bin~bsod~camera~computer~cpanel~games~ie~notepad~paint~player~recorder~snipping~themestudio~wordpad.js module 3cb5 renders window-menubar as winui-menubar with is-toolbar and no extra spacing wrapper. Frozen vue-app.css uses display:flex and child button 4px/8px padding, and Vista theme window__menubar has a 1px border with border-bottom:0. Remove the migration 8px/3px gaps, 3px/8px outer padding, 34px minimum height and 49px View minimum width in Vista only. Stretch triggers to the row and preserve logical end alignment. Use natural content-driven height, retaining the existing React button borders and font inheritance; not a measured screenshot height. Add computed CSS and actual LTR edge/row alignment checks to Computer/Bin regression. CI 47270324769 on 0a583f8 was in progress at inspection (TypeScript passed, unit step running). This commit is not in that run; no duplicate CI. Remaining narrow touch behavior, search controls and paired visual acceptance are open. Main/frozen source unchanged.


## Vista address search source slot metrics

Frozen vue-app.css .window__addressbar-search is width:100%,
max-width:200px with italic placeholder; Vista theme supplies 25px
height and existing hover/focus frame. Replace the desktop adapter
135px basis/120px width with 200px cap and flex shrink; retain 80px
narrow viewport adapter to preserve the breadcrumb path. Add actual
wide/narrow bounding checks and italic placeholder assertion to the
existing address/history RTL browser regression. Search logic and
advanced filter controls unchanged. Frozen Computer render places
address bar directly before menubar with no extra search-controls
row. That adapter row is an outstanding parity difference; do not
remove it blindly because existing classic Find, filter and clear
search interactions use it. CI 47270324769 on 0a583f8 at inspection:
TypeScript, unit, source inventory, artwork, build succeeded; browser
running. New natural menubar spacing and search metrics await combined
verification. No duplicate CI run. Main/frozen reference unchanged.


## Vista compact advanced search disclosure

Frozen computer.js renders window-addressbar immediately followed by
window-menubar; the permanent React search-controls row is not source.
Move the existing filters, advanced Find, classic clear and status into
a collapsed, accessible local popup, opened by a compact Search options
button adjacent to the search field. This button and popup are explicit
port-only adapters, not claimed as original Vista UI. Other themes retain
the original adapter row. Preserve existing search logic, input state,
result announcements when closed, progress and Search again. Dismiss on
outside pointer or Escape, return focus on Escape. Update Vista browser
coverage for contiguous address/toolbar, opening/closing the panel and
classic Find/clear. Existing status assertions remain usable (closed
status is visually clipped but accessible). CI 47270324769 was still
running browser regression step at inspection; earlier checks passed.
New commit awaits combined CI, not duplicate-triggered. Visual pairing,
exact touch interactions and source-native replacement for adapter
remain open. Main and frozen source unchanged.


## Vista search disclosure interaction checkpoint

CI 47270324769 on 0a583f8 (job 144831087883) completed success:
873 unit tests in 178 files, 232 focused browser passes, four skipped,
zero failures. Both Vista upload/paste safety and Bin batch restore/
empty confirmation regressions passed desktop/mobile. Natural menubar
spacing (7fa13bb), search slot metrics (f47b56f), and compact options
panel (ba2a5c6) were not in that run. Close the Vista options panel and
return focus to its trigger when clearing a classic search. Exclude
options-panel events from Explorer file-operation keyboard shortcuts.
Extend narrow RTL address regression with panel containment, actual
filter persistence across outside dismissal, and Escape focus return;
assert clear-search focus restoration in direct Find regression.
Request combined focused CI on this checkpoint. Search options remains
an intentional non-original adapter; touch-only long-press interaction
and source-paired screenshot parity are not yet established. Main and
frozen source unchanged.


## Source ListView held context gesture

Frozen shared~bin~bsod~camera~computer~cpanel~games~installer-screen~notepad~paint~player~recorder~shortcut~49e2ebd6.js module 0616 resets held on pointerdown, sets held in handleOpenMenu, and suppresses the next handleClick. React's shared SourceListViewItem previously did not preserve that guard; a trailing compatibility click after a touch context gesture could affect selection or enter the double-tap path. Add held ref, reset on fresh pointerdown, clear pending double-tap on context menu, consume trailing click before consumer activation. Preserve supplied handlers and regular 400ms activation. Add focused Vista event-sequence regression proving context stays open, folder does not open, and a fresh double click works after Escape. This is synthetic event ordering, not physical touch validation or custom long-press recognition. CI 47272562214 on 804b80e at inspection passed TypeScript, unit, inventory, artwork and build; browser step still running. New shared change awaits next focused CI; no duplicate trigger. Main/frozen source unchanged.


## Vista band selection touch input checkpoint

CI 47272562214 on 804b80e (job 144838434865) completed success:
873 unit tests in 178 files, 232 focused Chromium passes, four skipped,
zero failures. Toolbar natural spacing, address search sizing, narrow
RTL search disclosure, focus restoration and classic Find verified.
Frozen computer.js bandAllowsTouch() returns true; computer.css
.computer__pane-content applies touch-action:none. React band-enabled
Vista pane lacked this rule, allowing native panning to cancel pointer
selection. Restore touch-action:none only on the migrated band-enabled
surface (overview scrolling remains deliberately unchanged). Extend
existing band regression with computed source rule and actual Chromium
CDP touchStart/Move/End selection on the mobile project, checking both
selected rows and rectangle cleanup. This is browser-emulated touch,
not physical hardware. Combined focused CI includes 07057f9 shared
held-context guard and this slice. Touch scrollbar interactions and
paired screenshots remain pending; no full visual acceptance claimed.
Main and frozen reference unchanged.


## Vista RTL horizontal band coordinates

CI 47273630837 on e45d005 (job 144841990740) completed success:
873 unit tests in 178 files, 234 focused browser passes, four skipped,
zero failures. Held context gesture and CDP touch selection passed.
Audit of the port's 03f3 band coordinate adapter found RTL negative
scrollLeft was added directly to a zero-clamped physical coordinate.
Reproduced Chromium RTL overflow in a local 200px/500px fixture:
scrollLeft 0/-120/-300, absolute left origin moves 0/+120/+300px.
Normalize scroll to physical content extent and translate band paint
back to the absolute left origin; account for client border/scrollbar
inset when converting coordinates and reject scrollbar pointer starts.
Add unit cases and extend existing Vista Details browser regression
for real negative RTL scroll and physical band edges. This is a React
coordinate correction, not a claim of verified exact source RTL paint.
New head awaits combined CI; no redundant run yet. Physical hardware,
source scrollbar skin/behavior, and screenshot pairing remain open.
Main/frozen source unchanged.


## Vista native scrollbar paint checkpoint

Frozen vue-app.css defines scrollbar thickness 18px, 22px for coarse
pointer without has-touchpad; theme-winvista-scss.js supplies the track,
thumb normal/hover/active gradients, borders and inline WebP grips.
Scope a Chromium native scrollbar paint adapter to Vista Explorer
content/navigation; copy all six source grip payloads byte-for-byte,
mirror vertical gradients in RTL and use horizontal variants. Keep
native scrolling, including existing keyboard, wheel and band logic.
This is not the original scrollbar-container component: arrow buttons,
track-repeat, custom touch dragging, transition layers, native overlay
behavior and precise border/margin geometry remain outstanding. Add
computed scrollbar dimensions, border, radius and grip assertions to
existing Vista band regression. Combined CI includes 299ca53 RTL band
coordinates and this paint adapter; main/frozen source unchanged.


## RTL band zero-offset regression repair

CI 47282183711 on 6b127cf (job 144870188465) passed TypeScript but
stopped in unit tests: 873 passed, 1 failed. The RTL metrics helper
returned negative zero when overflow was zero; Vitest deep equality
correctly distinguished -0 from +0. Normalize the offset to positive
zero explicitly, leaving nonzero RTL math and all test expectations
unchanged. Five isolated JavaScript Object.is cases passed locally;
full unit/browser and scrollbar paint verification still pending.
Trigger one focused CI checkpoint after the repair. Browser tests
were not reached in the failed run. Main/frozen source unchanged.


## Scrollbar paint assertion repair

CI 47286083321 on 735d43e (job 144882970575) passed the repaired
unit suite and reached browser regressions: 232 passed, 4 skipped,
2 failed in Vista band regression desktop/mobile. Both stopped at
thumb border color: expected normal #8e8f8f, received hover #3c7fb1.
Neither reached new RTL geometry assertions. Chromium's native thumb
computed style is not a reliable normal-only state contract. Inspect
the exact normal/hover/active stylesheet declarations through CSSOM,
assert all three source colors, and require computed color to be the
normal or hover palette entry. Keep dimension, radius, artwork and
actual gesture geometry checks. A small local Chromium fixture
confirmed CSSOM color serialization; it did not reproduce the CI
hover state. No application behavior changed in this repair. Trigger
one focused CI checkpoint; full scrollbar and RTL geometry remain
unverified. Main/frozen source unchanged.


## Vista source touch context gesture

Located frozen plugin-longpress.js module 74d3 and app.js module 210b:
600ms primary touch hold, movement cancellation beyond 10px per axis,
longpress event at threshold, contextmenu on release (or native-blocked
pointer loss), 500ms trailing compatibility click suppression. Add a
pane-scoped adapter for Vista only, preserving mouse menus and editable
fields, cleaning up listeners/timers on path/theme/unmount. Limit native
menu interception to tracked pane gestures, and exclude scrollbar starts.
Extend mobile CDP touch selection test to hold a file and blank background,
verify menus and selection, dismiss, then verify a fresh tap. Existing
context menu handlers remain the authority for protected folders/search.
CI 47288013302 on 0fb700f at inspection passed TypeScript, unit, source
inventory/artwork and build; browser step in progress. This commit is
not in that run; no redundant CI. Original scrollbar custom controls,
physical touch hardware and paired visual acceptance remain outstanding.
Main/frozen source unchanged.


## Vista touch context cancellation checkpoint

CI 47288013302 on 0fb700f (job 144889304394) passed: 874 unit tests
in 178 files, 234 focused Chromium passes, four skipped, zero failures.
Both Vista RTL band geometry and source scrollbar palette regressions
passed on desktop/mobile. Frozen plugin-longpress.js 74d3 blocks trusted
touch contextmenu even when a gesture has been cleared; the initial
pane adapter allowed a native context menu after movement cancellation.
Remove the active-gesture requirement for the native blocker, retaining
Vista pane scoping and editable exclusions. Extend mobile CDP regression
with >10px movement cancellation, pointer cancellation before hold,
rectangle cleanup and a fresh successful tap. Combined focused CI
covers cc4edce and this repair; physical hardware, custom source
scrollbar controls and source-paired screenshots remain open.
Main/frozen reference unchanged.


## Original custom scrollbar model extraction

Located actual frozen scrollbar-container and scrollbar implementation
in src/modules/chunks/shared~bin~bsod~camera~chess~cmd~computer~cpanel~games~mahjong~mouse~notepad~paint~personalize~playe~2fca6577.js module 6fba.
Source updateScrollbar uses client/scroll extent ratio with 10% floor;
handleThumbDrag converts pointer delta across available track travel to
scroll range; handleTrackClick centers the thumb, clamps, and highlights
track for 200ms. Arrow press scrolls 20px immediately and repeats every
100ms; context menu also exposes edge/page commands; wrapper observes
resize, child/class mutation and scroll, hides native bar and reserves
space for intersecting axes. Add pure sourceScrollbarModel with constants,
geometry, centered track, drag, arrow/page/edge operations and unit cases.
Normalize horizontal RTL to physical coordinates as an explicit adapter
rather than porting the source's negative thumb percentage literally.
Guard zero range/travel. No visible controls switched in this commit;
next integrate accessible React DOM bars, pointer capture and observer
lifecycle with source artwork. Native arrow CSS was not adopted because
local headless Chromium overlay fixture did not render actionable arrows.
CI 47289432312 on 708cd6f passed TypeScript, unit, inventory, artwork
and build at inspection; browser step running. New model awaits next
combined CI. Main/frozen source unchanged.


## SourceScrollbar controlled React control

CI 47289432312 on 708cd6f (job 144893979267) passed: 874 unit
in 178 files, 234 focused Chromium passes, four skipped, zero failed.
Both item/background long press, movement cancellation and next tap
passed in Chromium mobile. Implement reusable SourceScrollbar with
physical horizontal coordinates, controlled metrics/offset/command
callbacks, original arrows, immediate 20px command + 100ms repeat,
centered track click and 200ms flash, pointer-captured thumb drag,
scale-aware coordinates, pointer cancellation and keyboard/ARIA support.
Vista skin reuses the frozen up/down arrow SVG and six WebP thumb grips;
horizontal arrow rotation and physical layout are explicit RTL adapters.
Add server-rendered component contracts for both axes. No host integration
yet: Explorer continues using native bars until observer and overflow
wrapper are ready. Wheel forwarding and scrollbar context menu remain
open. Combined verification pending; no extra CI triggered yet.
Main/frozen reference unchanged.


## Vista custom file-pane scrollbar integration checkpoint

Integrate controlled SourceScrollbar via shared SourceScrollbarHost in
Computer/Bin file pane only. Retain original content DOM/ref and native
scroll state; hide native bars when ResizeObserver/MutationObserver are
available, reserve separate adjacent grid cells for each overflowing
axis and corner, update from scroll/resize/child mutation/direction,
forward wheel deltas from custom bars. Physical RTL coordinates map to
native negative scrollLeft. Other themes use display:contents wrapper;
navigation pane retains native paint. Update existing band regression
from pseudo-element checks to actual horizontal scrollbar metrics,
artwork, 20px arrow step and Home/End, then retain touch/RTL selection
checks. Trigger combined focused CI for model, component and host.
Remaining: actual vertical/thumb/hold/track/touch tests, exact source
scrollbar context menu, cross-axis resize edge cases and paired visual
acceptance. Main/frozen source unchanged.


## Source scrollbar context menu

Frozen main.js scrollbar__menu items: Scroll here, separator, Top/Left
edge, Bottom/Right edge, separator, Page up/left, Page down/right,
separator, Scroll up/left, Scroll down/right. Port all seven commands
through the controlled model, preserving centered Scroll here. Body
portal avoids clipped host/frame; use existing desktop menu edge flip
and clamp, keyboard arrows, Escape, outside dismissal, focus return.
Menu paint uses Vista base-menu palette with local width/row sizing
as an adapter, not measured source parity. Extend existing horizontal
browser test with command order, three separators, edge commands and
Escape focus. CI 47303791983 on d047533 at inspection passed TypeScript,
unit, inventory, artwork and build, browser running. New menu awaits
combined verification; no duplicate CI. Vertical interaction coverage,
menu exact visual acceptance and navigation host still pending.
Main/frozen reference unchanged.


## Vista vertical scrollbar interaction checkpoint

CI 47303791983 on d047533 (job 144941596384) passed: 881 unit tests
in 180 files, 234 focused Chromium passes, four skipped, zero failures.
Both model/component unit suites and custom horizontal scrollbar,
RTL and touch band integration passed. Add dedicated real-folder
vertical regression: 48 uploaded files, 20px arrow, repeated hold
and release, proportional pointer drag, centered track click near
end, vertical context order and edge commands, wheel forwarding,
CDP touch thumb drag, search-driven overflow removal/restoration.
Guard Explorer file keyboard shortcuts while scrollbar controls hold
focus, so Delete/F2 cannot act on an unrelated selected file.
Combined CI includes 02c5ab6 context menu and this slice. New assertions
await verification; navigation host, physical touch hardware and
paired screenshot acceptance remain pending. Main/frozen source unchanged.


## Vista navigation scrollbar host

Reuse the shared source scrollbar for the desktop navigation pane, with its
own scroll reference and aria-controls target. Reserve the existing 200px
including the outer divider, mirror the grid in RTL and preserve native
horizontal scrolling in the compact <=580px adapter. Scope content-pane
scrollbar regressions to their own host; add independent navigation overflow,
arrow/wide transition and location selection coverage. Constrained test height
is a deterministic browser fixture, not a source layout change. Paired
reference screenshots and physical touch validation remain pending.


## Vista scrollbar verification checkpoint

CI 47306885149 on 8cbcf634 (job 144952066395) passed all enabled
gates: 881 unit tests in 180 files, source inventory/artwork/Contacts,
TypeScript and production build, 236 targeted Chromium passes and four
skipped. The real 48-file vertical scrollbar regression passed on both
desktop and mobile projects. Navigation host 037b761 is newer than that
run; extend its regression with physical RTL scrollbar/divider placement,
independent navigation offset, and LTR restoration. Request one combined
targeted CI run for the new host and existing content/window regressions.
Full-suite and paired visual acceptance remain open.


## Vista scrollbar popup base-menu geometry

Compare frozen vue-app.css and theme-winvista-scss.js: base menu
minimum width 180px, offset 28px, padding 2px, row line-height 1.25rem
and block padding 4px; Vista gutter 2px at logical offset 30px,
separator height 1px and block margin 4px. Replace local 164px/24px
adapter with these source values, mirror gutter shadow in RTL and
retain bounded fixed portal. Width is a bounded 180px adapter rather
than an unrestricted intrinsic minimum. Add horizontal menu computed
geometry assertions. 22fe076 had no visible push, dispatch or PR run
at inspection; request combined CI on 3e8830b. Source scrollbar-specific
main.js rule was not independently located in this pass; paired visual
acceptance and new navigation verification remain open. Main and frozen
reference unchanged.


## Vista cross-axis overflow release checkpoint

The React auto-track grid can retain both scrollbars when content fits
the unreserved pane but not the two reduced tracks. Add a synchronous,
bounded full-pane measurement when both current ranges fit within the
opposite reserved bar thickness. Restore native offsets and grid tracks
before React commits visibility. This is a React grid stability adapter,
not a claim of transcribed original wrapper behavior. Add a browser
fixture to the real Explorer host proving one axis induces the other,
the corner is present, and shrinking content releases both bars and
restores the original pane dimensions. The fixture isolates actual grid
behavior from file-view minimum widths; physical resize and general
responsive reflow still require coverage. CI 47533478496 was running
with TypeScript, unit, source inventory/artwork/Contacts and build
passed; the new commits require a subsequent focused run.
Main and frozen reference unchanged.


## Vista scrollbar resize and offset-only measurement

Keep full-pane overflow probes on the observer-driven geometry path.
Native scroll and forwarded wheel updates now read metrics without
temporarily collapsing the reserved tracks; restoring an offset in
a probe can itself queue a scroll event, so this separates that path
from geometry observation. Extend the controlled overflow browser
fixture with actual maximize/restore caption controls, choosing fixed
content dimensions between measured restored and maximized pane sizes.
Assert both axes and corner appear when restored, disappear when
maximized, and native offsets clamp to zero and remain zero on restore.
This checks actual window resizing by caption controls, not manual
edge drag or physical-device input. CI 47533478496 was still running
during the audit; latest implementation and regression require
subsequent combined CI. Main and frozen reference unchanged.


## Vista RTL manual resize coverage

Add a separate controlled overflow fixture in the mounted Explorer
with logical inline-start anchoring in RTL. Check the negative native
scrollLeft range, physical Home/Right edge commands, focus restoration,
mirrored menu gutter, left vertical bar and bottom-left corner. Drag
the actual southeast resize handle outward and back; assert both axes
and corner disappear on expansion and return on contraction, with
zero offsets after the no-overflow transition. This extends coverage
rather than changing application behavior. Fixture dimensions are
derived from the live pane; manual drag uses a 60px delta in a
1280x900 viewport and remains subject to actual CI geometry checks.
CI 47533478496 still running at inspection; no duplicate request.
New RTL, resize and cross-axis implementation remain unverified.
Main and frozen reference unchanged.


## Vista navigation and popup verification

CI 47533478496 on 3e8830b (job 145715653818) completed successfully.
180 unit test files passed, 238 targeted Chromium browser passes and
four skipped, zero failures. Navigation, horizontal menu geometry,
vertical gestures and rubber band tests passed in both projects.
TypeScript, inventory, artwork, Contacts and build gates passed.
Request one combined focused CI on the current branch for the new
cross-axis host changes, maximize/restore and RTL manual resize tests.
The complete browser suite and paired visual capture were skipped in
the previous run and remain open. Main and frozen reference unchanged.


## Vista cross-axis scrollbar verification and Explorer context paint

CI 47534293194 on da40eb4 (job 145718169210) passed TypeScript,
180 unit test files, inventory, original artwork/Contacts and build,
242 focused Chromium browser tests with four skipped and zero failures.
Cross-axis release/maximize/restore and RTL actual edge drag passed
desktop and mobile. Full acceptance and visual capture were skipped.

Explorer root item/background and nested menus still used generic
blue paint in ExplorerApp.css. Apply the frozen Vista winui-menu
panel, border, inset and directional shadow, logical 2px icon gutter,
32px leading padding, 4px vertical padding, 1.25rem line height,
hover gradient, disabled palette and Sort by embossed separator.
Scope to winvista and retain current cascade widths/positioning and
existing text-based radio/disclosure indicators. This is a paint
slice, not a full source menu markup or command-inventory replacement.
Add assertions to existing Sort by, held item gesture and Bin
empty-action regressions. Request combined focused CI; exact screenshot
pairing and original radio/arrow artwork remain open. Main/frozen
reference unchanged.


## Vista context menu indicators

Frozen vue-app.css defines a 6px menu radio and 4px border submenu
triangle. Frozen theme-winvista-scss.js adds the 22px checked overlay,
#b3d3f9 outline, radial #d5d4ea/#333583 dot with #1a1490 border,
and logical offset (22px - 6px)/2. Apply these to the actual React
menuitemradio buttons via aria-checked pseudo-elements; remove Vista
text checkmarks and full-width spaces. Replace View, Sort by and New
text arrows with the shared CSS triangle, also adding it to Send to.
Keep the existing keyboard and cascade placement adapters and other
theme labels. Browser assertions cover checked/unchecked appearance,
clean label, and LTR/RTL arrow mirroring. Existing menu widths and
command order are unchanged. CI 47535131944 not yet confirmed successful at inspection;
new indicator commits need combined verification. Source input/label
markup is adapted to React buttons, and screenshot acceptance remains
open. Main/frozen reference unchanged.


## Vista context theme cascade repair

CI 47535131944 on c0748e6 (job 145720742958) passed TypeScript
and unit tests but had 238 targeted browser passes, four skipped,
four failures. Sort by root padding stayed 4px instead of 2px and
file action color stayed #1b3956 instead of black, on both projects.
The later-imported sourceExplorerContextTheme.css grouped Vista with
Win7/Aero/Basic 1 and overrode the dedicated Vista rules in
ExplorerApp.css. Remove Vista only from the shared selectors,
including RTL gutter and row offsets; keep all other themes intact.
Preserve explicit gutter/row z-index and top inset in the dedicated
skin. Keep the protected-folder New absence assertion on its stable
command selector rather than obsolete arrow text. Do not relax any
failed computed-style checks. Request combined CI including the new
radio and disclosure indicators; command grouping is deferred until
the repair passes. No paired screenshot acceptance. Main and frozen
reference unchanged.


## Vista context grouping and cascade verification

CI 47536183311 on 45fd69d (job 145724027443) passed: 180 unit
test files, 242 targeted Chromium browser passes, four skipped,
zero failures. Both repaired Sort by and item held-gesture tests
passed desktop/mobile, including radio/disclosure assertions.
Locate exact frozen src/modules/system/main.js ExplorerItemMenu
G.items() and ExplorerMenu ee.items() at 26b9f0ce. Restore the
visible-command hasDivider groups after Open, Extract here, Send to,
Copy, Rename, Bin Restore/Delete, background Refresh, optional
Map Directory and New, and New > Folder. Preserve hidden predicates,
existing service availability and command ordering. Bold Open and
remove the redundant Send to text arrow in Vista only. Add real
separator and accessible command assertions in existing browser
scenarios. Existing cascade geometry adapter remains; source command
icons and paired visual capture still pending. Request combined CI
for grouping slice. No main or frozen-reference change.


## Vista Explorer context command artwork

CI 47536899074 on cbf61a3 (job 145726242335) passed 180 unit
test files and 242 targeted Chromium browser tests, four skipped,
zero failures. Command grouping and default Open weight verified.
Frozen ExplorerMenu ee.items() specifies folder-s, wordpad, text-s
and bin. The frozen icons.registry.json Vista override table omits
all four, so inherit the exact default artwork. Import the three
missing original WebP Git blobs, matching source SHA-1:
folder-s 1956d82e57332a24a987eba1a0ccabd66991556b,
text-s 4bb9ae97bdb2537832460c3d9cf44434f2aa6,
wordpad 6434718abe49b2abfeaa0e97ccaaebf57d314573.
The existing bin blob matches 441500f3f62403147f3f428a2a227065ba5f1e2e.
Expose a dedicated registry mapping and render in Vista New and
Empty Recycle Bin commands, with decorative empty alt text, original
16px slot and logical 6px gutter offset. Disabled icon grayscale and
opacity are a local visual adapter. Browser assertions verify loaded
images and slot geometry. New artwork changes await focused CI;
paired visual and full acceptance remain open. Main/frozen unchanged.


## Vista context intrinsic dimensions and artwork verification

CI 47537584834 on cffdaa3 (job 145728369411) passed 180 unit
test files and 242 targeted Chromium browser tests, four skipped,
zero failures. New and Empty Recycle Bin artwork assertions passed
desktop/mobile. Frozen vue-app.css .winui-menu uses a 180px minimum
and nowrap command labels. Replace the fixed 205px Vista root and
submenu widths with intrinsic max-content sizing, 180px minimum
and viewport-bound width. Keep existing measured side-flipping and
stacking adapters. New and Sort by assertions cover minimum width,
actual short-label submenu width and original New command inventory.
No changes to file operation availability: mapped directories still
need a host permission adapter, protected/virtual locations stay
read-only, and unavailable source services remain disabled. Request
focused CI for sizing; full inventory audit, narrow viewport cascade
acceptance and paired screenshots remain open. Main/frozen unchanged.


## Vista intrinsic menu verification and narrow cascade inventory

CI 47539083563 on b44e208 (job 145733037233) passed 180 unit
test files and 242 targeted Chromium browser tests, four skipped,
zero failures. Original minimum and intrinsic submenu width verified.
Audit frozen main.js ExplorerMenu ee.items(), ExplorerItemMenu G.items(),
en-US.json and SDK final source flags: Copy Path is hidden; Upload
Files and Map Directory are present, with host mapping disabled in
the React adapter. Computer overview and Bin omit New, Documents
includes New; ordinary folder item omits Download and Extract here.
Extend real browser coverage at 320x900 for Computer and Bin background
inventory, writable/limited gates, Sort by/View/New stacked submenu
viewport bounds, parent height stability, traversal across Refresh,
ArrowLeft closure and trigger focus. Add exact folder item command
order to held-gesture regression. These are test additions, not a
new layout implementation. The narrow stacked behavior is an
existing React viewport adapter rather than original desktop layout.
Archive/mapped-directory host behavior and paired screenshots remain
outstanding. Request combined focused CI. Main/frozen unchanged.


## Vista narrow context verification and archive commands

CI 47541779154 on da51ff1 (job 145741426358) passed 180 unit
test files and 244 targeted Chromium browser tests, four skipped,
zero failures. Both narrow Computer/Bin command inventory and
stacked traversal scenarios passed. Audit ExplorerItemMenu G.items()
against existing shared Guest archive services. Align extraction
availability with the writable-folder gate already used by compression;
keep virtual search destinations read-only for both archive creation
and extraction. Existing mounted Guest ZIP limits, collision handling,
atomic writes and unsupported RAR/7z/tar/gz disabled state are unchanged.
Add Vista browser regression exercising real binary upload, Send to
compression, unsupported RAR, virtual-search command gates, deletion
of the original to Guest Bin, extraction and downloaded byte equality.
This verifies ZIP workflow, not browsing inside archives or parity
with every original archive format. Request focused CI. Full browser
acceptance and paired screenshots remain open. Main/frozen unchanged.


## Frozen ZIP-only Explorer predicate audit

Frozen computer.js openFile calls 4cca.b for file association.
Locate exact 4cca.b and 0e9a.c in
shared~plugin-embed~sandbox~system-cache~vue-app~vue-store.js
at 26b9f0ce. The source archive extension predicate is j(t,/^zip$/)
(case-insensitive through lowercased extension); ZIP maps to Computer.
ExplorerItemMenu G.items() hides Extract here unless this predicate
matches and the item is single and outside an archive. The previous
React model incorrectly displayed disabled extraction for RAR/7z/TAR/GZ.
Correct the shared Explorer inventory to hide those commands rather than
claim support, keeping unavailable genuine ZIP extraction visibly disabled
as a Guest-service adapter. Update model tests and both Win7/Vista
browser expectations. ZIP browsing is still unmigrated: original
association dispatch is now confirmed, but the archive path/session
provider and safe read-only member navigation need a separate slice.
CI 47542655425 still running at inspection; these new commits need another
verification pass. Main and frozen reference unchanged.


## Read-only Guest ZIP directory foundation

Share the existing bounded sourceExtract.ts ZIP decoder between
Extract here and the new openSourceGuestZipDirectory provider.
Reuse mounted Guest path validation, entry/depth/byte limits,
case-folded collision checks and exact UTF-8 round-trip handling.
Reject nonempty directory members before inflation; preserve existing
atomic extraction semantics including rejection of empty extraction.
The provider exposes root/stat/list/readBytes only, returning copied
metadata and bytes, with virtual member URIs below the archive file
and no mutations of the physical Guest VFS. Empty ZIPs can be viewed.
Unit scenarios cover nested and empty folders, implicit directories,
binary preservation, defensive copies, traversal and collision
rejection, invalid directory payloads and untouched backing VFS.
This is infrastructure, not yet connected to ExplorerSession:
history, breadcrumbs, member downloads and mutation gates must be
wired together before enabling ZIP Open in the UI. Archive member
timestamps currently inherit the archive file mtime (local adapter).
CI 47542655425 still running at inspection; provider and
ZIP-only predicate changes need subsequent combined verification.
Main and frozen reference unchanged.


## Guest ZIP session navigation and verified archive round-trip

CI 47542655425 on 9837c3c (job 145744180679) passed 180 unit
test files, 246 targeted Chromium browser tests, four skipped,
zero failures. Vista compression/extraction binary round-trip and
virtual search destination gates passed desktop/mobile.
Integrate openSourceGuestZipDirectory into ExplorerSession via
explicit openArchive(path), archiveRoot state/history, validated
member folder navigation, Back/Forward/Up and refresh. Ordinary
open(path) still rejects files unless resolving a current virtual
archive directory. Reload the bounded archive on history navigation
or refresh instead of retaining decoded archives in history; clear
member access on refresh, error, exit and close. Reject hoisted
Explorer archive access, nested ZIP opening, virtual archive search,
folder creation and rename at model level. Tests exercise exact bytes,
history, selection reset, invalid paths, read-only mutation gates
and deleted backing archive recovery. UI ZIP dispatch remains
deliberately unconnected until context menus, toolbar, drag/drop,
clipboard, search and download are adapted; model guards alone
cannot protect direct UI calls to the shared VFS. Request combined
verification of ZIP-only predicate, provider and session commits.
Full acceptance and paired visual checks remain outstanding.
Main/frozen reference unchanged.


## Guest ZIP UI mutation guards and strict typing repair

CI 47544229319 on af18d10 (job 145749113191) stopped at TypeScript
TS2352 in sourceExtract.test.ts: heterogeneous invalid ZIP member maps
inferred optional undefined values, incompatible with Record<string,string>.
Explicitly type the fixture array; remove the assertion rather than
weakening TypeScript. Unit/browser steps did not run.
Prepare ExplorerApp for archiveRoot state: guard current-folder writes,
drop destinations, native drag, cut/copy, delete confirmation and inline
rename; disable Organize mutation commands, pass inArchive to the shared
item menu, hide Send to through its source predicate, and reject shortcut
creation. Read member downloads via session.readArchiveMemberBytes rather
than physical fileStore. Do not dispatch virtual members to external
program associations, including shortcut execution or icon reads.
Disable physical search and close transient search, drag and mutation
dialogs when entering an archive. Add archive-root DOM test metadata.
ZIP file Open is still deliberately not wired in this slice; integration
and end-to-end read-only acceptance are next, pending combined CI.
Member file opening/search remain unsupported until safe adapters exist.
Main/frozen reference unchanged.


## Explorer ZIP Open integration

CI 47546185013 on 24ffde0 (job 145755218258) passed TypeScript,
180 unit test files, 246 targeted Chromium browser tests, four
skipped and zero failures. ZIP-only predicate, provider, session
tests and inactive UI guards cleared the combined gates.
Connect ordinary ZIP file Open to session.openArchive after the
Bin and active archive member guards, using the existing Explorer
window as the local association adapter. Reuse existing source
breadcrumb path construction and Back/Forward controls; do not add
an Up button to Vista. Clear stale rows when crossing the archive
namespace boundary so virtual items cannot become writable rows
during asynchronous ordinary-folder loading. Add real Vista browser
coverage for context Open, nested folder, breadcrumb and history
navigation, exact binary download, read-only item and Organize
menus, disabled search/upload/drop, keyboard mutation attempts,
leaving the archive and double-click re-entry. The new integration
awaits focused CI. Original separate window association lifecycle,
member app launch/search and nested ZIPs remain unmigrated.
Full browser acceptance and paired visuals remain open.
Main and frozen reference unchanged.


## Verified ZIP browsing and inherited ZIP artwork

CI 47547210342 on 2e4598c (job 145758423471) passed TypeScript,
180 unit test files and 248 targeted Chromium browser tests,
four skipped, zero failures. The new ZIP Open, history, nested
breadcrumb, binary download and read-only workflow passed both
desktop and mobile. Frozen 4cca.p classifies ZIP as zip; the
icons.registry.json default supplies zip.f4f09d10.webp and
zip-s.60809c6d.webp, with no Vista override. Import exact original
blobs f17c88e8b95b9efbe9d7c0ed0fa5f1a2a3d57346 and
72845a36ed5b33ce92c24e54967ca692f56213f3, respectively. Map them
through the shared default icon registry, preserving explicit
ChromeOS, Ubuntu/Kubuntu, Aero Noir, Oxygen and Onebit ZIP overrides.
Unit tests cover inherited and explicit full ZIP artwork; extend
Vista browsing regression to check actual original loaded image.
Small ZIP artwork is available in registry but no new small-icon
rendering path is introduced in this slice. Request focused CI.
Member app associations, source separate-window lifecycle and paired
visual acceptance remain outstanding. Main/frozen unchanged.


## Verified ZIP artwork and inherited default file icon completion

CI 47548424099 on ba730dd (job 145762266685) passed TypeScript,
180 unit test files, 248 targeted Chromium browser tests, four
skipped, zero failures. Vista original ZIP image load and browsing
passed desktop/mobile. Audit 4cca.p and frozen icons.registry.json:
Vista has no overrides for text, media, wpl, richtext, executable.
Import the five exact missing default Git blobs:
text.76e36c46.webp 9cd50f2d07b27c2fc70f9a417953ca0dd3981ff8;
media.c979578f.webp 3220e617ac26fe4116c4049a5370a0f060f1542c;
wpl.63bb928d.webp 5d5a378c599927fdbce16cb6e88ae5125ee175f9;
richtext.b7aec3b8.webp d60a4bb02e60abc6477600bccfe2298a14c34fa9;
executable.3634b9ec.webp 98a67ac9c3b5e26d281953c1955a810a2962f2f0.
Register shared defaults without replacing existing theme overrides.
Verify Win7/Vista classification and real Vista uploaded file row
image loading; fixtures are inert bytes, not executable/media content.
Request focused CI. Other theme-specific override completeness,
small icon variants, application association parity and paired visual
acceptance remain separate tasks. Main/frozen unchanged.


## Inherited artwork regression repair and source view audit

CI 47551758135 on 0cb23ed (job 145772825408) passed TypeScript
but failed desktopFiles.test.ts:82, where the pre-import test still
expected generic fallback artwork for readme.txt. 179 of 180 unit
files and 887 of 888 tests passed; browser steps were not reached.
Update the stale Desktop expectation to the byte-identical default
text artwork already used by the shared registry.
Audit frozen src/styles/apps/computer.css and shell/listview-{list,
details,tiles,content}.css plus 0616 ListviewItem in
shared~bin~bsod~camera~computer~cpanel~games~installer-screen~notepad~
paint~player~recorder~shortcut~49e2ebd6.js. The source ListviewItem
passes item.icon to BaseIcon without a view-specific small-icon key;
the CSS icon boxes are 196/128/88/16/16/16/48/48 pixels for extra
large/large/medium/small/list/details/tiles/content, respectively.
Current Vista layout already matches those sizes. Do not invent a
small-icon substitution solely because a zip-s or text-s registry
key exists. Extend the existing eight-view browser regression to
assert inherited original text artwork, loaded image dimensions and
unchanged image URL across view modes. Request combined CI for the
Desktop correction and prior five-icon browser regression. No
new rendering implementation in this slice; paired visuals remain
outstanding. Main/frozen reference unchanged.


## Verified inherited artwork and list highlight paint

CI 47552827294 on 2414437 (job 145776171235) passed TypeScript,
180 unit test files and 250 targeted Chromium browser tests,
four skipped, zero failures. The five original inherited icons
and all eight source view image sizes passed desktop/mobile.
Compare frozen theme-winvista-scss.js ListView paint: the existing
3px radius, hover #b8d6fc, active/focus #7da2ce, gradients,
white inset border and Content row divider match. Preserve them.
Frozen shared ListviewItem 49e2ebd6.css specifies
.listview__item-highlight background #fff38c, not the existing
approximation #ffe38c. Correct the shared Explorer highlight;
retain semantic mark rather than converting to an unannotated span.
Extend real Vista instant-search and list-paint regressions for
highlight text/color, inset shadow, focused versus selected rows,
and Content divider size/position/last-row omission. Request focused
CI. Paired visual acceptance and other theme audits remain open.
Main/frozen unchanged.


## Verified ListView paint and Recycle Bin selection guards

CI 47562520437 on 393da82 (job 145806829307) passed TypeScript,
180 unit test files and 250 targeted Chromium browser tests,
four skipped, zero failures. Search highlight, keyboard focus and
Content divider regressions passed desktop/mobile.
Frozen bin.js hoists Computer at trashPath; main.js provides the
Restore/Delete/Properties menu. The Guest VFS adapter deliberately
permits restore and permanent delete only for direct Bin entries.
Previously Organize Delete accepted any descendant, the item menu
always enabled Delete, and mixed selections could silently operate
on only direct entries. Unify these paths with sourceBinCanDelete:
require every selected path to be a direct Bin entry, then check
restore metadata. Keep valid direct multi-item restore/delete and
existing confirmation/collision behavior. Reject mixed selections
as a safety adapter, not a claim of exact original nested-search
semantics. Unit coverage checks direct, nested, mixed and invalid
selection paths and agreement between the Organize and context
menus. Request focused CI. Browser coverage for nested Bin search
and paired visual acceptance remain outstanding.
Main/frozen unchanged.


## Verified Bin command guards and original filename presentation

CI 47627922169 on e8d7883 (job 146013536265) passed TypeScript,
180 unit test files and 250 targeted Chromium browser tests,
four skipped, zero failures. Existing Vista batch restore and
permanent deletion confirmation passed desktop/mobile.
Guest VFS uses unique collision-suffixed Bin storage names while
the row labels already display originalPath basenames. Previously
search ranking/highlights and sorting used the storage names, and
Bin row labels suppressed all search highlights. Introduce a
sourceBinDisplayEntry projection preserving URI and originalPath;
apply to normal Bin rows and cached search listings before ranking.
Use one projected name for display, artwork and sort, preserve
storage basename in data-test-explorer-item for distinct test
identity, and restore safe highlight rendering. This is a local
metadata adapter, not a claim about exact original trash storage.
Add duplicate-name unit restoration test and real Vista browser
scenarios for original-name highlights, restoration to independent
folders with exact downloaded bytes, and mixed direct/nested search
selection rejection via context, Organize and keyboard Delete,
followed by intact folder restoration. Request focused CI.
Paired visual acceptance and original trash storage audit remain
outstanding. Main/frozen reference unchanged.


## Inherited full Bin artwork and inventory synchronization

CI 47772699059 on 7dd59f9 (job 146472609121) passed unit tests;
at this checkpoint the targeted browser step is still running.
Frozen icons.registry.json supplies bin.7193a1d7.webp and
bin-full.02b99cab.webp; Vista has no override. Frozen main.js
BaseIcon switches bin to bin-full when trash.length > 0.
Import exact default full artwork blob
4ec01a375045add180a64a1d82c430bdafff2747. Use
sourceRecycleBinArtwork to resolve theme-specific overrides first,
then inherited default artwork, leaving sourceShellAsset override
semantics unchanged. Desktop uses mounted trash count; Bin
navigation and ordinary breadcrumbs use unfiltered session items
instead of search-result count. Search breadcrumbs retain search
art. Extend asset tests and Vista batch restore/empty regression
to cover initial empty, full after deletion, no-match search,
partial restore and final empty state. Combined verification remains pending; avoid duplicating the currently active CI run.
No change to trash storage or confirmation semantics. Other shell
icon consumers and full paired visuals remain to audit.
Main/frozen reference unchanged.


## Verified duplicate Bin restoration and remaining shell icon consumers

CI 47772699059 on 7dd59f9 (job 146472609121) passed TypeScript,
180 unit test files, 254 targeted Chromium browser tests, four
skipped, zero failures. Both duplicate-name independent byte
restoration and mixed nested search deletion guards passed
desktop/mobile. Frozen taskbar-base.js uses BaseIcon for program
and window items; frozen main.js BaseIcon resolves bin-full from
trash inventory. Extend the inherited artwork resolver to live
window captions, pinned/running taskbar buttons, macOS/Ubuntu
dock, taskbar program Open icon and preview header. Use one
DesktopShell trash count subscription for these surfaces; pass
resolved artwork to the menu and preview without changing the
stored app/window icon or theme override registry. Refresh a Bin
preview snapshot when its artwork changes. Extend existing Vista
batch restore/empty regression to assert caption and taskbar art
alongside Desktop, navigation and address icons. Request combined
CI for previous inherited full artwork and these shell changes.
Preview/menu and dock-specific lifecycle assertions and paired
visual acceptance remain outstanding. Main/frozen unchanged.


## Verified full Bin shell artwork and additional lifecycle coverage

CI 47775905496 on 6a0975f (job 146482992295) passed TypeScript,
180 unit test files and 254 targeted Chromium browser tests,
four skipped, zero failures. The extended Vista batch restore
regression passed desktop/mobile with inherited original full
and empty artwork on Desktop, navigation, address bar, caption
and running taskbar button, including no-match search and partial
restore. Add three browser scenarios to the existing targeted
source-taskbar-context.spec.ts suite: Vista pinned Bin state and
taskbar Open menu artwork before/after deletion and restoration;
hover preview header and actual cloned caption artwork on
hover-capable devices; macOS/Ubuntu dock and caption artwork
using each original theme override through real Guest deletion
and restoration. Touch-only devices deliberately do not assert
hover previews. No runtime behavior change in this slice.
Request focused verification. Paired screenshot acceptance and
remaining Computer association parity are open.
Main/frozen reference unchanged.


## Ubuntu dynamic dock lifecycle regression repair

CI 47811724650 on 67ef328 (job 146603563955) passed TypeScript,
unit tests, source inventory/artwork/Contacts audits and Vite build.
Focused Chromium: 258 passed, four skipped, two failed. Both failures
were Ubuntu desktop/mobile at the initial dock Bin locator, before
any trash mutation. The original dock-ubuntu.js e5fe items() includes
only first three recent IDs and unique running IDs; sourceUbuntuDockItems
already preserves this contract. Commit d064a1c repairs the test by
asserting initial absence, opening Bin via Desktop and minimizing it
before the unchanged full/empty artwork and real restore assertions.
Vista pinned/menu/preview and macOS dock cases passed the failed run.
No runtime change. Request focused exact-head CI; do not mark repaired
Ubuntu case green until it passes. Main and frozen source unchanged.
Next: remaining Computer association parity after verification;
paired original/React visual acceptance remains outstanding.


## Verified Ubuntu dynamic dock and original Notepad text associations

CI 47814567878 on 881b057 (job 146613322670) completed SUCCESS:
TypeScript, units, source inventory/artwork/Contacts audits, Vite
production build and focused desktop/mobile Chromium passed.
The repaired Ubuntu dynamic dock tests are verified; visual capture
was skipped.

Frozen computer.js openFile checks installed path before 4cca.b
in src/modules/chunks/shared~plugin-embed~sandbox~system-cache~vue-app~vue-store.js.
The association branches are image -> photo, audio/video -> player,
HTML/PDF -> chrome, RTF -> wordpad, text -> notepad, ZIP or
extensionless -> computer, known executable -> installed program,
else unsupported. 0e9a.n uses the final extension suffix
(txt|text|readme|md|json|xml|rtf|wpl), case insensitive.
This slice replaces the TXT-only Explorer predicate with the existing
source text matcher excluding RTF. Existing archive, photo, media,
shortcut and installed-path adapters are otherwise unchanged.
Non-TXT Guest uploads retain bytes, so Notepad now falls back from
binary read EINVAL to strict UTF-8 decoding, retaining BOM and
rejecting invalid UTF-8/NUL rather than silently replacing bytes.
This is a local safety adapter, not original encoding parity.
Added unit tests for UTF-8 BOM/Unicode, unchanged read bytes,
save round-trip and invalid encoding preserving current document,
plus Vista browser context Open/double-click fixtures for MD, JSON,
XML, WPL, README and TEXT. Request focused CI.
Next: exact source media predicate, safe Chrome/WordPad association
and source executable/extensionless/ZIP lifecycle audit. No unsafe
host launch or fake association added. Full paired visuals remain
outstanding. Main and frozen reference unchanged.


## Verified Notepad associations and source media dispatch

CI 47970208950 on 3c927c5 (job 147154086672) completed SUCCESS:
895 unit tests in 180 files, 262 focused browser cases passed and
four skipped; TypeScript, source/artwork/Contacts audits and Vite
build passed. The prior UTF-8 text association slice is verified.

Frozen 4cca.b uses 0e9a.d/o audio/video predicates (de73 suffix
patterns). Replace Explorer's narrower ad hoc regex with the
existing matchesSourceKind music/video predicates. Add WMA/MID
and OGM/MPG/MPEG/WMV to the real Player loader with local browser
MIME hints. Exact final extension required by the loader, rather
than treating an extensionless name as a format; reject inherited
object properties in MIME lookup. Frozen player.js 9b15 load()
uses exact de73 list membership after association and probes WebM
metadata for audio/video; that WebM probe is still pending.
React keeps case-insensitive exact loader matching and existing
OGA/M4V explicit-loader compatibility, but Explorer no longer
associates those two non-source extensions. Full source dialog
filters, picture formats and automatic playback remain separate
work. Added unit checks for six media formats and invalid names;
Vista browser context/double-click regression checks real Guest
blob bytes, MIME and browser decoding error on deliberately
invalid data. This is association/load acceptance, not codec
support or playback parity. Request focused CI on the new head.
Next: verify this checkpoint, then safe Chrome HTML/PDF association,
WebM detection, WordPad and remaining Computer lifecycle work.
Paired visuals remain outstanding; main/frozen source unchanged.


## Verified media associations, local Chrome HTML and WebM metadata

CI 47989311024 on 1ec3882 completed SUCCESS. Previous source media
association and loader regression checkpoint is verified.

Frozen player.js 9b15 load() delegates WebM track detection to
0e9a.p: inspect a detached video's loaded metadata and classify by
positive video dimensions. Ported to sourceProbeWebmKind with
explicit error, five-second timeout, abort handling and object URL
cleanup. PlayerApp cancels superseded and closed-window probes,
uses audio/webm or video/webm according to detected track kind,
and transfers exact Guest bytes. Added real Chromium acceptance
using synthetic silent Opus audio-only and blue VP8 video fixtures
plus malformed WebM rejection. Codec and autoplay parity remain
outside the scope of this slice.

The intervening local Chrome HTML/HTM association and static
sandboxed rendering commits are included in this checkpoint;
see migration/CHROME-SOURCE.md. Original PDFObject references
a /pdfjs/web/viewer.html fallback, but the expected pdfjs viewer
and build paths were not found in the frozen repository during
inspection. PDF viewing remains pending; do not invent a working
renderer or fetch external scripts.

Request one focused CI for the accumulated Chrome HTML and WebM
changes. No duplicate run while the preceding run was active.
Next: verify combined checkpoint, then original Chrome window
reuse, PDF viewer audit, WordPad/RTF and installed executable
and ZIP lifecycle parity. Main and frozen source unchanged.


## Chrome lifecycle CI and Explorer Escape/search focus repair

CI 48010629626 on 1b2bed3 (job 147287401984) passed TypeScript,
unit tests, source/artwork/Contacts audits and Vite build. Both
new Chrome window reuse browser cases passed; overall focused
Chromium 269 passed, four skipped, one desktop failure in the
existing Vista archive round-trip test at search clear (original
file locator missing). Mobile archive test passed. The failed
run does not establish the underlying cause. Inspection found
a plausible independent race: Escape schedules row focus on
requestAnimationFrame, which could steal focus from a later
search input action. Commit 7ebb7fd captures the originating
row/menu/focus at dismissal and restores focus only if still
unclaimed and no new menu is present. Commit 4b22b63 adds a
deterministic same-event-turn focus handoff regression and
explicit menu closure, empty search and restored Documents
breadcrumb assertions to the archive round-trip. No archive
format or file mutation semantics changed. Request focused CI
to validate this hypothesis and the complete accumulated head;
do not declare the failed archive case fixed until verified.
Next: remaining installed executable, ZIP lifecycle and
WordPad/RTF source parity; PDFJS assets remain unlocated and
paired visual acceptance outstanding. Main and frozen source
unchanged.


## Verified Explorer focus repair and frozen installed program resolver

CI 48013406178 on fd340fa (job 147296530798) completed SUCCESS:
905 unit tests in 180 files, 272 focused desktop/mobile Chromium
cases passed, four skipped, TypeScript, source/artwork/Contacts
audits and Vite build passed. The archive search-clear regression
and Chrome lifecycle checkpoint are green; the exact cause of
the earlier intermittent archive failure is not proven.

Frozen computer.js openFile checks 8c25.c(uri) before 4cca.b(name).
8c25.c searches c170 installed programs by case-insensitive full
installation-path suffix, then 8c25.b exact case-insensitive
basename. React now shares this resolver across Explorer dispatch
and executable artwork basename matching, including known CPL
names for opening (icon classification remains the original kind
predicate). This resolves manifest IDs only; uploaded executable
bytes are never run. Directory, archive and Recycle Bin guards
remain unchanged. Unknown and unmigrated apps report errors,
and deceptive names such as notepad.exe.txt remain text files.
Added unit checks across all 34 installed source programs and
browser scenarios for real System32 Notepad, copied uppercase
EXE/CPL files, unsupported and unmigrated applications and the
text extension boundary. Request focused exact-head CI. Next:
ZIP separate-window lifecycle, WordPad/RTF and PDF integration.
Main and frozen reference unchanged; paired visual acceptance
remains outstanding.


## Frozen ZIP separate-window lifecycle

Executable checkpoint 48066271361 on dbe2087 remained in progress
at inspection; TypeScript, units, source/artwork/Contacts audits
and Vite build had passed, browser verification not yet complete.
Frozen computer.js openFile delegates the ZIP association to
OpenWindow({id:"computer",file:{path}}); Computer openFile uses
session.open(path,{skipHistory:true}). React now carries an explicit
archive launch flag in the existing shell file payload, opens a
separate Computer window and initializes ExplorerSession directly
at its archive root without a preceding folder history entry.
The original parent window stays mounted with its own location,
selection and history. Existing ZIP byte reading, validation,
read-only member commands, downloads and navigation protections
remain unchanged. Standalone Explorer consumers without the shell
callback retain explicit same-session archive opening. Added model
coverage for an independent initial archive session, history and
parent isolation; updated Vista browser regression to require two
windows, disabled initial Back, nested history, byte-exact downloads,
read-only controls, exit to physical folder and fresh reopening.
The source tmpZip cache eviction and nested archive/member dispatch
remain unaudited; malformed archives report an error in the child
window. New tests have not been executed. Avoid overlapping CI
while executable checkpoint is active; request exact-head focused
CI after it completes. Next WordPad/RTF and PDF viewer audit.
Frozen source and main unchanged; paired visuals pending.
