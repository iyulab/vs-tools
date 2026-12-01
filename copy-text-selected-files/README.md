# Copy Text of Selected Files

<img src="https://raw.githubusercontent.com/iyulab/vs-tools/main/copy-text-selected-files/screenshot.png" width="430" />

This Visual Studio Code extension enables users to directly copy the contents of selected files to the clipboard.
This command can save the selected files to the clipboard as markdown consisting of a header and codeblock.
This is useful for easy pasting into GPT and querying them.

## Features

- **Copy Single File**: Right-click a file in the Explorer panel and choose "Copy Content of Selected Files" to copy its contents to the clipboard.
- **Copy Multiple Files**: Select multiple files (Ctrl+click), right-click on one, and select "Copy Content of Selected Files" to copy their contents. When multiple files are selected, a file structure tree is automatically included at the top.
- **Copy Directory Contents**: Right-click on a directory and choose "Copy Content of Selected Files" to copy the contents of all files within, including subdirectories. What gets left out is decided by your own `files.exclude` and `search.exclude` settings — see **Directory Filtering** below.
- **Document Extraction**: PDF, Office (DOCX / XLSX / PPTX and the legacy DOC / XLS / PPT), and HWP / HWPX files are automatically extracted to Markdown and included in the copy — previously these binary documents were skipped. The extracted Markdown keeps headings, tables, and lists, so it pastes into GPT with its structure intact.

## Usage

### Basic Usage
1. In Visual Studio Code, go to the Explorer view
2. Select one or more files or a directory:
   - **Single file**: Click on a file
   - **Multiple files**: Hold Ctrl and click on multiple files
   - **Directory**: Click on a folder
3. Right-click and select "Copy Content of Selected Files"
4. The content is now copied to your clipboard

### Smart Features
- **File Structure**: Automatically generates a tree structure for multiple files
- **Stable Order**: Files always appear in the same order the tree shows — directories first, then by name — so the same selection produces the same output on any machine
- **File Filtering**: Recognises 30+ languages and formats, and falls back to content analysis for anything else
- **Encoding**: Files that are not valid UTF-8 are decoded through the editor, so the copy matches what you see. Legacy encodings (CP949, Shift_JIS, …) are detected when `files.autoGuessEncoding` is enabled, or you can set `files.encoding` for the workspace
- **Size Limits**: Text files over 3MB and documents over 20MB are skipped; a single copy stops at 20MB in total. Whatever was skipped or left out is reported once at the end
- **Directory Filtering**: When you select a folder, its contents are filtered by your editor's own
  `files.exclude` and `search.exclude` settings — the same rules that hide entries from the Explorer and
  from search, so nothing is hidden by a second set of rules you cannot see. Files you select **directly**
  are never filtered, whatever their name. `.gitignore` is deliberately not consulted: those files are
  visible in the Explorer, so dropping them would not match what you picked. To leave build output out of a
  folder copy, add it where you would anyway — e.g. `"search.exclude": { "**/dist": true }`
- **Progress Feedback**: Shows progress while reading, can be cancelled, and reports the number of files processed ("5 files copied to clipboard!")

## Examples

### Single File
When selecting a single file, only the file content is copied:

````
### `index.html`

```html
<!DOCTYPE html>
<html lang="en">
<body>
<h1>hello world</h1>
</body>
</html>
```
````

### Multiple Files or Directory
When selecting multiple files or a directory, a file structure is automatically included:

````
## File Structure
```
my-project/
├── index.html
├── src/
│   ├── global.scss
│   ├── components/
│   │   ├── header.vue
│   │   └── footer.vue
│   └── utils/
│       └── helpers.js
└── package.json
```

### `index.html`

```html
<!DOCTYPE html>
<html lang="en">
<body>
<h1>hello world</h1>
</body>
</html>
```

### `src/global.scss`

```scss
body {
  font-family: Arial, sans-serif;
  margin: 0;
  padding: 0;
  background-color: #f4f4f4;
}
```

### `src/components/header.vue`

```vue
<template>
  <header>Header Component</header>
</template>
```

### `src/components/footer.vue`

```vue
<template>
  <footer>Footer Component</footer>
</template>
```

### `src/utils/helpers.js`

```javascript
export function formatDate(date) {
  return date.toISOString().split('T')[0];
}
```

### `package.json`

```json
{
  "name": "my-project",
  "version": "1.0.0"
}
```
````

## Keyboard Shortcuts

- **Copy Content of Selected Files**: `Ctrl+Alt+C`
  - Works with any selection in the Explorer view (single file, multiple files, or directories)
  - You can customize this shortcut in VS Code: File > Preferences > Keyboard Shortcuts, then search for "Copy Content of Selected Files"

## Supported File Types

The extension intelligently detects and processes text-based files:

- **Programming Languages**: TypeScript, JavaScript, Python, Java, C/C++, C#, Go, Rust, Ruby, PHP, Swift, Kotlin
- **Web Technologies**: HTML, CSS, SCSS, Less, Vue, Svelte
- **Data Formats**: JSON, YAML, TOML, INI, XML (including `.csproj`, `.props`, `.targets`, `.resx`), GraphQL, Protobuf
- **Documentation**: Markdown, Plain Text
- **Scripts**: Shell scripts, PowerShell, Batch, SQL, Dockerfile, Makefile, Terraform
- **Documents (extracted to Markdown)**: PDF, Word (DOCX, DOC), Excel (XLSX, XLS), PowerPoint (PPTX, PPT), HWP, HWPX
- **Not extractable**: OpenDocument (`.odt`, `.ods`, `.odp`) and the pre-1997 Word 6.0/95 and Excel 5.0/95 layouts (they also use `.doc` / `.xls`, and are reported as a failure naming the format). These are reported rather than silently skipped — save them as one of the formats above to include them
- **Binary Detection**: Automatically skips other binary files using smart content analysis

## Requirements

Visual Studio Code **1.74** or later. Every API this extension uses predates 1.74, and the
document extractors are verified against that runtime, so it also installs on VS Code-based
editors that track an older base.

## Installation

1. Open Visual Studio Code.
2. Press `Ctrl+P` to open the Quick Open dialog.
3. Type `ext install iyulab.copy-text-selected-files` and press Enter.
4. Click on Install and then on Enable.
