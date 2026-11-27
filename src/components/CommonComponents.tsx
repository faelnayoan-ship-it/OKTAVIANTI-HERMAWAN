import React, { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode2,
  Maximize2,
  Package,
  Sparkles,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { parseRichMessage } from '../lib/luauAnalyzer';
import { downloadScriptFile, downloadScriptsZip } from '../lib/scriptExport';

function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-[#1A1E26] font-mono text-[12px] text-cyan-700 dark:text-cyan-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const PlainMarkdownBlock: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-slate-800 dark:text-[#E5E7EB]">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;
        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={idx} className="text-sm font-bold text-slate-900 dark:text-white pt-1">
              {renderInlineFormatting(trimmed.slice(4))}
            </h4>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h3 key={idx} className="text-base font-bold text-slate-900 dark:text-white pt-1.5">
              {renderInlineFormatting(trimmed.slice(3))}
            </h3>
          );
        }
        if (trimmed.startsWith('# ')) {
          return (
            <h2 key={idx} className="text-lg font-bold text-slate-900 dark:text-white pt-2">
              {renderInlineFormatting(trimmed.slice(2))}
            </h2>
          );
        }
        if (/^[-*]\s+/.test(trimmed)) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-cyan-500 mt-1 text-xs">•</span>
              <span className="flex-1">{renderInlineFormatting(trimmed.replace(/^[-*]\s+/, ''))}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineFormatting(line)}</p>;
      })}
    </div>
  );
};

const CodeSnippetCard: React.FC<{
  language: string;
  code: string;
  lineCount: number;
}> = ({ language, code, lineCount }) => {
  const { openInEditor, showToast } = useWorkspace();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    showToast('Kode disalin ke clipboard.', 'success');
    setTimeout(() => setCopied(false), 1800);
  };

  const handleOpenEditor = () => {
    openInEditor({
      repoId: '__generated__',
      fileId: `snippet_${Date.now()}`,
      path: `GeneratedSnippet.${language === 'lua' || language === 'luau' ? 'luau' : language}`,
      content: code,
      version: 1,
      readOnly: true,
      repoName: 'AI Generated Artifact',
    });
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-slate-950 overflow-hidden my-2">
      <div className="flex items-center justify-between px-3 py-2 bg-[#12141A] border-b border-[#262B36] text-xs">
        <div className="flex items-center gap-2 text-[#9CA3AF]">
          <Code2 className="w-3.5 h-3.5 text-cyan-400" />
          <span className="font-mono uppercase text-cyan-300">{language}</span>
          <span className="text-[#6B7280] tabular-nums">({lineCount} baris)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleOpenEditor}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#1A1E26] text-[#D1D5DB] hover:text-cyan-300 transition-colors"
          >
            <ExternalLink className="w-3 h-3" />
            Editor
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#1A1E26] text-[#D1D5DB] hover:text-white transition-colors"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            {copied ? 'Disalin' : 'Salin'}
          </button>
        </div>
      </div>
      <pre className="p-3.5 overflow-x-auto text-xs font-mono leading-relaxed text-slate-200">
        <code>{code}</code>
      </pre>
    </div>
  );
};

const DownloadableScriptCard: React.FC<{
  fileName: string;
  language: string;
  code: string;
  lineCount: number;
}> = ({ fileName, language, code, lineCount }) => {
  const { openInEditor, showToast } = useWorkspace();

  return (
    <div className="my-2 rounded-xl border border-cyan-500/30 bg-cyan-500/5 dark:bg-[#12141A] p-3.5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-lg bg-cyan-500/15 text-cyan-500 flex items-center justify-center shrink-0">
          <FileCode2 className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold font-mono truncate text-slate-900 dark:text-white">
            {fileName}
          </div>
          <div className="text-xs text-slate-500 dark:text-[#9CA3AF] tabular-nums">
            {language.toUpperCase()} • {lineCount} baris • Siap ekspor ke Roblox Studio
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() =>
            openInEditor({
              repoId: '__generated__',
              fileId: `file_${Date.now()}`,
              path: fileName,
              content: code,
              version: 1,
              readOnly: true,
              repoName: 'AI Generated Script',
            })
          }
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#1A1E26] px-2.5 py-1.5 text-xs font-medium hover:border-cyan-500/40"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Buka Editor
        </button>
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(code);
            showToast(`Isi ${fileName} disalin.`, 'success');
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#1A1E26] px-2.5 py-1.5 text-xs font-medium"
        >
          <Copy className="w-3.5 h-3.5" />
          Salin
        </button>
        <button
          type="button"
          onClick={() => {
            downloadScriptFile(fileName, code);
            showToast(`Mengunduh ${fileName}`, 'success');
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 dark:bg-[#06B6D4] px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-950 hover:bg-cyan-500"
        >
          <Download className="w-3.5 h-3.5" />
          Unduh
        </button>
      </div>
    </div>
  );
};

const GuiPreviewCard: React.FC<{ html: string; title: string }> = ({ html, title }) => {
  const { sendGuiConceptToImageStudio } = useWorkspace();
  const [visible, setVisible] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);

  return (
    <>
      <div className="my-2 rounded-xl border border-emerald-500/30 bg-white dark:bg-[#12141A] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-100 dark:bg-[#1A1E26] border-b border-slate-200 dark:border-[#262B36]">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <Eye className="w-4 h-4" />
            <span>{title}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => sendGuiConceptToImageStudio(html, title)}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 hover:bg-cyan-500/25"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Buat konsep di Image Studio
            </button>
            <button
              type="button"
              onClick={() => setFullscreen(true)}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-slate-600 dark:text-[#D1D5DB] hover:bg-slate-200 dark:hover:bg-[#262B36]"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setVisible((v) => !v)}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-slate-600 dark:text-[#D1D5DB] hover:bg-slate-200 dark:hover:bg-[#262B36]"
            >
              {visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
        {visible && (
          <iframe
            title={title}
            sandbox=""
            srcDoc={html}
            className="w-full h-64 bg-[#0B0E17] border-0"
          />
        )}
      </div>

      {fullscreen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-5xl h-[82vh] rounded-xl border border-[#262B36] bg-[#12141A] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#262B36]">
              <span className="text-sm font-semibold text-white">{title}</span>
              <button
                type="button"
                onClick={() => setFullscreen(false)}
                className="p-1 rounded hover:bg-[#1A1E26] text-slate-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <iframe title={`${title} Fullscreen`} sandbox="" srcDoc={html} className="flex-1 w-full bg-[#0B0E17]" />
          </div>
        </div>
      )}
    </>
  );
};

export const FormattedMarkdownMessage: React.FC<{ content: string }> = ({ content }) => {
  const { showToast } = useWorkspace();
  const segments = useMemo(() => parseRichMessage(content), [content]);
  const downloadableFiles = useMemo(
    () =>
      segments.filter(
        (s): s is Extract<typeof s, { kind: 'downloadable_file' }> =>
          s.kind === 'downloadable_file'
      ),
    [segments]
  );

  return (
    <div className="space-y-2">
      {segments.map((seg, idx) => {
        if (seg.kind === 'text') {
          return <PlainMarkdownBlock key={idx} content={seg.content} />;
        }
        if (seg.kind === 'inline_code') {
          return (
            <CodeSnippetCard
              key={idx}
              language={seg.language}
              code={seg.code}
              lineCount={seg.lineCount}
            />
          );
        }
        if (seg.kind === 'downloadable_file') {
          return (
            <DownloadableScriptCard
              key={idx}
              fileName={seg.fileName}
              language={seg.language}
              code={seg.code}
              lineCount={seg.lineCount}
            />
          );
        }
        return <GuiPreviewCard key={idx} html={seg.html} title={seg.title} />;
      })}

      {downloadableFiles.length >= 2 && (
        <div className="pt-1">
          <button
            type="button"
            onClick={async () => {
              await downloadScriptsZip(
                'NexCode_Luau_Bundle.zip',
                downloadableFiles.map((f) => ({ fileName: f.fileName, content: f.code }))
              );
              showToast('Bundel ZIP script berhasil diunduh.', 'success');
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-600 dark:text-cyan-300 hover:bg-cyan-500/20"
          >
            <Package className="w-4 h-4" />
            Unduh Semua ({downloadableFiles.length} Script) sebagai .ZIP
          </button>
        </div>
      )}
    </div>
  );
};

export const EmptyStatePanel: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="rounded-xl border border-dashed border-slate-300 dark:border-[#262B36] bg-white/60 dark:bg-[#12141A]/60 p-8 text-center flex flex-col items-center justify-center gap-3">
    <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-[#1A1E26] text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
      {icon}
    </div>
    <div className="space-y-1 max-w-md">
      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">{description}</p>
    </div>
    {action}
  </div>
);
