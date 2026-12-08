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
