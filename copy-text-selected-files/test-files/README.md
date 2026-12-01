# Test fixtures

Sample documents used by `npm run verify-extract` and by the extension-host test suite.
They are excluded from the published package (`.vscodeignore`).

| File | Origin | Body text |
|---|---|---|
| `sample.pdf` | Lorem ipsum sample | 591 chars |
| `sample.docx` / `sample.xlsx` / `sample.pptx` | Office samples | 9.8k / 3.5k / 2.3k chars |
| `sample.hwp` | Hancom-produced, minimal | **10 chars** — effectively empty |
| `sample.hwpx` | Hancom-produced, minimal | **34 chars** — effectively empty |
| `rich.hwpx` | Derived from `sample.hwpx` (see below) | 453 chars, 10 paragraphs |
| `rich.hwp` | Written from scratch by `make-hwp-fixture.ps1` (see below) | ~120 chars, 4 paragraphs |
| `rich.doc` / `rich.xls` / `rich.ppt` | Written from scratch by `make-legacy-fixtures.ps1` (see below) | ~200 / ~200 / ~160 chars |

## Why `rich.hwpx` exists

`sample.hwp` and `sample.hwpx` carry almost no body text, so a check that they extract to
*something* proves only that the pipeline runs — an extractor that dropped every paragraph but
the first would still pass. `rich.hwpx` is the fixture that makes the assertion mean something:
it exercises paragraph ordering, mixed Korean/Latin text, digits, and punctuation that has to
survive XML escaping.

## How `rich.hwpx` was made

HWPX is a ZIP container. `rich.hwpx` is `sample.hwpx` with extra `<hp:p>` paragraphs appended to
`Contents/section0.xml`, copying the structure of the paragraph that file already contained; every
other entry is byte-identical, and the original compression method of each entry is preserved.
Nothing was taken from a third party, so the fixture carries no licensing question.

To regenerate or extend it, read `Contents/section0.xml` out of `sample.hwpx`, reuse its last
`<hp:p>` element as a template (changing `id` and the `<hp:t>` text), and rewrite the archive
entry by entry. Then update the expectations in `src/verify/extract-check.ts`.

## How `rich.doc` / `rich.xls` / `rich.ppt` were made

The 97-2003 binary Office formats cannot be written by hand either, so they are produced by Word,
Excel and PowerPoint themselves (COM automation: `make-legacy-fixtures.ps1 -OutDir <dir>`, Windows with
Office installed) from text written for this repository. No third-party document is involved, so there
is no licensing question. They cover what the plain `sample.*` files cannot: a table, a formula result,
a second worksheet and speaker notes, each file ending in a "tail marker" so that an extractor keeping
only the first paragraph fails. To change them, edit the script, regenerate, and update the expectations
in `src/verify/extract-check.ts` and `src/test/extension.test.ts`.

## How `rich.hwp` was made

Binary HWP is a compound file with compressed record streams, so it cannot be authored by hand the way HWPX can.
`make-hwp-fixture.ps1 -Out <file>` drives Hancom Office through its COM automation interface (Windows with Hancom Office
installed) and saves four paragraphs of text written for this repository — no third-party document, no licensing question.
The last paragraph carries a tail marker so that an extractor keeping only the first paragraph fails. `sample.hwp` is still
effectively empty (10 chars) and remains only a smoke test; `rich.hwp` is the fixture that makes the binary path mean something.
