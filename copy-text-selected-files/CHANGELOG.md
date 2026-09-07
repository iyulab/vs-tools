# Change Log

All notable changes to the "copy-text-selected-files" extension will be documented in this file.

Check [Keep a Changelog](http://keepachangelog.com/) for recommendations on how to structure this file.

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

## [Unreleased]

- Initial release