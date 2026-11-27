import React, { useEffect, useMemo, useState } from 'react';
import {
  Code2,
  Copy,
  Download,
  History,
  Lock,
  Save,
  X,
} from 'lucide-react';
import { EmptyStatePanel } from '../components/CommonComponents';
import { useWorkspace } from '../context/WorkspaceContext';
import { buildLineNumberedCode } from '../lib/luauAnalyzer';
import { downloadScriptFile } from '../lib/scriptExport';
import { fetchRepoFileVersions } from '../services/firestoreService';
import type { RepoFileVersion } from '../types/models';

export const CodeEditorPage: React.FC = () => {
  const { activeEditorFile, saveEditorCommit, setRoute, showToast } = useWorkspace();
  const [content, setContent] = useState(activeEditorFile?.content || '');
  const [gutterMode, setGutterMode] = useState(false);
  const [commitMessage, setCommitMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [versions, setVersions] = useState<RepoFileVersion[]>([]);
  const [loadingVersions, setLoadingVersions] = useState(false);

  useEffect(() => {
    setContent(activeEditorFile?.content || '');
  }, [activeEditorFile]);

  const numberedLines = useMemo(() => buildLineNumberedCode(content), [content]);

  if (!activeEditorFile) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <EmptyStatePanel
          icon={<Code2 className="w-5 h-5" />}
          title="Belum Ada File Dibuka"
          description="Pilih script dari Script Vault, Explore Public, atau klik tombol Editor pada kode yang dihasilkan AI Chat."
          action={
            <button
              type="button"
              onClick={() => setRoute('vault')}
              className="rounded-lg bg-cyan-600 dark:bg-[#06B6D4] px-4 py-2 text-xs font-semibold text-white dark:text-slate-950"
            >
              Buka Script Vault
            </button>
          }
        />
      </div>
    );
  }

  const handleSaveCommit = async () => {
    if (activeEditorFile.readOnly) return;
    setSaving(true);
    try {
      await saveEditorCommit(
        content,
        commitMessage.trim() || `Update v${activeEditorFile.version + 1}`
      );
      setCommitMessage('');
    } finally {
      setSaving(false);
    }
  };

  const openHistory = async () => {
    if (activeEditorFile.repoId === '__generated__') {
      showToast('Snippet AI sementara tidak memiliki riwayat commit cloud.', 'info');
      return;
    }
    setHistoryOpen(true);
    setLoadingVersions(true);
    try {
      const list = await fetchRepoFileVersions(activeEditorFile.repoId, activeEditorFile.fileId);
      setVersions(list);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat riwayat versi.', 'error');
    } finally {
      setLoadingVersions(false);
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Editor Header */}
      <div className="shrink-0 border-b border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-mono font-bold truncate">{activeEditorFile.path}</span>
            <span className="rounded bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 px-1.5 py-0.5 text-[11px] font-mono tabular-nums">
              v{activeEditorFile.version}
            </span>
            {activeEditorFile.readOnly && (
              <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 text-amber-500 px-1.5 py-0.5 text-[11px] font-mono">
                <Lock className="w-3 h-3" /> Read-Only
              </span>
            )}
          </div>
          <div className="text-xs text-slate-500 dark:text-[#9CA3AF]">
            {activeEditorFile.repoName} • {numberedLines.length} baris
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setGutterMode((v) => !v)}
            className="rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-2.5 py-1.5 text-xs font-medium"
          >
            {gutterMode ? 'Mode Edit' : 'Line Gutter'}
          </button>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(content);
              showToast('Kode disalin.', 'success');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-2.5 py-1.5 text-xs font-medium"
          >
            <Copy className="w-3.5 h-3.5" />
            Salin
          </button>
          <button
            type="button"
            onClick={() => {
              const name = activeEditorFile.path.split('/').pop() || 'Script.luau';
              downloadScriptFile(name, content);
              showToast(`Mengunduh ${name}`, 'success');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-2.5 py-1.5 text-xs font-medium"
          >
            <Download className="w-3.5 h-3.5" />
            Unduh
          </button>
          {activeEditorFile.repoId !== '__generated__' && (
            <button
              type="button"
              onClick={() => void openHistory()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-2.5 py-1.5 text-xs font-medium"
            >
              <History className="w-3.5 h-3.5" />
              Revisi
            </button>
          )}
        </div>
      </div>

      {/* Code Canvas */}
      <div className="flex-1 min-h-0 overflow-hidden bg-slate-950">
        {gutterMode || activeEditorFile.readOnly ? (
          <div className="h-full overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-200">
            {numberedLines.map((item) => (
              <div key={item.line} className="flex">
                <span className="w-12 shrink-0 select-none text-right pr-4 text-slate-600 tabular-nums">
                  {item.line}
                </span>
                <span className="whitespace-pre">{item.text || ' '}</span>
              </div>
            ))}
          </div>
        ) : (
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            spellCheck={false}
            className="w-full h-full resize-none bg-slate-950 text-slate-100 p-4 font-mono text-xs leading-relaxed focus:outline-none"
          />
        )}
      </div>

      {/* Commit Bar */}
      {!activeEditorFile.readOnly && (
        <div className="shrink-0 border-t border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] px-4 py-2.5 flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={commitMessage}
            onChange={(e) => setCommitMessage(e.target.value)}
            placeholder={`Pesan commit untuk v${activeEditorFile.version + 1}...`}
            className="flex-1 min-w-[200px] rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-1.5 text-xs"
          />
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveCommit()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 dark:bg-[#06B6D4] px-4 py-1.5 text-xs font-semibold text-white dark:text-slate-950 disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Menyimpan...' : 'Commit & Simpan'}
          </button>
        </div>
      )}

      {/* Version History Modal */}
      {historyOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-xl border border-[#262B36] bg-[#12141A] p-5 space-y-4 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Riwayat Revisi Script</h3>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2">
              {loadingVersions ? (
                <p className="text-xs text-[#9CA3AF]">Memuat versi...</p>
              ) : versions.length === 0 ? (
                <p className="text-xs text-[#9CA3AF]">Belum ada snapshot revisi tersimpan.</p>
              ) : (
                versions.map((ver) => (
                  <div
                    key={ver.id}
                    className="rounded-lg border border-[#262B36] bg-[#1A1E26] p-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-mono font-semibold text-cyan-400">
                        v{ver.version} — {ver.commitMessage}
                      </div>
                      <div className="text-[11px] text-[#9CA3AF]">{ver.path}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setContent(ver.content);
                        setHistoryOpen(false);
                        showToast(`Memuat konten versi v${ver.version}`, 'info');
                      }}
                      className="rounded bg-cyan-500/20 px-2.5 py-1 text-xs font-medium text-cyan-300"
                    >
                      Muat
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
