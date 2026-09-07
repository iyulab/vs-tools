import * as vscode from "vscode";
import * as fs from "fs";
import * as path from "path";
import { getFileFormat } from "./languageExtensions";
import { isDocumentFile, isUnsupportedDocumentFile, extractDocument } from "./documentExtractors";
import { RunNotices, createNotices, describeFailure, buildNoticeMessages } from "./notices";
import { ExcludeMatcher, ExcludeSetting, createExcludeMatcher } from "./exclusions";

const MAX_FILE_SIZE = 3 * 1024 * 1024; // 3 MB (텍스트 파일)
const MAX_DOCUMENT_SIZE = 20 * 1024 * 1024; // 20 MB (PDF/Office/HWP 문서, 원본 바이트 기준)
// 20 MB (한 번의 복사가 모으는 내용의 총량).
// 파일당 한도만 있으면 파일 수에는 제한이 없어, 큰 저장소를 통째로 선택했을 때 문자열 하나가
// 확장 호스트 메모리를 밀어낸다. 이 확장의 용도(LLM 에 붙여넣기)에서 그만한 양은 어차피 쓸 수 없다.
const MAX_TOTAL_SIZE = 20 * 1024 * 1024;

interface FileProcessingResult {
  content: string;
  // markdown 산출물에 실릴 경로. 항상 '/' 구분자를 쓴다.
  relativePath: string;
  // 이 파일의 경로를 해석한 기준 루트. 멀티루트 워크스페이스에서 파일마다 다를 수 있다.
  basePath: string;
  language: string;
  // 'text': 코드/텍스트 파일 → 코드펜스로 감쌈
  // 'document': 추출된 markdown → 펜스 없이 그대로 삽입
  kind: "text" | "document";
}

interface FileTreeNode {
  name: string;
  path: string;
  isDirectory: boolean;
  children: FileTreeNode[];
}

function getSelectedFiles(): vscode.Uri[] {
  // 키보드 단축키로 호출되면 인자가 없다. 포커스가 있는 편집기가 사용자의 의도에 가장 가깝고,
  // 활성 편집기가 없을 때에만 보이는 편집기 전체로 넓힌다.
  const activeTextEditor = vscode.window.activeTextEditor;
  if (activeTextEditor) {
    return [activeTextEditor.document.uri];
  }

  const visibleTextEditors = vscode.window.visibleTextEditors;
  if (visibleTextEditors.length > 0) {
    return visibleTextEditors.map(editor => editor.document.uri);
  }

  // 아무것도 열려 있지 않은 것은 오류가 아니라 "고른 것이 없음"이다 — 빈 선택과 같은 상태이므로
  // 같은 자리에서 같은 방식으로 알린다. 예외로 만들면 바깥 catch 가 붉은 오류 대화상자로 띄워,
  // 탐색기에서 아무것도 고르지 않았을 때(정보 알림)와 같은 상황이 다르게 보고된다.
  return [];
}

function checkFileSize(filePath: string, limit: number, notices: RunNotices): boolean {
  const fileStats = fs.statSync(filePath);
  if (fileStats.size > limit) {
    notices.skippedLarge.push(filePath);
    return false;
  }
  return true;
}

/**
 * 파일의 기준 루트를 정한다.
 * 워크스페이스 밖의 파일도 복사 대상이다 — 그 경우 파일이 있는 디렉터리를 기준으로 삼는다.
 */
function resolveBasePath(uri: vscode.Uri): string {
  const workspaceFolder = vscode.workspace.getWorkspaceFolder(uri);
  if (workspaceFolder) {
    return workspaceFolder.uri.fsPath;
  }
  return fs.statSync(uri.fsPath).isDirectory() ? uri.fsPath : path.dirname(uri.fsPath);
}

/** markdown 산출물의 경로 구분자는 플랫폼과 무관하게 '/' 다. */
function toPosixPath(relativePath: string): string {
  return relativePath.split(path.sep).join("/");
}

/**
 * 텍스트 파일을 읽는다.
 *
 * UTF-8 로 먼저 시도하고, 유효한 UTF-8 이 아니면 VS Code 에 디코딩을 위임한다 —
 * `files.encoding`·`files.autoGuessEncoding` 설정을 존중하므로, 편집기에서 보이는 그대로가
 * 클립보드에 담긴다. (CP949/EUC-KR 로 저장된 파일이 깨져 복사되던 문제.)
 */
async function readTextFile(filePath: string): Promise<string> {
  const buffer = await fs.promises.readFile(filePath);
  try {
    return stripBom(new TextDecoder("utf-8", { fatal: true }).decode(buffer));
  } catch {
    const document = await vscode.workspace.openTextDocument(vscode.Uri.file(filePath));
    return stripBom(document.getText());
  }
}

function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

async function processFile(
  filePath: string,
  basePath: string,
  notices: RunNotices
): Promise<FileProcessingResult | null> {
  const relativePath = toPosixPath(path.relative(basePath, filePath));

  // 1. 문서 형식(PDF/Office/HWP) → WASM 으로 markdown 추출
  if (isDocumentFile(filePath)) {
    try {
      if (!checkFileSize(filePath, MAX_DOCUMENT_SIZE, notices)) {
        return null;
      }
      const { markdown, warning } = await extractDocument(filePath);
      if (warning) {
        notices.incompleteDocuments.push(`${relativePath} (${warning})`);
      }
      return { content: markdown, relativePath, basePath, language: "markdown", kind: "document" };
    } catch (error) {
      console.error(`Error extracting document ${filePath}:`, error);
      // 경로만 알리면 사용자는 무엇을 해야 할지 알 수 없다 — 사유를 함께 싣는다.
      notices.failedDocuments.push(`${relativePath} (${describeFailure(error)})`);
      return null;
    }
  }

  // 2. 문서지만 지원하지 않는 형식 → 이유를 남기고 건너뛴다.
  //    그냥 두면 아래 바이너리 판정에 걸려 아무 설명 없이 사라진다.
  if (isUnsupportedDocumentFile(filePath)) {
    notices.unsupportedDocuments.push(relativePath);
    return null;
  }

  // 3. 텍스트/코드 파일 → 코드펜스로 감쌈
  try {
    if (!checkFileSize(filePath, MAX_FILE_SIZE, notices)) {
      return null;
    }
    const format = getFileFormat(filePath);
    if (format === null) {
      return null;
    }
    const content = await readTextFile(filePath);
    return { content, relativePath, basePath, language: format, kind: "text" };
  } catch (error) {
    console.error(`Error reading file ${filePath}:`, error);
    // 지금까지 이 경로는 아무 흔적 없이 파일을 버렸다(권한·잠긴 파일 등).
    notices.unreadable.push(`${relativePath} (${describeFailure(error)})`);
    return null;
  }
}

function formatContent(result: FileProcessingResult): string {
  // 추출된 문서는 이미 markdown 이므로 펜스 없이 그대로 삽입한다.
  if (result.kind === "document") {
    return `### \`${result.relativePath}\`\n\n${result.content}\n\n`;
  }
  const codeBlock = result.language === 'markdown' ? '``````' : '```';
  return `### \`${result.relativePath}\`\n\n${codeBlock}${result.language}\n${result.content}\n${codeBlock}\n\n`;
}

/**
 * 산출물의 정렬 규칙: 디렉터리 먼저, 그다음 이름순.
 * 파일 수집과 트리 출력이 **같은 비교자**를 써야 본문 순서와 트리가 일치한다.
 * 로케일을 고정하는 이유는 같은 입력이 기계마다 다른 순서로 나오지 않게 하기 위해서다.
 */
function compareEntries(a: { name: string; isDirectory: boolean }, b: { name: string; isDirectory: boolean }): number {
  if (a.isDirectory !== b.isDirectory) {
    return a.isDirectory ? -1 : 1;
  }
  return a.name.localeCompare(b.name, "en");
}

/**
 * 선택된 디렉터리를 펼친다.
 *
 * 여기서 걸러지는 것은 **사용자가 직접 고르지 않은** 파일들뿐이다. 폴더를 골랐다는 것은
 * "이 안에 있는 것들"을 고른 것이지 개별 파일을 하나씩 지목한 것이 아니므로, 편집기가
 * 이미 숨기고 있는 것을 여기에만 되살릴 이유가 없다. 반대로 사용자가 탐색기에서 파일을
 * 직접 골랐다면 그것이 무엇이든 빼지 않는다 — 그 판단은 이미 사용자가 내렸다.
 *
 * @param basePath 제외 glob 을 맞춰볼 기준 루트. VS Code 가 `files.exclude` 를 워크스페이스
 *   폴더 기준으로 해석하는 것과 같은 기준이어야 한다.
 */
function getAllFilesRecursively(directoryPath: string, basePath: string, excludes: ExcludeMatcher): string[] {
  let files: string[] = [];

  // withFileTypes 로 읽어 심링크를 추종하지 않는다 — 순환 심링크에서 무한 재귀했다.
  // readdir 순서는 파일시스템이 정하므로 그대로 쓰면 산출물이 기계마다 달라진다 → 정렬한다.
  const entries = fs.readdirSync(directoryPath, { withFileTypes: true })
    .slice()
    .sort((a, b) => compareEntries(
      { name: a.name, isDirectory: a.isDirectory() },
      { name: b.name, isDirectory: b.isDirectory() }
    ));

  // `when` 조건("같은 이름의 형제가 있을 때에만 숨긴다")은 형제 목록을 요구한다.
  const siblingNames = entries.map(entry => entry.name);

  for (const entry of entries) {
    if (entry.isSymbolicLink()) {
      continue;
    }

    const fullPath = path.join(directoryPath, entry.name);

    // 디렉터리는 자기 경로로 판정한다 — `**/node_modules` 는 그 안의 파일 경로에는
    // 걸리지 않으므로, 여기서 가지치기하지 않으면 제외가 아무 효과도 내지 못한다.
    if (!excludes.isEmpty && excludes.shouldExclude(toPosixPath(path.relative(basePath, fullPath)), siblingNames)) {
      continue;
    }

    if (entry.isDirectory()) {
      files = files.concat(getAllFilesRecursively(fullPath, basePath, excludes));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }

  return files;
}

/**
 * 편집기가 "보이지 않아도 되는 파일"로 이미 알고 있는 것을 읽어 온다.
 *
 * 두 설정을 함께 읽는 이유: `files.exclude` 는 탐색기에서 숨기고(기본값에 `.git` 등),
 * `search.exclude` 는 검색에서 뺀다(기본값에 `node_modules` 등). 어느 한쪽만 읽으면
 * 사용자가 편집기에서 겪는 것과 다른 결과가 나온다.
 *
 * `.gitignore` 는 여기 포함되지 않는다 — 그 파일들은 탐색기에 **보이므로**, 말없이 빠지면
 * 사용자가 고른 것과 복사된 것이 어긋난다. 편집기도 같은 이유로 이 둘을 구분한다.
 */
function readExcludeMatcher(uri: vscode.Uri): ExcludeMatcher {
  return createExcludeMatcher([
    vscode.workspace.getConfiguration("files", uri).get<ExcludeSetting>("exclude"),
    vscode.workspace.getConfiguration("search", uri).get<ExcludeSetting>("exclude")
  ]);
}

function buildFileTree(relativePaths: string[], rootName: string): FileTreeNode {
  const root: FileTreeNode = {
    name: rootName,
    path: '',
    isDirectory: true,
    children: []
  };

  for (const relativePath of relativePaths) {
    const parts = relativePath.split('/');

    let currentNode = root;
    let currentPath = '';

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      currentPath = currentPath ? `${currentPath}/${part}` : part;
      const isLastPart = i === parts.length - 1;

      let existingChild = currentNode.children.find(child => child.name === part);

      if (!existingChild) {
        existingChild = {
          name: part,
          path: currentPath,
          isDirectory: !isLastPart,
          children: []
        };
        currentNode.children.push(existingChild);
      }

      currentNode = existingChild;
    }
  }

  return root;
}

function generateTreeString(node: FileTreeNode, prefix: string = '', isLast: boolean = true): string {
  let result = '';
  const connector = isLast ? '└── ' : '├── ';

  if (node.path !== '') { // Skip root node name
    result += prefix + connector + node.name + '\n';
  }

  const childPrefix = node.path !== '' ? prefix + (isLast ? '    ' : '│   ') : '';
  const sortedChildren = [...node.children].sort(compareEntries);

  sortedChildren.forEach((child, index) => {
    const isChildLast = index === sortedChildren.length - 1;
    result += generateTreeString(child, childPrefix, isChildLast);
  });

  return result;
}

/**
 * 파일 트리를 만든다. 루트가 여럿이면(멀티루트 워크스페이스) 루트별로 하나씩 낸다 —
 * 서로 다른 루트의 상대경로를 한 트리에 섞으면 존재하지 않는 경로가 출력된다.
 */
function generateFileStructure(processedFiles: FileProcessingResult[]): string {
  if (processedFiles.length <= 1) {
    // Single file - no tree needed
    return '';
  }

  const groups = new Map<string, FileProcessingResult[]>();
  for (const file of processedFiles) {
    const group = groups.get(file.basePath);
    if (group) {
      group.push(file);
    } else {
      groups.set(file.basePath, [file]);
    }
  }

  let structure = '## File Structure\n';
  for (const [basePath, files] of groups) {
    const tree = buildFileTree(files.map(file => file.relativePath), path.basename(basePath) || 'project');
    structure += `\`\`\`\n${tree.name}/\n${generateTreeString(tree)}\`\`\`\n\n`;
  }

  return structure;
}

function canonicalPath(filePath: string): string {
  try {
    return fs.realpathSync.native(filePath);
  } catch {
    return path.resolve(filePath);
  }
}

/** 선택 항목을 펼쳐 처리 대상 파일 목록으로 만든다. 같은 파일이 두 번 들어오지 않게 거른다. */
function collectTargets(uris: vscode.Uri[], notices: RunNotices): { filePath: string; basePath: string }[] {
  const targets: { filePath: string; basePath: string }[] = [];
  const seen = new Set<string>();

  for (const uri of uris) {
    let basePath: string;
    let stats: fs.Stats;
    try {
      stats = fs.statSync(uri.fsPath);
      basePath = resolveBasePath(uri);
    } catch (error) {
      console.error(`Error reading path ${uri.fsPath}:`, error);
      notices.unreadable.push(`${path.basename(uri.fsPath)} (${describeFailure(error)})`);
      continue;
    }

    // 직접 고른 파일은 그대로 쓰고, 폴더를 펼칠 때에만 편집기의 제외 설정을 적용한다.
    const filePaths = stats.isDirectory()
      ? getAllFilesRecursively(uri.fsPath, basePath, readExcludeMatcher(uri))
      : [uri.fsPath];
    for (const filePath of filePaths) {
      // 폴더와 그 안의 파일을 함께 선택하면 같은 파일이 두 번 들어온다.
      // realpath 는 파일시스템이 실제로 쓰는 표기로 정규화한다 — 소문자로 접으면
      // 대소문자를 구분하는 파일시스템에서 서로 다른 파일이 하나로 합쳐진다.
      const key = canonicalPath(filePath);
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      targets.push({ filePath, basePath });
    }
  }

  return targets;
}

function reportNotices(notices: RunNotices): void {
  for (const message of buildNoticeMessages(notices, MAX_TOTAL_SIZE)) {
    vscode.window.showWarningMessage(message);
  }
}

export function activate(context: vscode.ExtensionContext) {
  const disposable = vscode.commands.registerCommand(
    "copy-text-selected-files.copyFilesContent",
    async (uri?: vscode.Uri, uris?: vscode.Uri[]) => {
      try {
        const selection = uris ?? (uri ? [uri] : getSelectedFiles());

        if (!selection.length) {
          vscode.window.showInformationMessage("No files selected or open in editor");
          return;
        }

        const notices = createNotices();
        const targets = collectTargets(selection, notices);

        const processedFiles = await vscode.window.withProgress(
          {
            location: vscode.ProgressLocation.Window,
            title: "Copying file contents",
            cancellable: true
          },
          async (progress, token) => {
            const results: FileProcessingResult[] = [];
            let totalSize = 0;
            for (let i = 0; i < targets.length; i++) {
              if (token.isCancellationRequested) {
                return null;
              }
              // 총량 한도에 도달하면 남은 파일은 읽지 않는다. 이미 모은 것은 그대로 복사하고,
              // 몇 개가 빠졌는지 알린다 — 조용히 잘린 복사본이 온전한 것처럼 붙여넣어지는 편이
              // 아무것도 복사되지 않는 것보다 나쁘다.
              if (totalSize >= MAX_TOTAL_SIZE) {
                notices.omittedForTotalSize = targets.length - i;
                break;
              }
              const { filePath, basePath } = targets[i];
              progress.report({ message: `${i + 1}/${targets.length}` });
              const result = await processFile(filePath, basePath, notices);
              if (result) {
                results.push(result);
                totalSize += result.content.length;
              }
            }
            return results;
          }
        );

        if (processedFiles === null) {
          vscode.window.showInformationMessage("Copy cancelled");
          return;
        }

        reportNotices(notices);

        if (processedFiles.length > 0) {
          // Generate file structure if multiple files
          let finalContent = generateFileStructure(processedFiles);

          // Add individual file contents
          for (const file of processedFiles) {
            finalContent += formatContent(file);
          }

          await vscode.env.clipboard.writeText(finalContent);
          const message = processedFiles.length === 1
            ? "1 file copied to clipboard!"
            : `${processedFiles.length} files copied to clipboard!`;
          vscode.window.showInformationMessage(message);
        } else {
          vscode.window.showInformationMessage("No text files found or selected!");
        }
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'An unknown error occurred';
        vscode.window.showErrorMessage(`Error: ${message}`);
      }
    }
  );

  context.subscriptions.push(disposable);
}

export function deactivate() {}
