export type ExportScope = 'all' | 'frontend_server' | 'backend' | 'config';
export type ExportFormat = 'txt' | 'md' | 'json';

export interface SourceBundleFile {
  path: string;
  content: string;
  lines: number;
  bytes: number;
  ext: string;
  group?: 'frontend' | 'server' | 'backend' | 'config';
}

export interface SourceBundlePayload {
  appName: string;
  exportedAt: string;
  scope: ExportScope;
  totalSourceFiles: number;
  totalLines: number;
  totalBytes: number;
  binaryAssets?: Array<{ path: string; bytes: number; ext: string; group?: string }>;
  files: SourceBundleFile[];
}

export interface SourceChunk {
  index: number;
  total: number;
  label: string;
  fileCount: number;
  charCount: number;
  filePaths: string[];
  content: string;
}

export const EXPORT_SCOPE_OPTIONS: Array<{ id: ExportScope; label: string; shortLabel: string }> = [
  { id: 'all', label: 'Toàn bộ dự án', shortLabel: 'Tất cả' },
  { id: 'frontend_server', label: 'Frontend & Server', shortLabel: 'Frontend/Server' },
  { id: 'backend', label: 'Backend Python & Docker', shortLabel: 'Backend' },
  { id: 'config', label: 'Cấu hình & Docker', shortLabel: 'Cấu hình' },
];

export function formatSingleFileEntry(file: SourceBundleFile, format: ExportFormat): string {
  if (format === 'md') {
    const fence = file.content.includes('```') ? '````' : '```';
    return `## FILE: ${file.path}\n${fence}${file.ext}\n${file.content}\n${fence}\n`;
  }
  return [
    '================================================================================',
    `FILE: ${file.path} (${file.lines} lines | ${file.bytes} bytes)`,
    '================================================================================',
    file.content,
    '',
  ].join('\n');
}

export function formatBundleAsText(payload: SourceBundlePayload, format: ExportFormat): string {
  if (format === 'json') {
    return JSON.stringify(payload, null, 2);
  }
  if (format === 'md') {
    const header = [
      `# SOVEREIGN AI STUDIO — MÃ NGUỒN GỐC TRỌN FILE`,
      `- Scope: ${payload.scope}`,
      `- Exported at: ${payload.exportedAt}`,
      `- Total source files: ${payload.totalSourceFiles}`,
      `- Total lines: ${payload.totalLines}`,
      `- Total size: ${(payload.totalBytes / 1024).toFixed(1)} KB`,
      '',
      '## Danh sách file mã nguồn',
      ...payload.files.map((f) => `- \`${f.path}\` (${f.lines} lines)`),
      '',
    ].join('\n');
    const body = payload.files.map((f) => formatSingleFileEntry(f, 'md')).join('\n');
    return `${header}\n${body}`;
  }

  const treeSummary = payload.files.map((f) => `  - ${f.path} (${f.lines} lines, ${f.bytes} bytes)`).join('\n');
  const header = [
    '================================================================================',
    'SOVEREIGN AI STUDIO (sovereig.ai.studio) — MÃ NGUỒN GỐC TRỌN FILE',
    `Scope       : ${payload.scope}`,
    `Exported At : ${payload.exportedAt}`,
    `Source Files: ${payload.totalSourceFiles} files | ${payload.totalLines} lines | ${(payload.totalBytes / 1024).toFixed(1)} KB`,
    '================================================================================',
    '',
    '[CÂY THƯ MỤC MÃ NGUỒN]',
    treeSummary,
    '',
  ].join('\n');
  const body = payload.files.map((f) => formatSingleFileEntry(f, 'txt')).join('\n');
  return `${header}\n${body}`;
}

export function buildFileBoundaryChunks(
  payload: SourceBundlePayload,
  format: ExportFormat = 'txt',
  maxChunkChars = 250000
): SourceChunk[] {
  const rawChunks: Array<{ filePaths: string[]; parts: string[]; charCount: number }> = [];
  let currentFiles: string[] = [];
  let currentParts: string[] = [];
  let currentLen = 0;

  const flush = () => {
    if (currentParts.length > 0) {
      rawChunks.push({
        filePaths: currentFiles,
        parts: currentParts,
        charCount: currentLen,
      });
      currentFiles = [];
      currentParts = [];
      currentLen = 0;
    }
  };

  for (const file of payload.files) {
    const entryText =
      format === 'json'
        ? JSON.stringify(file, null, 2)
        : formatSingleFileEntry(file, format === 'md' ? 'md' : 'txt');

    if (currentLen > 0 && currentLen + entryText.length > maxChunkChars) {
      flush();
    }

    currentFiles.push(file.path);
    currentParts.push(entryText);
    currentLen += entryText.length;

    if (currentLen >= maxChunkChars) {
      flush();
    }
  }
  flush();

  const total = rawChunks.length || 1;
  if (rawChunks.length === 0) {
    return [
      {
        index: 1,
        total: 1,
        label: 'Không có tệp phù hợp',
        fileCount: 0,
        charCount: 0,
        filePaths: [],
        content: '',
      },
    ];
  }

  return rawChunks.map((chunk, idx) => {
    const partNum = idx + 1;
    const firstFile = chunk.filePaths[0];
    const lastFile = chunk.filePaths[chunk.filePaths.length - 1];
    const header =
      format === 'json'
        ? ''
        : `/* === PHẦN ${partNum}/${total} (${chunk.filePaths.length} files: ${firstFile}${chunk.filePaths.length > 1 ? ` -> ${lastFile}` : ''}) === */\n\n`;
    const body =
      format === 'json'
        ? `{\n  "part": ${partNum},\n  "totalParts": ${total},\n  "scope": "${payload.scope}",\n  "files": [\n${chunk.parts.join(',\n')}\n  ]\n}`
        : `${header}${chunk.parts.join('\n')}`;

    return {
      index: partNum,
      total,
      label: chunk.filePaths.length === 1 ? firstFile : `${firstFile} … ${lastFile}`,
      fileCount: chunk.filePaths.length,
      charCount: body.length,
      filePaths: chunk.filePaths,
      content: body,
    };
  });
}

export async function fetchSourceBundleJson(scope: ExportScope = 'all'): Promise<SourceBundlePayload> {
  const res = await fetch(`/api/export/full-source-bundle?scope=${encodeURIComponent(scope)}&format=json`);
  if (!res.ok) {
    throw new Error(`Không thể tải mã nguồn (HTTP ${res.status})`);
  }
  return res.json();
}

export async function copyTextResilient(text: string): Promise<{ ok: boolean; method?: 'clipboard' | 'execCommand'; reason?: string }> {
  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return { ok: true, method: 'clipboard' };
    } catch {
      // Fall through to legacy textarea selection copy
    }
  }

  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.left = '-9999px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      textarea.setSelectionRange(0, text.length);
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      if (copied) {
        return { ok: true, method: 'execCommand' };
      }
      return { ok: false, reason: 'Trình duyệt từ chối sao chép khối dữ liệu lớn vào clipboard.' };
    } catch (err: any) {
      return { ok: false, reason: err?.message || 'Clipboard bị giới hạn trong khung xem trước.' };
    }
  }

  return { ok: false, reason: 'Môi trường hiện tại không hỗ trợ clipboard.' };
}

export function triggerFileDownload(url: string, filename?: string): void {
  const anchor = document.createElement('a');
  anchor.href = url;
  if (filename) {
    anchor.download = filename;
  }
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export function getExportDownloadUrl(
  type: 'bundle' | 'zip',
  scope: ExportScope = 'all',
  format: ExportFormat = 'txt'
): { url: string; filename: string } {
  const dateTag = new Date().toISOString().slice(0, 10);
  const scopePrefix = scope === 'all' ? 'FULL' : scope.toUpperCase();
  if (type === 'zip') {
    return {
      url: `/api/export/full-source-zip?scope=${encodeURIComponent(scope)}`,
      filename: `SOVEREIGN_AI_${scopePrefix}_APP_${dateTag}.zip`,
    };
  }
  return {
    url: `/api/export/full-source-bundle?scope=${encodeURIComponent(scope)}&format=${encodeURIComponent(format)}&download=true`,
    filename: `SOVEREIGN_AI_${scopePrefix}_SOURCE_${dateTag}.${format}`,
  };
}
