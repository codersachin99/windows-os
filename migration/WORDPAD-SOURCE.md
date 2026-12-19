# WordPad — frozen source document foundation

## Source evidence

Frozen `codersachin99/legacy-win7@26b9f0ce/src/modules/apps/wordpad.js`,
webpack main module `42b0`, around lines 24660–24870. Original
`tiptap-editor` emits `editor.getHTML()` (around line 23922).
The main component saves this string directly using the original
virtual filesystem write method, including when the filename ends
in .rtf. There is no standard RTF serializer in this save path.

| Original contract | React status |
| --- | --- |
| Document, null path and content | Initial document constants |
| Rich Text Format (*.rtf), Text Documents (*.txt) | Original labels/order |
| openFile delegates open, filename and path update after successful read | Document read adapter |
| clean clears content without resetting path | Pure source model helper only |
| Tiptap editor and rich formatting ribbon | Pending |
| Save/Save As, image and datetime dialogs | Pending |
| Standard RTF import/export | Not supported in current adapter |

## Safety and verification boundary

The foundation reads actual Guest bytes as strict UTF-8, preserves
BOM and legacy markup verbatim, rejects NUL and oversized (8 MiB)
documents, and detects genuine RTF headers before decoding. Genuine
RTF, including ANSI-encoded RTF, is rejected without altering the
file rather than falsely claiming RTF support. Raw markup is opaque:
it is not yet rendered or editable. Future editor work must parse
and sanitize imported markup and implement the source formatting
controls before enabling WordPad in the app registry or routing RTF
from Explorer. The observed clean() path retention is recorded, not
exposed as an unsafe overwrite action.

Unit tests cover original initial state, clean semantics, UTF-8
legacy HTML in .rtf/.txt, plain text, malformed/binary input, size
limit and non-destructive true RTF rejection. No runtime app or
association is registered by this slice. Tests are pending CI.


## Rich-text import/serialization foundation and combined verification

CI 48066271361 on dbe2087 (job 147477005763) completed SUCCESS.
The installed EXE/CPL association checkpoint is verified.

Frozen WordPad uses Tiptap text styles, paragraph alignment/spacing,
custom orderedList with wordpad__editor-list class and list-style-type,
and rich inline marks. The new markup adapter reconstructs a separate
allowlisted tree from an inert template; it preserves safe inline and
paragraph formatting, supported lists and text, but removes executable
elements, foreign namespaces, resource-bearing elements and attributes,
arbitrary CSS, and unknown controls. An omission flag records unsupported
content, which must be surfaced before future overwrite actions. Plain
text has a separate escaped paragraph conversion. This is a subset of
source markup, not full Tiptap schema or image/link support. No live
editor, save workflow or application registration yet.
Added unit tests for formatting constraints and a Chromium test of the
actual adapter via the Vite development module, safe formatting and
idempotence, hostile markup, plain text escaping and no remote fetch.
Request one focused CI on accumulated ZIP separate-window and WordPad
document/markup foundations now that prior executable CI completed.
Next: integrate the native editing surface, guarded save workflow,
ribbon controls and application registration. Full paired visual
acceptance and PDF viewer integration remain outstanding. Main and
frozen source unchanged.


## Interactive editing surface

CI 48070037073 on 100a33e9 (job 147490116707) completed SUCCESS.
The separate ZIP window lifecycle and WordPad document/markup
foundation are verified. New WordpadEditor uses an uncontrolled
contentEditable DOM, scoped saved selection and a restricted native
browser command adapter for bold/italic/underline/strikethrough,
sub/superscript, alignment, standard lists, undo/redo and insertion.
All loads and snapshots pass through the existing safe markup
reconstruction; paste accepts plain text and drop is blocked.
The readOnly flag guards mutation commands. This is a Chromium
editing adapter, not the original Tiptap/ProseMirror implementation.
The paper geometry and default font are provisional. Original custom
list types, font/color/spacing editing commands, ribbon, dialog and
save/overwrite workflows are pending. Import omission status must be
retained at the future document level even after subsequent edits;
the editor reports per-operation markup omission only. Do not yet
register WordPad or dispatch RTF from Explorer. Browser fixture lives
under tests/e2e/fixtures and is imported by Vite only in test; checks
actual React formatting, selection retention, sanitized load, literal
clipboard text and read-only command protection. Request exact-head
focused CI. Paired visuals and PDF viewer remain outstanding.
Main and frozen reference unchanged.


## Source Home ribbon and command integration

CI 48084479512 on 1758b41 remained active at inspection;
TypeScript, units, source/artwork audits and build passed, browser
verification still pending. No overlapping CI requested.

Frozen wordpad.js 42b0 ribbon render (23940–24500) contains File
and one default Home tab, with Clipboard, Font, Paragraph and Insert
groups. No View tab is defined. File commands use the original
Alt+N/O/S/Shift+S/4 labels and expose callbacks, not yet a document
workflow. Reconstructed the group order and existing original icon
keys via themed/original artwork lookup, with textual fallbacks.
Native scoped fontName/foreColor/hiliteColor and cut/copy commands
extend the previous browser editor adapter; colors require six-digit
hex and font family passes the existing safe style constraint.
File and Date/Time actions and toolbar Paste await app callbacks;
font size, grow/shrink, indentation, custom list variants, spacing
and Picture remain pending. Font choices are a provisional subset,
native color pickers replace source palettes temporarily, toolbar
active states and exact theme ribbon layout remain pending.
No app registration yet. Added actual ribbon fixture and browser
coverage for original group inventory, bold, font, color, alignment,
and disabled unfinished controls. New work awaits verification.
Next: finish editor/ribbon verification, then guarded document
Open/Save/Save As and persistent omission handling before registering
WordPad and RTF association. Main and frozen source unchanged.


## Guarded document workflow

CI 48084479512 on 1758b41 completed SUCCESS, verifying the
interactive WordPad editor foundation. Subsequent ribbon commits
are included in the next checkpoint.

WordpadApp now composes the actual editor, Home/File ribbon,
shared Guest VirtualFileDialog, title and close-handler contracts.
Initial and dialog Open read real bytes, recognize source legacy
HTML versus plain text, reject standard RTF and invalid input.
Save and Save As serialize the safe markup into original HTML
storage for both TXT and RTF. Canonical Guest system-drive paths,
document extension and Bin exclusions are checked. Partial imports
retain original-path protection across edits; sanitized copies must
use a different name. Explicit save-copy and shared overwrite
confirmation are required. New clears path intentionally rather than
replicating original clean() path retention. Unsaved changes protect
New/Open/Exit; original Alt shortcuts are connected. No real host
filesystem access. Existing source 8 MiB import limit also applies
to saves. Native editing and ribbon layout are provisional.
Toolbar paste/date-time and remaining formatting controls are
pending. New app is exercised via a dev-only browser fixture with
actual Guest storage; not yet registered or wired to Explorer.
Tests cover path restrictions, original preservation, save-copy,
New cancellation/discard, real RTF rejection, reopen/save/exit.
Request combined focused verification after prior run completed.
Next: verify workflow and ribbon, register app + RTF association,
then complete remaining source formatting and visual acceptance.
Main and frozen reference unchanged; PDF viewer still pending.


## WordPad shell registration and rich-text association

CI 48089528046 on 270bc36 remained active at inspection:
TypeScript, units, source/artwork/Contacts audits and Vite build
passed, browser verification still in progress. Do not overlap CI.
WordPad is now registered on the development branch as a real
utility app with original artwork, provisional 760x540 resizable
window geometry and Start Menu eligibility. Added package entry
and TypeScript/Vite aliases. DesktopShell mounts WordpadApp and
connects title updates, close handler registration and actual
close. Explorer's original 4cca RTF suffix dispatch precedes
ordinary text; installed executable resolution uses the already
verified manifest resolver. No standard RTF parser introduced.
Updated the earlier executable regression to expect real WordPad
instead of an unmigrated-app error; added actual shell browser
coverage for context Open, case-insensitive RTF, titlebar close
Cancel/Save, persistence on reopen and standard RTF rejection.
Start Menu eligibility is registered but its launch path has not
yet been separately browser-tested in this slice. New registration
and tests remain unverified until exact-head CI. Next: check prior
CI, repair failures if any, verify accumulated head, complete
font sizing/indentation/custom lists/spacing/date-time and visual
parity. Main and frozen reference unchanged.


## Verified document workflow and Date/Time insertion

CI 48089528046 on 270bc36 (job 147559035550) completed SUCCESS:
934 unit tests in 182 files, 282 focused desktop/mobile Chromium
cases passed, four skipped; TypeScript, source/artwork/Contacts
audits and production build passed. The Home ribbon and guarded
document workflow are verified. Subsequent real shell registration
and RTF dispatch are included in the next exact-head checkpoint.

Frozen wordpad.js 42b0 (around lines 18920–19100) implements a
350x400 child Date/Time dialog with eleven ordered date/time
formats. Ported the exact format inventory, padded numeric fields
and localized month/weekday names (English default in current
adapter). All options use one captured local date/time, rather
than separate clock reads. Select the first format initially
instead of allowing an empty insertion before a change. The
dialog locks editing until OK/Cancel; OK restores the editor's
saved caret and inserts literal text after unlocking, Cancel
leaves the document unchanged. Native listbox and responsive
modal CSS remain provisional versus source child-window visuals.
Added deterministic model test and actual Explorer-to-WordPad
browser scenario checking format count, cancel, caret insertion,
close-save and reopen. No extra dependencies. Font sizing,
custom list types, indent/spacing, picture, toolbar paste and
paired visual parity remain pending. Start Menu launch still
requires direct browser coverage. Request focused CI now that
previous run completed; verify exact head before marking shell
registration and Date/Time verified. Main and frozen source unchanged.


## WordPad point-size selector and bounded grow/shrink

CI 48219653006 on 5193252 (job 148016257604) still active
at inspection. TypeScript, units, source/artwork/Contacts audits,
production build passed; browser verification remains pending.
No overlapping CI requested.

Frozen WordPad setFontSize at 24607 uses bb45.b ordered sizes,
steps one index on +/- and emits font size in pt. The exact bb45
shared table has not been located. Use a provisional bounded
8–72 pt table and original stepping algorithm. Native editor
accepts only listed sizes and an in-editor noncollapsed single
text-node selection. Insert escaped span with explicit font-size
through native insertHTML (not approximate 1–7 fontSize scale);
attempt to restore selection by text offsets when text remains
identical. Other selections and caret-only changes return false,
with a clear message in the app. The ribbon updates chosen size
only on accepted edits; selection-derived size synchronization,
multi-run and caret-only formatting, native undo fidelity,
exact original size inventory and visual parity remain pending.
Unit tests cover size validation and bounds. Browser fixture test
covers actual CSS sizing, grow/shrink, selection, neighboring text,
markup omission and rejected collapsed selection. Updated older
disabled-size assertion. New commits await CI. Next check preceding
shell/DateTime CI, repair if necessary, then request exact-head
verification; continue paragraph/list controls and Start Menu
launch coverage. Frozen source, main and releases unchanged.


## Original paragraph controls and custom list inventory

CI 48219653006 on 5193252 remained in progress at latest
inspection; prior non-browser gates green, no duplicate CI.
Frozen 42b0 Eu (19340–19450) applies 32px padding-left steps
to headings/paragraphs, maximum seven levels; Mh (17780–17845)
supports paragraph line height and 10pt after-space rendered
as rounded 13px. Frozen ou orderedList extension uses the
wordpad__editor-list class and list-style-type, including disc
on OL. Ported constants and scoped native editor commands,
connected ribbon selectors for all seven source list types
and four spacing values, plus indent/dedent and after-space.
Markup allowlist now retains padding-left up to 224px so
source indent survives import and serialization. Unit and actual
browser fixture coverage added. Corrected previous font sizing
browser test to pass points explicitly into page evaluation.
Direct block attribute edits are not native undo-equivalent;
paragraph controls currently act on existing p/heading nodes,
custom list command rejects nested or cross-list selections,
and selection-derived toolbar state, source Tab shortcuts,
exact split menu visuals and list semantics remain pending.
All accumulated commits are unverified. Next check 48219653006,
repair any regressions and request combined CI once complete.
Remaining WordPad picture insertion, paste, richer selection
state, Start launch test and paired visual acceptance; PDF
viewer integration remains pending. Main/frozen reference unchanged.


## Shell registration regression repair and combined verification

CI 48219653006 on 5193252 (job 148016257604) completed
FAILURE: 935 unit tests in 183 files passed, all other
non-browser gates passed; 284 browser cases passed, four
skipped and two failed. Both failures were the same obsolete
Win10 search assertion expecting WordPad disabled in desktop
and mobile projects. New executable, RTF document/close-save
and Date/Time tests passed in both projects. Updated Win10
search to require real WordPad launch, retain disabled source
catalog coverage with unmigrated Paint, and preserve existing
Minesweeper launch coverage. Additional audit found the old
source-programs.spec.ts expecting WordPad.lnk unavailable;
updated original Accessories Start and Explorer shortcut
tests to exercise real WordPad. Several other Start tests
inspected had no WordPad references; not an exhaustive
repository scan. Added source-programs.spec.ts to the focused
taskbar program verification list so these launch checks
are included. Request one exact-head focused CI covering
registration regression repairs, accumulated font size and
paragraph/list changes. No clipboard/picture feature added
in this repair slice; defer to a green checkpoint. Main and
frozen source unchanged; full-suite and paired visuals pending.


## Verified shell/formatting checkpoint and toolbar Paste

CI 48221535343 on dda2ffe (job 148022674518) completed
SUCCESS: 939 unit tests in 185 files, 300 desktop/mobile
browser tests passed, four skipped. All other gates passed.
Start Search and original Accessories/Explorer shortcuts,
font sizing, paragraph spacing, indentation and list tests
are verified in that focused checkpoint.

Added explicit WordPad toolbar text clipboard read using
navigator.clipboard.readText on user action only. No background
read or HTML/file clipboard access. Shared validation rejects
NUL and text exceeding 8 MiB, and empty paste leaves selection
and document unchanged. Unavailable or denied access reports
a Ctrl+V/device Paste fallback. During asynchronous toolbar
read, document commands are locked; epoch guards discard
unmounted responses, inactive/minimized frame check prevents
insertion into a non-active window, and pending insertion
runs after unlocking using the editor's saved selection.
Keyboard paste shares the validation and still inserts text
only. Actual shell browser test uses a stubbed browser clipboard
to exercise no proactive read, literal text/caret insertion,
permission rejection, empty paste, save and reopen. Unit
tests cover boundary values. Real host permission prompt,
clipboard rich formatting, delayed focus/cancellation cases
and complete clipboard parity are not yet verified. Native
cut/copy remain previous implementation. Request exact-head
focused CI once, now preceding run complete. Next: verify
clipboard, then audit original picture insertion and safe
Guest image persistence; toolbar selection states and paired
visuals remain pending. No frozen source, main or release edits.


## Verified clipboard checkpoint and embedded picture insertion

CI 48224022577 on 19eefa6 (job 148031098639) completed
SUCCESS: 942 unit tests in 186 files, 302 desktop/mobile
Chromium tests passed, four skipped; other gates passed.
Explicit toolbar Paste and keyboard-paste validation are verified.

Frozen WordPad 42b0 handleOpenDialog/insertImage (24740–24870)
selects Guest pictures and reads original bytes as Base64; Tiptap
image extension (19200–19330) persists src, alt, title, width,
height and source resize handles. New first slice supports
canonical Base64 PNG and JPEG, 2 MiB per picture, dimensions
up to 4096 per side/16 Mi pixels, signature/header validation
and canonical Guest system disk paths outside Recycle Bin.
New picture selection also requires successful browser decode.
Imported HTML sanitizer reconstructs only validated embedded
raster images, permits bounded width/height and text alt/title,
removes all other attributes (including handlers and srcset)
and still rejects remote URLs, SVG, invalid signatures and
unsupported image types. Existing protected-import workflow
applies to omissions. Picture ribbon opens shared Guest file
dialog at Pictures, validates selected bytes, checks document
byte budget, inserts at saved selection after unlock and
guards against inactive window. Original encoded bytes are
persisted in HTML. Added unit coverage with genuine PNG/JPEG
fixtures and browser test of actual Guest dialog, invalid/SVG
rejection, PNG insertion, decode and save/reopen.

This is a deliberately bounded subset: original remaining
image formats, filtered picker, image resize handles and
aspect-ratio editing remain pending. Header validation of
imported embedded images is not a full decoder validation;
aggregate decoded image budget and performance of repeated
large-image serialization need further hardening. Browser
test covers PNG; JPEG header and byte tests are unit only.
Request one focused exact-head CI now previous run completed.
Next verify picture checkpoint, complete image budget/resize
and selection-derived ribbon state, then paired visuals.
Chrome PDF integration still pending. Main/frozen reference
and releases unchanged.


## Aggregate embedded picture resource protection

CI 48300778101 on 1248fe5 (job 148292164538) still active at
latest inspection. Non-browser gates passed; Chromium remains
in progress. No duplicate run requested.

Added a per-document budget of 32 picture occurrences and
32 Mi intrinsic pixels, independent of displayed dimensions.
Every repeated occurrence counts separately. Markup reconstruction
flags over-budget images as omissions and retains remaining text,
so the existing protected-original save workflow applies.
Per-reconstruction validation cache avoids re-decoding identical
accepted image data during the same pass; no global image cache.
Native editor insertion preflights existing image occurrences
and the candidate before mutation; conservative when selection
would replace an image. Existing 2 MiB per-picture and 4096px
intrinsic side limits retained. PNG header checks now additionally
require bounded chunk structure, IDAT and terminal IEND, reject
APNG animation chunks. This is not full CRC or decoder validation.
Newly selected pictures still use browser decode; asynchronous
decoder validation for imported embedded pictures remains pending.
Added unit tests for count, intrinsic pixel limit, PNG truncation
and APNG rejection; browser test exercises repeated-image
reconstruction, retained surrounding text, remote image and
unsafe attribute removal. New budget changes unverified.
No resize UI yet: next verify preceding picture CI, repair as
needed, then aspect-ratio sizing/resize handles and exact-head
combined tests. Further formats, selection-derived ribbon state,
paired visuals and PDF integration remain pending. Main and frozen
reference unchanged.


## Picture dimension regression repair

CI 48300778101 on 1248fe5 (job 148292164538) failed
only the picture lifecycle test in both Chromium projects:
302 passed, four skipped, two failed; non-browser gates
passed. Picture insertion and actual natural dimensions
were verified before the failure, but the unexpected
partial-import warning blocked the save/reopen assertions.
Inspected exact source characters in markup.ts and found
two literal backslashes before d in the dimension regex,
so all ordinary numeric image width/height attributes
were marked omitted. Corrected to one regex escape, then
isolated a shared positive integer display dimension
validator and added valid/invalid boundary unit tests.
Strengthened actual shell PNG lifecycle checks for width
and height before save and after reopen, and the aggregate
reconstruction test for retained dimensions. No suppression
of omission warnings or relaxation of unsafe attributes.
Request combined exact-head CI for the fix plus previous
aggregate budget and static PNG validation. Prior run
complete, no overlap. Local standalone Chromium probe
timed out; the source-level defect is confirmed but the
complete repair awaits CI. No resize feature yet; prioritize
green picture persistence, then aspect-ratio sizing and
resize handles, imported decoder validation and selection
state. Main, frozen reference and releases unchanged.


## Picture verification recovery after expired diagnostics

CI 48302929239 on d92849d (job 148299716964) completed
FAILURE at focused Chromium step; non-browser gates passed.
GitHub returns HTTP 410 for job logs and lists no artifacts,
so failing case and exact test counts cannot be established.
Attempted failed-job retry; GitHub returned HTTP 403
"This workflow run cannot be retried". Added diagnostic
messages containing synthetic fixture editor HTML to the
existing picture dimension/omission browser assertions
without weakening their expectations or changing application
runtime. Request a single fresh focused CI from the same
application code, with test-only diagnostics and this record.
Do not infer that picture persistence or aggregate budget
passed until the new result is inspected. No resize UI added
while this regression remains unresolved. Next: read new
job logs promptly, fix identified failure if any, then
source aspect-ratio resizing. Frozen reference, main,
release and artifact retention settings unchanged.


## Source picture resize geometry foundation

Recovery CI 48582078929 on 46e51a4 (job 149278277068)
remained active at last inspection. Non-browser gates passed;
Chromium installation/browser verification pending. The
prior picture lifecycle failure is not yet resolved by evidence.
No overlapping CI requested.

Audited frozen wordpad.js sh.handleResizeStart,
calculateNewDimensions, applyAspectRatio and applyConstraints
(17090–17212). Source always preserves starting rendered
aspect ratio for WordPad, with horizontal movement driving
left/right and corners, vertical movement driving top/bottom.
Added standalone pictureResize.ts model with all eight
direction identifiers, original 40px minimum per side and
bounded 4096px persisted dimension ceiling. If extreme
aspect ratio makes both minimum sides impossible within
the ceiling, prioritize the ceiling and ratio (rounded to
positive whole pixels). Deltas are editor-local CSS pixels.
Added deterministic unit tests for direction inventory,
corner axis behavior, ratio, min/max, thin/tiny images and
invalid inputs. These commits are not part of the active
CI and have not been verified. No runtime editor mutation,
pointer capture, resize overlay or persistence integration
added yet; first inspect recovery CI promptly and repair
identified failures before integrating resize model. Then
test drag/cancel, scaled shell, touch, persisted dimensions
and original bytes. Main/frozen source/release unchanged.


## Chromium inherited picture style regression repair

Recovery CI 48582078929 on 46e51a4 (job 149278277068)
completed FAILURE: 949 unit tests in 187 files passed;
all non-browser gates passed; 304 browser tests passed,
four skipped and two failed. Aggregate picture reconstruction
budget tests passed on both projects. The exact fixture markup
diagnostics confirmed that source dimensions width="2"
height="3" and original data URL survive native insertion;
Chromium's insertHTML with styleWithCSS additionally emits
style="font-size: 11pt;" on the IMG. The previous image
attribute allowlist marked that safe inherited property as
omitted, triggering save-copy protection incorrectly.
Fix: preserve only validated, non-important font-size on
the image using the existing bounded px/pt style validator.
Other image CSS, remote URLs, srcset, event handlers and
invalid dimensions still trigger omissions. Added browser
regression for the exact emitted HTML, round-trip identity,
mixed safe/unsafe styles, excessive font-size and !important.
No omission-warning suppression, no runtime resize overlay
yet. Request one new focused exact-head CI with this fix
and the preceding eight-direction resize geometry model/tests.
Prior run completed; no overlap. Next inspect promptly,
verify actual PNG save/reopen and resize model, then
integrate pointer/touch resize handles. Frozen reference,
main, releases and artifact retention unchanged.


## Verified picture foundation and interactive resize overlay

CI 48621107709 on 9c70d3d (job 149419308348) completed
SUCCESS: 953 unit tests in 188 files, 308 desktop/mobile
Chromium tests passed, four skipped; all other gates passed.
The inherited image font-size regression, actual picture
save/reopen, image resource budget and standalone eight
direction geometry model are verified.

Added WordpadPictureResizeOverlay as a React-owned sibling
of the uncontrolled editable DOM. Clicking an existing decoded
picture selects it; all eight original direction identifiers
render as resize handles. Pointer capture supports mouse/touch
events; preview geometry uses editor-local coordinates via
paper bounding rect/offset dimensions (including scaled desktop).
Preview is a separate outline; no document mutation until
pointer release. Escape, pointercancel and lost capture discard
the preview. Arrow keys on focused handles adjust relevant
axes. Resize commits bounded width/height attributes only,
then reports sanitized markup/dirty state; bytes unchanged.
ResizeObserver and MutationObserver keep overlay geometry
aligned with layout and clear stale detached selections.
Click outside or read-only clears selection. Replaced the
previous max-width constraint so oversized display dimensions
scroll rather than distort aspect ratio. The outline preview
and 8px handle paint are provisional, not paired visual parity;
source previews live image resize, whereas this adapter delays
image mutation until commit. Native undo for attribute changes,
actual touch drag/cancel and keyboard acceptance still pending.
Added shell browser regression for eight handles, 75% scaled
desktop, Escape cancellation, committed dimensions/bytes,
no serialized overlay and save/reopen. Mouse is used in both
Chromium projects; not claiming genuine touch verification.
Request exact-head focused CI once; preceding run completed.
Next verify overlay, fix issues, add actual touch/keyboard and
undo coverage, then selection-aware ribbon and paired visuals.
Frozen source, main and releases unchanged.


## Interactive resize verification infrastructure repair and input coverage

CI 48627250984 on 577342d (job 149441217927) failed at
Install Chromium, before browser tests. TypeScript, 953 unit
tests in 188 files, pinned source/artwork/Contacts audits and
production build passed. Runner apt output identifies Ubuntu
26.04 (resolute) and missing Playwright font dependencies
(fonts-freefont-ttf, fonts-unifont, xfonts-cyrillic and others).
No application browser failure was observed in this run.
Pinned both verification and visual-capture jobs to
ubuntu-24.04 rather than moving ubuntu-latest. No change to
artifact retention or source reference. Added keyboard
right-arrow resize and irrelevant-axis checks after original
save/reopen regression, plus mobile-only trusted Chromium
CDP touchStart/touchMove/touchCancel/touchEnd coverage with
cancelled and committed sizes and unchanged bytes. Selection
dismissal is checked. Hardened overlay cancellation to release
pointer capture on Escape/clear/blur and ignore secondary
touch pointers. New test and cancellation changes remain
unverified. Request one exact-head focused CI after previous
run completed. Next inspect new run, fix observed browser
failures, then image resize undo and selection-aware ribbon.
Main, frozen source and releases unchanged.


## Verified interactive resize and native history transaction

CI 48739782799 on 9e0f09d (job 149828900546) completed
SUCCESS: 953 unit tests in 188 files, 310 desktop/mobile
Chromium tests passed, four skipped; all non-browser gates
passed. Ubuntu 24.04 runner pin resolved dependency failure.
Eight resize handles, scaled mouse drag, Escape cancellation,
keyboard step and trusted touch cancellation/commit, saved
dimensions and unchanged image bytes verified.

Replaced direct dimension attribute mutation at resize commit
with a sanitized clone of the selected image inserted via the
native editor insertHTML transaction. Select exactly the image,
retain safe attributes and bytes, check replacement dimensions
and image count, and reselect the resulting image. Overlay
follows replacement node rather than stale detached node.
Handle keyboard focus is restored after keyboard resize;
Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z and Ctrl/Cmd+Y on focused handles
forward to the existing native editor history command and clear
overlay after success. No parallel resize-only history stack.
Extended shell regression to check resize/text-edit undo and
redo ordering, image count/source/dimensions, keyboard-handle
undo and editor redo before existing touch verification.
New native transactions and history tests await exact-head
CI; browser insertHTML normalization and history grouping may
need follow-up. Undo across external loads or save reload
remains outside this slice; direct paragraph attribute undo
and source Tiptap history parity remain pending. Request one
focused CI after previous run completed. Next inspect result,
repair if necessary, then selection-aware ribbon states and
original visual parity. Frozen reference/main/releases unchanged.


## Native resize history selection continuity repair

CI 48749810192 on 2c4c490 (job 149862477364) completed
FAILURE: 953 unit tests in 188 files passed, other non-browser
gates passed; 308 browser tests passed, four skipped, two
failed. Both desktop/mobile resize lifecycle tests reached
line 4110 (right handle ArrowUp after first keyboard resize).
Earlier mixed resize/text undo and redo, save/reopen and
first keyboard resize dimensions passed. The handle locator
disappeared after native image replacement, so focused
handle undo and subsequent touch gestures were not reached.

Likely cause from overlay source audit: previous image
MutationObserver can clear selection after DOM replacement
but before React commits new selected image; measurement
also rejected replacement while its image decode was pending,
unmounting focused handles. Added synchronous selectedImage
ref updated alongside state, stale observer callback guard,
and pending-decode measurement from explicit image dimensions.
Decode error listener clears failed selection; detached
current nodes still clear. No history semantics changed.
Extended keyboard regression to assert continuous visibility
and focus, successive right/left steps and focused undo/redo
of latest resize. Exact cause and repair require new browser
verification; do not claim green yet. One focused exact-head
CI requested after prior run completed. Next inspect result,
fix any remaining issues, then selection-aware ribbon state.
Main, pinned legacy reference and releases unchanged.


## Verified resize history and selection-aware Home ribbon

CI 48751573290 on ab4f543 (job 149868366582) completed
SUCCESS: 953 unit tests in 188 files, 310 desktop/mobile
Chromium tests passed, four skipped; non-browser gates passed.
Continuous resize handle selection, focused history shortcuts,
mixed native text/resize history and touch verified.

Frozen WordPad Xg.handleSelectionUpdate (24502–24655)
refreshes textStyle fontSize/fontFamily and custom orderedList
listType on selectionUpdate; line spacing menu uses isActive
for lineHeight and afterSpace, and original mark/alignment
controls also reflect editor state. New selection.ts reads
scoped selected text runs via DOM Range and computed styles,
with a 512 selected-run bound and explicit mixed/unknown
state. Derives font family/point size, six text marks, block
alignment, list type, supported line height, after-spacing.
Editor emits deduplicated state from remembered selection,
reports after editing and resets on document load; per-window
App and test fixture pass state to Ribbon. Ribbon shows
current family/size, selected list/spacing, aria-pressed
true/false/mixed mark/alignment/spacing states, and disables
grow/shrink for mixed or unsupported sizes. Unknown existing
font/size is displayed, not added to supported command table.
Added provisional active/mixed paint and a browser regression
for formatted/plain/mixed/list selections, no document
mutation and reset on load. Exact font inventory and palettes
remain provisional; color pickers retain last chosen color
as in source. DOM computed state is not exact Tiptap stored
mark semantics (e.g. collapsed pending typing marks,
non-text/empty ranges, unusual mixed selections); further
acceptance and cross-window isolation tests pending. New
selection integration awaits CI. One focused exact-head
run requested after previous success. Next verify selection
state and existing formatting regressions, then refine
caret marks, source font inventory/palettes and ribbon art.
Main, frozen reference and releases unchanged.


## Selection-aware ribbon regression expectation and caret marks

CI 48754577466 on de3b196 (job 149878632550) completed
FAILURE: 953 unit tests in 188 files, 310 Chromium passes,
four skips, two failures. All non-browser gates passed.
New formatted/plain/mixed/list selection-state test passed
both projects. The older exact point-size test failed only
at its final collapsed-caret assertion: expected the old
last-chosen 14pt but now correctly reports 11pt at the plain
document end. Earlier 14/16/14 selected-run edits and preserved
neighboring font passed. Updated the test to require 11pt
before and after the unsupported collapsed 24pt command;
retained byte-for-byte editor markup nonmutation assertion.

Added native caret typing-mark readback (six supported
marks) only for a live collapsed selection in the focused
editor, not remembered or foreign-window selections.
Preserve existing live editor range rather than reapply it
when already focused, to avoid clearing browser pending
typing marks on successive ribbon commands. Expanded browser
coverage for Bold then Italic at a plain caret, no pretyping
markup changes, typed text with both marks, unchanged original
run and moving caret back to plain text. Exact collapsed
point-size typing, cross-window acceptance, native stored
font/color behavior, source font inventory/palettes and
visual comparison remain pending. New changes unverified.
Request one focused exact-head CI; prior run completed.
Next inspect result, repair observed failures if any, then
continue original font/palette discovery. Frozen reference,
main, draft PR and releases unchanged.


## Exact frozen font inventory recovered

CI 48917240270 on 529f4f5 (job 150447188224) is still
in progress at focused Chromium browser step; do not
claim caret mark acceptance yet. No overlapping CI requested.

Recovered bb45.a/b in pinned
src/modules/chunks/shared~paint~themestudio~wordpad.js
(lines 1265–1288; inventory Git blob
981c5ec4c1f09f38d737d40c630c8c1ea33bb751).
Exact ordered font IDs/labels:
arial/Arial, burshmt/Brush Script MT (source spelling),
courier/Courier New, dos-vga/DOS VGA, garamond/Garamond,
georgia/Georgia, lucidacons/Lucida Console, segoepr/Segoe Print,
tahoma/Tahoma, times/Times New Roman, trebuchet/Trebuchet MS,
verdana/Verdana. bb45.b confirms the current 16 size values
8,9,10,11,12,14,16,18,20,22,24,26,28,36,48,72 exactly.
0c65.d at lines 417–425 specifies arial, 11pt (not Calibri).
Added fonts.ts and deterministic inventory/alias tests;
system-family CSS mapping is an adapter choice, bundled
face aliases retained. Current ribbon/default remain unchanged
until active CI completes and asset mapping is verified.
Pinned src/styles/global.css declares dos-vga, lucidacons
and segoepr via /assets/fonts/*.ttf. The target public
assets/fonts directory lookup returned 404; bundled face
availability elsewhere not established. No font binaries
copied, no claim of glyph parity. Original 2299 palette
module not found in inspected shared chunks, wordpad,
plugin-tiptap, main/app or shared notepad chunk; continue
searching other pinned files. Source wordpad.css also
confirms paper max-width816, padding12px 16px, min-height100%,
shadow and image resize marks 4px with 36px hit targets.
Record for later visual parity, no runtime CSS changes here.
Next inspect current CI, integrate exact font inventory,
aliases and Arial default with asset audit, verify old
documents and selected font behavior; then palette recovery.
New model/tests are not included in active CI. Main,
frozen source, draft PR and releases unchanged.


## Verified caret marks and original font picker integration

CI 48917240270 on 529f4f5 (job 150447188224) completed
SUCCESS: 953 unit tests in 188 files, 314 browser tests
passed, four skipped; non-browser gates passed. Corrected
selection-aware point size expectation and native pending
caret Bold/Italic typing marks verified.

Recovered all three bundled face files from pinned legacy
repository via base64 file retrieval and Git blob creation.
Each target blob SHA matched source inventory exactly:
dos-vga.ttf f5cbfc06fd489f01566cfaa1a41f5c260368d7b9,
lucidacons.ttf 2885d7e1e058b29c07189dfa9d40e856e2a4d581,
segoepr.ttf 5951172fee39913c6facc34c240004b6f32bd524.
Committed atomically in assets commit 5b347f1, no new
font files sourced externally. Added pinned inventory byte
audit for those three paths. WordPad CSS declares original
bundled family aliases; system faces use readable CSS
family names (platform availability and font fallback may
differ). Default selection and editor CSS now Arial 11pt.
Ribbon enables exact ordered bb45 twelve-font inventory;
imported outside-inventory face is displayed as disabled
option, source aliases map to readable labels, commands
use bundled alias or system name as appropriate.
Updated contrasting font tests from Arial/Calibri to
Georgia/Arial to retain actual selection checks, and added
exact picker order/default plus document.fonts.load browser
checks and sanitized serialized alias assertions for three
bundled faces. Font asset SHA match verified at transfer;
new runtime/audit/tests await CI. System font availability,
legacy system alias rendering, source palette module 2299,
exact source paper/resize styling and paired visual acceptance
remain pending. One focused exact-head CI requested after
previous success. Main, pinned reference and releases unchanged.


## Verified original fonts and source paper geometry

CI 48918810606 on ebd0d7b (job 150452509850) completed
SUCCESS: 955 unit tests in 189 files, 316 desktop/mobile
Chromium tests passed, four skipped; non-browser gates
passed, including pinned font byte audit. Exact 12-font
picker, Arial 11pt default, bundled font load/readback and
serialization verified.

Searched additional pinned shared chunks, runtime vue-app,
vue-store, app-legacy, and Paint for 2299 module definition;
no match in inspected files (one guessed truncated chunk
path returned 404). Palette inventory remains unresolved;
do not substitute an invented palette. Continued independent
source visual slice using src/styles/apps/wordpad.css (blob
96907088a64f49397748a9339f66158000cd53e0). Paper retains
816px maximum width, replaces provisional 24px padding
with original 12px 16px, removes provisional border in
favor of original 0 0 4px rgba(0,0,0,.2) shadow, and uses
100% minimum height with a grid wrapper for available-height
stretch while retaining separate resize overlay coordinates.
Custom list indent now 32px logical start as in source.
Outer scroll gutter/backdrop remain provisional, and paper
box sizing is an adapter decision. Added browser regression
for wide/narrow viewport paper sizing, shadow/padding, minimum
height and long-document scrolling. New geometry awaits
CI; request one focused exact-head run, prior run completed.
Next verify geometry and existing picture tests, implement
source resize mark/hit-target paint with tiny-image overlap
handling, continue 2299 recovery and paired visuals. Main,
pinned reference, draft PR and releases unchanged.


## Original resize handle paint and adaptive pointer targets

Paper geometry CI 48921381360 on ff22692 (job 150461169239)
remains in progress; no new overlapping CI requested.
New commits are outside that checkpoint.
Frozen src/styles/apps/wordpad.css sets black selection
border, transparent 36px resize hit areas and white 4px
marks with black border. Added exact constants and separate
overlay controls from image outline. Normal dimensions
at least 72px along an axis use 36px targets on that axis.
For smaller images, cap targets at half control-frame size;
for dimensions below 24px expand control frame to 24px
centered on image without altering the displayed image or
stored dimensions. This is an adapter usability decision,
not exact legacy tiny-image behavior. Focus-visible outline
is retained for keyboard access. Drag preview remains an
outline, not live source image resizing.
Unit tests cover exact and adaptive hit geometry; browser
regressions assert 36px/4px normal targets and eight distinct
12px targets with 4px marks around an actual 2x3 image,
using elementFromPoint for target centers and unchanged
image dimensions. New changes unverified. Next inspect
paper geometry CI and any failures, then verify current
head with resize styling; continue palette module 2299
recovery and paired source visual comparison. Main, frozen
source, draft PR and releases unchanged.


## Verified source paper geometry; resize styling verification

CI 48921381360 on ff22692 (job 150461169239) completed
SUCCESS: 955 unit tests across 189 files, 318 Chromium
browser passes, four skips; all non-browser gates passed.
Source paper geometry wide/narrow sizing, shadow/padding,
short document fill and long document scroll verified.
Reviewed pending resize mark/hit target model and browser
assertions at 9c7e3a4. Request one exact-head focused CI
including these commits (previous run completed).
Additional palette search inspected all 26 numbered pinned
src/modules/chunks/chunk-*.js files, original runtime vendor
bundles, ThemeStudio, archived app/main/vendor bundles;
no 2299 definition found. No substitute palette introduced.
Frozen WordPad 23940–24488 confirms Insert Picture and
Date/time use large ribbon items, and original paragraph
menu icons ribbon-textlist and ribbon-textlineheight.
Next check resize styling CI, then audit actual ribbon
artwork and layout, continue palette recovery and paired
visual comparison. Main, pinned reference, draft PR
and releases unchanged.


## Verified resize marks and original large Insert controls

CI 48934643391 on 562d969 (job 150504904462) completed
SUCCESS: 957 unit tests across 189 files, 318 desktop/mobile
Chromium tests passed, four skipped; all non-browser gates
passed. Original normal and adaptive tiny-image resize mark
and hit-target acceptance is verified. Visual capture skipped.

Frozen WordPad render 23940–24488 (blob
1d78f0f5b37b2f6b47b494a8f9c371126c6ac2f8) explicitly sets
font family width 128px, font size width 48px and horizontal
Insert group with two size:large items, photo and
ribbon-datetime, with visible labels. Ported fixed combo
widths, horizontal Picture and Date and time controls, and
separate artwork/label layout using the existing original
artwork resolver. Preserved existing insertion callbacks,
selection retention, accessible names and disabled semantics.
The 32px artwork box, 64px minimum height and native select
styling are provisional React layout decisions, not verified
source CSS values. Exact large-item CSS/asset paths and
paragraph list/line-height icon artwork remain unresolved;
textual glyph fallback remains where artwork is unavailable.
Extended the existing font inventory browser regression to
assert exact combo widths, horizontal nonoverlap, large
artwork box, visible labels and callback-disabled state.
Existing shell picture/date-time action tests remain intact.
Request one focused exact-head CI after previous success.
Next inspect CI and repair observed regressions, locate
shared ribbon CSS and original paragraph/menu artwork,
continue palette module 2299 recovery and paired visual
acceptance. Main, frozen reference, draft PR and releases
unchanged.


## Frozen ribbon registry and first paragraph artwork restoration

Prior layout CI 49068425044 on 7cb3be3 remains active at
inspection. No overlapping focused CI requested; new changes
are outside that exact checkpoint.

Located pinned src/config/icons.registry.json (Git blob
21db2d896ba9c1477f67239795c0991f0df7fbc7) via legacy-files.tsv.
Original registry keys map List to ribbon-text-list.09baadd4.webp,
Line spacing to ribbon-text-lineheight.98e1e288.webp and Date/time
to ribbon-datetime.70cd13e3.webp. Onebit explicitly overrides List
and Date/time but inherits default Line spacing; ChromeOS overrides
Date/time only. Imported all six relevant source assets at ff050ca;
each source SHA matched immutable inventory and the target Git blob
SHA exactly. Existing audit verifies all imported image bytes.
Scoped ribbonArtwork resolver uses exact override/default mapping,
returns null for missing keys, and rejects inherited object keys.
Connected original artwork to native List/Spacing labels and the
existing Date/time button without changing formatting commands,
selection or dialog callbacks. Unit coverage includes inheritance,
Onebit/ChromeOS overrides and missing keys. Extended existing Vista
font inventory browser test to verify served image URLs and decoding,
plus native select availability. New tests not executed yet.
The native select layout is intentionally retained until the original
split/dropdown list gallery and spacing menu are migrated; exact
shared ribbon CSS, font/other paragraph and clipboard artwork,
color palette 2299 and paired visual evidence remain outstanding.
Next inspect 49068425044, repair actual failures if any, verify this
slice with focused CI, and continue original paragraph/ribbon art.
Main, frozen reference, draft PR and releases unchanged.
