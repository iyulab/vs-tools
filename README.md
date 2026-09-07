# vs-tools

Editor extensions for copying source files and folder structures to the clipboard as Markdown,
ready to paste into a chat with an LLM.

| Directory | Target | What it does |
|---|---|---|
| [`copy-text-selected-files/`](copy-text-selected-files) | Visual Studio Code | Copies the contents of the selected files, folders, or open editor as Markdown. PDF, Office, and HWP documents are extracted to Markdown instead of being skipped. |
| [`CopyTextInSolutionExeplorer/`](CopyTextInSolutionExeplorer) | Visual Studio 2022+ | The same idea for Solution Explorer: selected files are copied as Markdown headers and code blocks. |
| [`CopyFolderTree/`](CopyFolderTree) | Visual Studio 2022+ | Copies the folder tree of the Solution Explorer selection. |

## Building

- **`copy-text-selected-files`** — `npm install`, then `npm run compile` (bundle),
  `npm run lint`, `npm test` (runs against the minimum supported VS Code version), and
  `npm run verify-extract` (runs the document extractors over the sample files).
- **Visual Studio extensions** — open the solution in each directory with Visual Studio 2022 or
  later and build; the VSIX SDK packages restore from NuGet.

## License

MIT. See [LICENSE](LICENSE).
