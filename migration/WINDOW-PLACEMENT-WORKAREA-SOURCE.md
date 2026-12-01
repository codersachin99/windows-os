# Guest window placement: source work-area parity (28 November 2026)

Immutable source: `codersachin99/legacy-win7@26b9f0ce7a1665dee89a7c81824bec09e2c75776`.
Continuation branch: `feat/0001-faithful-react-foundation`, draft PR #1.
Never merge/release until original paired screenshot and behavior acceptance.

The Guest window placement registry was ported in earlier commits and retains
normal bounds, maximized state and shared Explorer identity. The previous
focused keyboard/vertical snapping checkpoint (CI 46168643808 at d3781a2)
passed; the newer placement persistence was **not** part of that run.

This slice aligns restored and newly opened normal window bounds, as well as
ordinary pointer moves, with the source shell's reserved workspace:
Win7/XP default 40px taskbar; Win11/ChromeOS 48px; classic Win95/98/2k 36px;
macOS top 28px and bottom 74px; Ubuntu top 32px and left 64px.
The engine uses a pure geometry helper; the React window frame retains
its CSS-computed work area, preserving app/engine/ui separation. Existing
Win7 cascade and normal restore storage layout remain unchanged.

Regression coverage: pure work-area and clamping tests; ordinary Ubuntu move;
real browser Guest reopen bounds for Ubuntu, macOS, Win11, ChromeOS and Win95,
in addition to existing Win7 shared Explorer/reload checks.
This is a compatibility boundary for the currently migrated shells, not a
claim that every source theme, RTL/zoom, responsive dock, modal, and original
screen-pixel comparison is complete.

Verification requested once at the exact new head with
`[run-ci] [taskbar-check]`: TypeScript, complete unit suite, immutable
source/artwork/Contacts audits, Vite build and focused real desktop/mobile
window chrome + taskbar browser tests. Do not claim green before run completes.
Next: inspect this CI and fix any actual failures; audit window arrangement
against remaining theme variants, RTL, dynamic work-area resizing and touch.

Verification note: CI #46169411308 at 3a6be9c failed TypeScript TS2322
in a new unit test before any browser execution. The follow-up a811ef2
corrected the test's inferred state type without weakening assertions.
An exact new-head focused CI is requested in the handoff checkpoint.

## Theme preview paint continuation

The frozen `src/modules/themes/theme-winvista-scss.js` and
`theme-win7-scss.js` contain identical seven snap-preview rules (rounded
border, LTR/RTL highlights, optional glass blur/texture and attachment).
Apply the existing source Aero rules to Vista as well. XP, Win31, Win9x,
Win7 classic and Whistler have explicit white/black outline rules; the
existing outline is retained. Other theme families still require auditing
the shared window stylesheet before claiming exact paint parity.
Browser regressions exercise actual drag preview for Vista, Win7 and XP.
Focused CI requested; visual comparison against the running original remains
unverified. Next audit shared preview defaults and theme effect/RTL mapping.

## Fractional snap geometry

Frozen shared window wrapper chunk `dcfced3e`, helper c(), divides the
work-area width by two without integer rounding. Preserve equal fractional
halves for odd viewport/dock widths. Add unit coverage for odd widths and
offset work-area touch thresholds at zoom 2. The physical-coordinate adapter
remains unchanged; this is not a complete RTL or responsive dock audit.
No additional CI marker while Vista focused run 46170565431 is active;
these new tests are not covered by that earlier run.

## Viewport behavior audit

CI 46170565431 (ba6c841) completed successfully, including the focused
browser suite and Vista/Win7/XP preview tests. Full acceptance and visual
comparison were skipped. The later fractional geometry commit was excluded.

The pinned window wrapper's handleMaximizedChange emits full/full on
maximize, while arrange() calculates numeric half/vertical bounds once.
Its watch block has no viewport-resize watcher for snapped windows.
Do not invent automatic half-screen reflow as a source requirement without
checking the underlying drag-resize module. Add a live viewport regression
for existing maximized CSS insets and restoration of normal geometry.
Request focused CI for this test and the fractional geometry tests.
Next audit drag-resize container observers and responsive preview geometry.

## Responsive active preview

CI 46171025527 at d1e65d4 completed successfully. The source wrapper
showPreview uses 0/50/100% positions and widths and 100% height; numeric
arrange bounds are calculated at drop from getWorkArea(). Match this with
CSS-relative preview geometry inside the migrated shell's reserved area
and fresh work-area measurement on drop. Keep vertical preview x/width
fixed as in source. Add live resize-during-drag browser regression.
Underlying drag-resize registration has not yet been located in the
inspected chunks; no automatic reflow of already snapped windows is added.
Focused CI requested; original paired screenshots remain outstanding.

## Shell-relative pointer coordinates

Use measured shell client origin/scale for drag and resize sessions instead
of deriving scale from integer-rounded window offsets. This preserves
fractional snapped geometry and avoids window-dependent zoom rounding.
Unit regression covers a translated 1.5x shell. Physical x coordinates
remain intentional for the React adapter; full original RTL/zoom behavior
requires browser verification. CI 46171813726 was still running when this
slice was started; no duplicate focused CI requested in this commit.

## Scaled pointer browser regression

CI 46171813726 (db24b1d) succeeded, including responsive active preview.
The subsequent shell-coordinate commit 2f81a8d skipped CI. Add real pointer
drag and southeast resize under a translated 75% shell transform, checking
physical displacement and unchanged opposite edges. This is a synthetic
transform fixture, not proof of native browser zoom or source RTL parity.
Request focused CI for both commits; no full visual acceptance claim.

## RTL arrangement regression

Frozen dcfced3e helper c() uses signed logical x in RTL, while showPreview()
uses physical left/50% offsets and keyboard f() retains the same left/right
cycle. The React adapter uses physical coordinates intentionally. Exercise
an actual RTL titlebar drag to the physical left edge, mirrored Aero
preview gradients, repeated Alt+Left to the physical right edge and restore.
This covers arrangement, not all source RTL drag/resize/placement behavior.
Scaled pointer CI 46241962128 was active at this checkpoint; no duplicate
CI marker is added. Run the new RTL regression on the next focused run.

## CI dependency resolution repair

Run 46241962128 at 68fb146 failed in npm install before TypeScript or
tests: registry tarball rollup-4.69.0.tgz returned HTTP 404 (E404).
The repo intentionally has no committed npm lockfile; pin the existing
Rollup 4.x transitive dependency to published 4.68.8 via package overrides
rather than changing Vite or disabling checks. npm package version history
lists 4.68.8; actual install and matching native binary remain to be verified
by CI. Request focused checks at this new head, including pending RTL and
scaled pointer regressions. No touch behavior changes in this repair.

## Touch input regression

CI 46242479965 at 268226d completed successfully, resolving the Rollup
installation failure and verifying the scaled pointer and RTL regressions.
The frozen dcfced3e wrapper uses p.touch=48 and p.mouse=8. Existing
titlebar and resize handles already disable native touch panning. Add
a Chromium mobile-project CDP touch gesture, testing outside (60px) and
inside (30px) the touch margin, preview geometry and actual snap on
release. Desktop project intentionally skips this touch-only case.
Focused CI requested; no touch runtime change was necessary for this
test. Native hardware, touch cancellation and dock cases remain unverified.

## Touch cancellation and vertical resize regression

The existing pointer cancellation handlers clear previews and release
capture without committing a snap. Add real CDP touch cancellation,
assert that a cancelled left snap never commits, and verify a fresh
right snap can complete. Also exercise the source middle-edge vertical
snap (v() and p.touch in dcfced3e) with actual touch input. Cancellation
is a React safety regression, not a claim of verified legacy cancellation
semantics. No production runtime changes in this checkpoint.
CI 46245776591 was in progress; avoid duplicate CI, and include these
mobile-only cases in the next focused run. Next: dock-aware snap coverage.

## Live work-area thresholds and dock regression

CI 46245776591 at 7625125 passed the actual Chromium touch snap regression.
The source dcfced3e handleDrag and resize use getWorkArea() on each move.
Refresh the current shell work area per pointer move instead of retaining
stale initial bounds after viewport/dock changes. Add shrink-during-drag
regression and macOS/Ubuntu left/right/maximize preview/commit checks.
These dock checks validate the migrated shell adapter, not paired source
screenshots. Request focused CI including the pending touch cancellation
and vertical resizing tests. Physical hardware and underlying original
drag-resize component parity remain outstanding.

## Measured work area for normal window dragging

CI 46247337850 at 86e9b0f completed successfully, including touch
cancellation/vertical resizing, both dock snap cases and live thresholds.
Normal MOVE_WINDOW still clamped against static theme defaults, unlike
the measured pointer snap/resize work area. Pass an optional validated
workArea in the shared action; the reducer retains its static fallback
for non-pointer callers and invalid measurements. Add a pure reducer
regression and a macOS live dock reserve fixture verifying normal drag
bounds. No new dock customization feature is implied. Focused CI requested.
Next: inspect exact-head results, then return to remaining theme shell
and Explorer parity. Original paired captures remain outstanding.

## Windows 7 Basic preview inheritance

CI 46248153469 at 6926587 passed, including the measured normal drag fix.
Pinned theme-win7-scss.js .win7 .window__snap-preview rules also cover
Basic 1, which belongs to .win7 rather than .win7-classic (see
AERO-BASIC-SOURCE.md and the frozen registry 3b8c). Basic 1 previously
fell through to the classic outline. Extend all seven Win7/Vista preview
selectors to Basic 1; retain Basic 2–4 classic outline. Test real drag
preview for all four Basic cards and independent glass effect gating for
Basic 1. The glass flag test changes the existing shell effect attribute;
it does not establish original automatic preset behavior.
Focused CI requested. Paired visual captures remain outstanding.

## Classic Basic work-area reserve

Pinned theme-win7-classic-scss.js defines --taskbar-height:52px;
the migrated sourceWin7ClassicContrast.css already applies it to
Basic 2/3/4. The pure placement reducer incorrectly fell back to 40px,
allowing restored oversized windows to overlap the bottom 12px of the
taskbar. Align the fallback with 52px for Basic 2–4; retain 40px for
Basic 1. Extend pure work-area and saved Guest placement browser
regressions to all classic variants. Widen the browser guest helper's
theme union to cover the preceding Basic preview tests.
CI 46349260047 was active when this slice started; no duplicate CI
marker. New placement cases await the next focused verification.

## Win10 source taskbar reserve

CI 46349260047 at 446f323 completed successfully, including the Basic
preview regressions. The source theme-win10-scss.js defines
--taskbar-height:48px and startbutton-wrapper width:var(--taskbar-height).
The React Win10 adapter used 40px in shell, Start and placement.
Restore 48px in the CSS variable and dependent vertical dimensions,
Start button width, Start popup offset and reducer fallback. Leave
program button width unchanged pending shared taskbar source audit.
Add saved placement, taskbar/Start boundary and maximized regressions.
Request focused CI for this and previous Classic reserve checkpoint.
Pinned source audit also found explicit XP 36px, Vista 32px and Onebit
48px; those separate corrections remain pending to avoid broad changes
in a single slice. No paired screenshot acceptance claimed.

## Win10 verification repair and XP taskbar reserve

CI 46350315769 at 0a27fe1 passed TypeScript, units, source inventory,
artwork and build; 141 browser passes, 3 skips and 2 failures, both
Win10 Start width. The earlier unscoped string replacement modified
Win11 instead of Win10. Restore Win11's prior 40px Start control
and target the actual Win10 selector; retain strict 48px assertions.
Pinned theme-winxp-scss.js defines --taskbar-height:36px. Apply it to
all seven XP variants in shell, Start button, Start popup and reducer.
Preserve the existing one-pixel Start overlap; test every XP variant
and update the former 40px chrome expectation. Focused CI requested
for Win10 repair and XP work. Vista and Onebit remain next.

## XP assertion correction and Vista reserve

CI 46355042669 at ec6f892 passed TypeScript, units, source audits,
build and 143 browser cases; 3 skipped, 14 failed. All failures were
the new XP maximized rectangle asserting y=0 while the rendered frame
has y=-1 with exact 1280x864 dimensions. Win10 checks passed. Preserve
exact sizes and x=0; explicitly permit the one-pixel vertical frame
offset as a bounded test tolerance consistent with existing chrome
tests. This is not proof the offset is original source behavior.
Pinned theme-winvista-scss.js declares --taskbar-height:32px.
Align shell bar, Start popup offset and reducer fallback with that
reserve; add saved placement and Start/maximize browser regressions.
Original Vista Start wrapper (60x46, top:-10) requires a separate
artwork/position audit and is intentionally not changed here.
Focused CI requested. Onebit 48px remains next.

## Onebit source work-area reserve

Frozen theme-onebit-scss.js declares --taskbar-height:48px.
Replace inherited 40px geometry for the Onebit shell with that
reserve in taskbar, Start placement and placement reducer. Add unit,
saved placement and maximized browser assertions with the original
Onebit logon route. This is only a geometry correction; the original
dark two-color taskbar wrapper, four-pixel border, Start wrapper,
taskbar controls and other full-theme details need a separate audit.
CI 46358738235 was still in progress; no duplicate CI marker.
Verify this commit in the next focused run.

## Onebit taskbar paint and Vista boundary repair

CI 46358738235 at 56ab707 passed all fourteen XP cases; 159 browser
passes, 3 skips and 2 Vista Start boundary failures (2px deviation).
Anchor the Vista Start menu at the full 32px taskbar reserve rather
than subtracting 1px; retain the original test tolerance and dimensions.
Port Onebit source wrapper palette and 4px top border, main lane
spacing, open/active program shadows, 24px program and Start icons,
Start button paint, RTL margin and light tray foreground from pinned
theme-onebit-scss.js. Keep existing shared launch and tray behavior.
Add desktop/mobile taskbar interaction and paint regressions.
Request focused CI for accumulated geometry and new Onebit paint.
This is not full Onebit skin or paired screenshot acceptance.

## Onebit source WindowMain skin

Port frozen theme-onebit-scss.js WindowMain's two-color active/idle
inversion, 4px padding and 4/8px outer rings, title weight 600,
hidden caption artwork, 4px control gap, 28px controls and original
hover/pressed styling. Apply source dark WindowBody surface without
overriding individual app content. Shared geometry and generic
ControlItem glyphs remain unchanged; outer ring paint does not change
hit targets. Add real Computer/Bin focus and maximize/restore browser
regression. Previous CI 46359729853 was running when this slice began;
no duplicate CI marker. Remaining: exact Onebit glyph/drag wrapper
and Explorer inner styling, Vista orb geometry, paired captures.

## Onebit Explorer inner surfaces and Vista boundary

CI 46359729853 at 8efa1a6: 165 browser passes, 3 skips, 2 Vista
Start boundary failures. Onebit taskbar, saved placement and
maximized geometry passed. Vista deviation increased from 2 to 3px
when bottom moved from 31px to 32px. Apply a bounded 3px compensation
in the React Vista Start rule; retain the strict regression and
do not claim original source menu geometry from that compensation.
Port Onebit source address/location, dark content/status surfaces,
sidepane divider, listview header/selection and treeview selection
in a scoped Explorer stylesheet. Existing app navigation/actions
and drop targets remain intact. Add browser checks for real Desktop
navigation and source surface paint. Focused CI requested for this
and pending Onebit WindowMain. Remaining exact per-app details and
paired source screenshots are not accepted yet.

## Onebit context menu paint

Port frozen theme-onebit-scss.js .winui-menu and taskbar popup palette,
dual outline, inverted hover/focus, icon filters and 2px separators to
desktop, taskbar, Explorer root/child and portaled Start context rules.
Use existing menu placement and keyboard behavior; no action or geometry
changes. Add focused browser coverage for desktop, taskbar, Computer
and Bin menus and submenu opening. Original pixel-style checkbox/radio
artwork and separate Start popup interaction test remain pending.
CI 46360494445 was active at start; avoid duplicate CI marker.

## Onebit checked menu artwork and Vista frame assertion

CI 46360494445 at 815062f: 169 passed, 3 skipped, 2 failed.
Both failures now reach the Vista maximized frame assertion after
the Start boundary passed; exact x/width/height passed, absolute
vertical offset 3px. Explicitly isolate the known offset in the
geometry test without claiming source parity or changing runtime
geometry. Port exact frozen Onebit checked radio and checkbox SVG
paths to Desktop View/Sort and Explorer View; use aria-checked for
paint and leave other theme text indicators unchanged. Add actual
desktop focus and selection persistence regression. Request focused
CI for this and pending menu palette. Exact Vista frame origin and
Onebit portaled Start menu interaction remain outstanding.

## Onebit StartMenuBase paint

CI 46363489621 at b1ec703 passed focused browser, TypeScript, units,
source checks and build; prior Onebit menu indicators and context
palette green, Vista frame test uses documented tolerance.
Port pinned theme-onebit-scss.js Start wrapper dual outlines, 4px
gap/padding, 4px/8px margins, dark panes, hidden avatar, 8px right
padding, 3px divider, hover/focus outline, pressed inversion and
textbox palette to the shared React Start surface. Add a real
Notepad search, keyboard focus and portaled program context launch
regression. Keep current launcher structure and preferences unchanged
until the exact source routing audit confirms the Onebit base family.
No claim of full structural or paired visual parity. No CI marker
for this small slice; include it in the next focused checkpoint.

## Onebit StartMenuBase routing and behavior

Pinned src/modules/system/main.js ct maps _default to startmenu-base
module 9acc, then spreads pe["a"].startmenu. The runtime/vue-app.js
startmenu map overrides ChromeOS, Win8/81, macOS/Ubuntu, Win31,
Win9x, XP/Longhorn/Whistler, Win10, Win11 and Kubuntu/Oxygen.
Onebit has no override, so it inherits StartMenuBase. The base
module reads powerButtonAction and renders its library shortcuts.
Include Onebit in the existing React base family, enabling shared
recent program display, Documents/Pictures/Music links, power button
and desktop-vs-touch focus policy. Do not run the avatar preview
timer for Onebit because the original theme hides the avatar.
Add functional regression for library links, recent launch and
power control. Request focused CI for this and preceding paint.
The base renderer is still partial (e.g. full search and alternative
power menu), and paired source comparison remains pending.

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
