import type { ProjectFile } from '../types/models';

export interface LuauSymbolExtraction {
  symbols: string[];
  services: string[];
}

export function extractLuauSymbols(content: string): LuauSymbolExtraction {
  const symbols = new Set<string>();
  const services = new Set<string>();

  const fnRegex = /(?:local\s+)?function\s+([a-zA-Z0-9_.:]+)/g;
  let match: RegExpExecArray | null;
  while ((match = fnRegex.exec(content)) !== null) {
    if (match[1]) symbols.add(`fn ${match[1]}`);
  }

  const svcRegex = /game:GetService\(["']([a-zA-Z0-9_]+)["']\)/g;
  while ((match = svcRegex.exec(content)) !== null) {
    if (match[1]) {
      services.add(match[1]);
      symbols.add(`svc ${match[1]}`);
    }
  }

  return {
    symbols: Array.from(symbols).slice(0, 35),
    services: Array.from(services),
  };
}

export function buildRagProjectContext(
  projectName: string,
  architectureSummary: string,
  files: ProjectFile[],
  userQuery: string
): string {
  const queryWords = userQuery
    .toLowerCase()
    .split(/[^a-z0-9_]+/)
    .filter((w) => w.length >= 3);

  const scored = files.map((file) => {
    const pathLower = file.path.toLowerCase();
    const contentLower = file.content.toLowerCase();
    let score = 0;
    for (const word of queryWords) {
      if (pathLower.includes(word)) score += 6;
      if (contentLower.includes(word)) score += 2;
      if (file.symbols.some((s) => s.toLowerCase().includes(word))) score += 4;
    }
    return { file, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const topFiles = scored.slice(0, 6).map((item) => item.file);

  const lines: string[] = [`Project: ${projectName}`];
  if (architectureSummary.trim()) {
    lines.push(`Architecture Summary:\n${architectureSummary.slice(0, 2000)}`);
  }
  for (const f of topFiles) {
    lines.push(
      `--- File: ${f.path} (Simbol: ${f.symbols.slice(0, 12).join(', ') || '-'}) ---\n${f.content.slice(0, 3200)}`
    );
  }
  return lines.join('\n\n');
}

export type RichMessageSegment =
  | { kind: 'text'; content: string }
  | { kind: 'inline_code'; language: string; code: string; lineCount: number }
  | {
      kind: 'downloadable_file';
      fileName: string;
      language: string;
      code: string;
      lineCount: number;
    }
  | { kind: 'gui_preview'; html: string; title: string };

function inferFileName(language: string, code: string, index: number): string {
  const firstLines = code.split('\n').slice(0, 3);
  for (const line of firstLines) {
    const commentMatch = line.match(/^(?:--|\/\/|#)\s*([a-zA-Z0-9_./-]+\.(?:luau|lua|ts|js|json|html|css|txt))/i);
    if (commentMatch?.[1]) {
      const parts = commentMatch[1].split('/');
      return parts[parts.length - 1];
    }
  }
  const cleanLang = (language || 'luau').toLowerCase();
  const ext =
    cleanLang === 'lua' || cleanLang === 'luau'
      ? 'luau'
      : cleanLang === 'typescript' || cleanLang === 'ts'
        ? 'ts'
        : cleanLang === 'javascript' || cleanLang === 'js'
          ? 'js'
          : cleanLang === 'json'
            ? 'json'
            : cleanLang === 'html'
              ? 'html'
              : 'luau';
  return `NexCode_Script_${index}.${ext}`;
}

export function parseRichMessage(raw: string): RichMessageSegment[] {
  if (!raw) return [];
  const fenceRegex = /```([a-zA-Z0-9_-]*)\r?\n([\s\S]*?)```/g;
  const rawSegments: Array<
    | { type: 'text'; text: string }
    | { type: 'code'; lang: string; code: string; lineCount: number }
  > = [];

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = fenceRegex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      rawSegments.push({ type: 'text', text: raw.slice(lastIndex, match.index) });
    }
    const lang = (match[1] || 'luau').trim().toLowerCase();
    const code = match[2].replace(/\n$/, '');
    const lineCount = code.split('\n').length;
    rawSegments.push({ type: 'code', lang, code, lineCount });
    lastIndex = fenceRegex.lastIndex;
  }

  if (lastIndex < raw.length) {
    rawSegments.push({ type: 'text', text: raw.slice(lastIndex) });
  }

  const codeBlocks = rawSegments.filter(
    (s): s is { type: 'code'; lang: string; code: string; lineCount: number } =>
      s.type === 'code' && s.lang !== 'html-preview'
  );
  const hasMultiLongFiles =
    codeBlocks.length >= 2 && codeBlocks.some((b) => b.lineCount >= 100);

  const result: RichMessageSegment[] = [];
  let fileIndex = 1;

  for (const seg of rawSegments) {
    if (seg.type === 'text') {
      if (seg.text.trim()) {
        result.push({ kind: 'text', content: seg.text });
      }
      continue;
    }

    if (seg.lang === 'html-preview') {
      const titleMatch = seg.code.match(/<title>(.*?)<\/title>/i);
      result.push({
        kind: 'gui_preview',
        html: seg.code,
        title: titleMatch?.[1]?.trim() || 'Preview Visual GUI Roblox',
      });
      continue;
    }

    if (seg.lineCount > 150 || (hasMultiLongFiles && seg.lineCount >= 60)) {
      const fileName = inferFileName(seg.lang, seg.code, fileIndex++);
      result.push({
        kind: 'downloadable_file',
        fileName,
        language: seg.lang || 'luau',
        code: seg.code,
        lineCount: seg.lineCount,
      });
    } else {
      result.push({
        kind: 'inline_code',
        language: seg.lang || 'luau',
        code: seg.code,
        lineCount: seg.lineCount,
      });
    }
  }

  return result;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function buildLineNumberedCode(content: string): Array<{ line: number; text: string }> {
  return content.split('\n').map((text, idx) => ({ line: idx + 1, text }));
}
