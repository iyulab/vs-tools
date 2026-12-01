# Change Log

All notable changes to the "copy-text-selected-files" extension will be documented in this file.

Check [Keep a Changelog](http://keepachangelog.com/) for recommendations on how to structure this file.

## [1.8.0]

### Added

- Legacy Office files are now extracted: Word 97-2003 (`.doc`), Excel 97-2003 (`.xls`) and
  PowerPoint 97-2003 (`.ppt`) read into the same Markdown as their modern counterparts — tables, lists,
  headings, formula results, every worksheet, slides in order and speaker notes. Before, these were
  skipped with a notice. Word 6.0/95 and Excel 5.0/95 files still cannot be read; they are reported as a
  failed extraction that names the format.

### Changed

- Updated the document extraction engines: `@iyulab/unpdf` 0.17 → 0.55, `@iyulab/undoc` 0.9 → 0.29,
  `@iyulab/unhwp` 0.9 → 0.24. On the documents we check, the extracted text carries the same content; Markdown differs in
  presentation — table cells are padded less, and the Markdown-significant characters `[` and `]` in HWP/HWPX
  text are now backslash-escaped.

## [1.7.0]

### Changed

- Folder expansion now follows the editor's `files.exclude` and `search.exclude` settings instead of
  a fixed, invisible list. Selecting a folder previously skipped every entry whose name began with a
  dot, plus `node_modules`, `out`, `dist` and `build` — rules the extension kept to itself and no one
  could adjust. The editor already owns this concept, and reusing it means a folder copy contains what
  the Explorer shows. Both settings are read because they cover different ground: `files.exclude`
  supplies the VCS metadata defaults, `search.exclude` supplies `node_modules`.

  Two consequences worth naming. Configuration files such as `.env` or `.eslintrc.json` are no longer
  dropped for beginning with a dot — selecting one directly always copied it, but a folder containing
  one silently left it out. Conversely `out`, `dist` and `build` are no longer skipped by default,
  because no editor default hides them; add them to `search.exclude` to restore that.

  `.gitignore` is deliberately not consulted. Ignored files remain visible in the Explorer, so
  omitting them would make a folder copy disagree with what was selected.

### Fixed

- Pressing the keyboard shortcut with no editor open raised a red error dialog reading
  `Error: No files selected or open in editor`, while the identical situation reached from the
  Explorer with nothing selected showed a plain information message. Having nothing selected is not
  a failure, and it is now reported the same way in both cases.
- A file was dropped when any part of its path merely contained `.DS_Store` or `Thumbs.db`. The
  second exclusion list this extension kept — separate from the folder rules above — tested
  unanchored regular expressions against the whole path, so `notes/Thumbs.db_backup/app.ts` or
  `my.DS_Store.md` disappeared with no explanation, and so did every file under such a directory.
  That list is gone: those names are handled by the editor's own excludes when expanding a folder,
  and by ordinary text/binary detection when selected directly.

## [1.6.0]

### Added

- When a document cannot be extracted, the reason is now shown alongside the file name instead
  of only the path, so an encrypted or damaged file is distinguishable from an unsupported one.
- Files that could not be read at all (permissions, a locked file, a path that disappeared) were
  dropped without a trace. They are now reported too.
- Documents in a format the extractor cannot read (`.doc`, `.xls`, `.ppt`, `.odt`, `.ods`,
  `.odp`) are now reported instead of disappearing. They were classified as binary and skipped
  without explanation, so there was no way to tell why one file in a selection went missing.
- A total size limit for a single copy (20 MB). Only a per-file limit existed, so selecting a
  large repository could build one string big enough to exhaust the extension host. The copy now
  stops at the limit, keeps what fits, and reports how many files were left out.

### Changed

- Output order is now deterministic and matches the file tree. Files were emitted in the order
  the filesystem happened to return them, while the tree above them was sorted, so the two
  disagreed and the same selection could produce different output on different machines.
- Lowered the minimum supported VS Code version from 1.96 to **1.74**, widening the range of
  compatible editors and forks. The floor is now set by the manifest itself: 1.74 is the first
  release that derives activation events from the declared commands, which this extension relies
  on. Every API it uses predates that, and the document extractors were verified on the 1.74
  runtime (Node 16.14.2).
- The test suite now runs against both ends of the declared range (1.74 and current stable)
  rather than a single version.

## [1.5.0]

### Fixed

- Files outside any workspace folder were silently skipped. They are now copied, with paths
  relative to their own folder.
- With a multi-root workspace, the "File Structure" tree mixed paths from different roots and
  could show directories that do not exist. Each root now gets its own tree.
- Copying a directory that contained a circular symbolic link recursed until the extension host
  ran out of stack. Symbolic links are no longer followed.
- Files that are not valid UTF-8 (for example CP949/EUC-KR sources) were copied as replacement
  characters. Such files are now decoded through the editor, honouring `files.encoding` and
  `files.autoGuessEncoding`, so the clipboard matches what the editor shows.
- Selecting a folder together with a file inside it copied that file twice.
- Extracted documents leaked WebAssembly memory: every PDF/Office/HWP parse kept its handle
  alive for the lifetime of the window.
- `Dockerfile`, `Makefile` and other extension-less files were never recognised as text.
- Paths in the copied headers used backslashes on Windows; Markdown output now always uses `/`.

### Added

- A damaged PDF that parses with missing pages is now reported instead of being copied as if
  it were complete.
- Progress reporting with cancellation while files are being read and extracted.
- More recognised formats: PowerShell, Batch, TOML, INI, Vue, Svelte, Protobuf, Terraform,
  Makefile, and MSBuild/VSIX XML files (`.csproj`, `.props`, `.targets`, `.vsct`, …).

### Changed

- Skipped and failed files are now reported once at the end of a copy instead of one dialog per
  file.
- Invoked from the keyboard with no explorer selection, the command now copies the active editor
  rather than every visible editor.

## [1.4.0]

- Updated the document extraction engines (`@iyulab/unpdf`, `@iyulab/undoc`, `@iyulab/unhwp`).
  Table rendering in spreadsheet and word-processing documents is more accurate; PDF output is unchanged.
- Declared the license explicitly in the manifest and corrected the bundled license file,
  which still contained the template placeholder instead of the copyright line.

## [1.3.0]

- **Document extraction**: PDF, Office (DOCX/XLSX/PPTX), and HWP/HWPX files are now extracted to Markdown and included in the copy, instead of being skipped as binary.
  - Powered by `@iyulab/unpdf`, `@iyulab/undoc`, `@iyulab/unhwp` (WebAssembly).
  - Extracted Markdown is inserted as-is (no code fence) so pasted content keeps its heading/table/list structure.
  - Document size limit raised to 20 MB (text files remain 3 MB).
- Build now uses webpack (bundles the WASM modules into the extension).

## [1.0.0]

- Initial release
