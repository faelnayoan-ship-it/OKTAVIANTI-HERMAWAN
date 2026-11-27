import React, { useState } from 'react';
import {
  FileCode2,
  FolderGit2,
  MessageSquareCode,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { EmptyStatePanel, FormattedMarkdownMessage } from '../components/CommonComponents';
import { useWorkspace } from '../context/WorkspaceContext';
import { formatFileSize } from '../lib/luauAnalyzer';
import { analyzeLuauProject } from '../services/aiClient';

export const ProjectsPage: React.FC = () => {
  const {
    projects,
    activeProjectId,
    setActiveProjectId,
    projectFiles,
    createProject,
    addFileToProject,
    removeProjectFile,
    removeProject,
    saveProjectSummary,
    setSelectedProjectId,
    setRoute,
    showToast,
  } = useWorkspace();

  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [filePath, setFilePath] = useState('ServerScriptService/MainServer.luau');
  const [fileContent, setFileContent] = useState('');
  const [auditing, setAuditing] = useState(false);

  const activeProject = projects.find((p) => p.id === activeProjectId) || null;

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await createProject(newName.trim(), newDesc.trim());
    setNewName('');
    setNewDesc('');
    setShowCreateForm(false);
  };

  const handleAddScript = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !filePath.trim() || !fileContent.trim()) return;
    await addFileToProject(activeProject, filePath.trim(), fileContent);
    setFileContent('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeProject) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const content = String(reader.result || '');
      await addFileToProject(activeProject, file.name, content);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAudit = async () => {
    if (!activeProject) return;
    setAuditing(true);
    try {
      const summary = await analyzeLuauProject(
        activeProject.name,
        projectFiles.map((f) => ({ path: f.path, content: f.content, symbols: f.symbols }))
      );
      await saveProjectSummary(activeProject.id, summary);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengaudit proyek.', 'error');
    } finally {
      setAuditing(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold">RAG Workspace Projects</h1>
            <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
              Indeks script Roblox Luau Anda agar AI memahami arsitektur, simbol fungsi, dan
              service antar modul.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 dark:bg-[#06B6D4] px-3.5 py-2 text-xs font-semibold text-white dark:text-slate-950"
          >
            <Plus className="w-4 h-4" />
            Project Baru
          </button>
        </div>

        {showCreateForm && (
          <form
            onSubmit={handleCreateProject}
            className="rounded-xl border border-cyan-500/30 bg-white dark:bg-[#12141A] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium mb-1">Nama Project</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Mis. AnimeRPG Core"
                className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Deskripsi Singkat</label>
              <input
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Combat, Inventory, & DataStore"
                className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-cyan-600 dark:bg-[#06B6D4] px-4 py-2 text-xs font-semibold text-white dark:text-slate-950"
            >
              Simpan Project
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Project List */}
          <div className="lg:col-span-4 space-y-2.5">
            {projects.length === 0 ? (
              <EmptyStatePanel
                icon={<FolderGit2 className="w-5 h-5" />}
                title="Belum Ada Project RAG"
                description="Buat project pertama lalu unggah script .luau untuk pengindeksan konteks AI."
              />
            ) : (
              projects.map((p) => {
                const selected = p.id === activeProject?.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => setActiveProjectId(p.id)}
                    className={`cursor-pointer rounded-xl border p-3.5 transition-colors space-y-1.5 ${
                      selected
                        ? 'border-cyan-500 bg-cyan-500/5 dark:bg-[#1A1E26]'
                        : 'border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] hover:border-cyan-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold truncate">{p.name}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void removeProject(p.id);
                        }}
                        className="text-slate-400 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {p.description && (
                      <p className="text-xs text-slate-500 dark:text-[#9CA3AF] line-clamp-2">
                        {p.description}
                      </p>
                    )}
                    <div className="text-[11px] font-mono text-cyan-600 dark:text-cyan-400 tabular-nums">
                      {p.fileCount} file • {p.symbolCount} simbol
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Active Project Workspace */}
          <div className="lg:col-span-8 space-y-4">
            {activeProject ? (
              <>
                <div className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold">{activeProject.name}</h2>
                    <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
                      {activeProject.description || 'Workspace pengindeksan modul Luau'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={auditing || projectFiles.length === 0}
                      onClick={() => void handleAudit()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-600 dark:text-cyan-300 disabled:opacity-40"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {auditing ? 'Mengaudit...' : 'Audit Arsitektur AI'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProjectId(activeProject.id);
                        setRoute('chat');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 dark:bg-[#06B6D4] px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-950"
                    >
                      <MessageSquareCode className="w-3.5 h-3.5" />
                      Buka di Chat RAG
                    </button>
                  </div>
                </div>

                {/* Add Script to RAG */}
                <form
                  onSubmit={handleAddScript}
                  className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[#9CA3AF]">
                      Tambah Script ke Indeks RAG
                    </h3>
                    <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-2.5 py-1 text-xs font-medium hover:border-cyan-500/40">
                      <Upload className="w-3.5 h-3.5" />
                      Upload .luau/.lua
                      <input
                        type="file"
                        accept=".luau,.lua,.txt"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <input
                    type="text"
                    value={filePath}
                    onChange={(e) => setFilePath(e.target.value)}
                    placeholder="Path script (contoh: ReplicatedStorage/Modules/CombatUtil.luau)"
                    className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 text-xs font-mono"
                  />
                  <textarea
                    rows={4}
                    value={fileContent}
                    onChange={(e) => setFileContent(e.target.value)}
                    placeholder="Tempel kode Luau di sini..."
                    className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] p-3 text-xs font-mono"
                  />
                  <button
                    type="submit"
                    disabled={!fileContent.trim()}
                    className="rounded-lg bg-cyan-600 dark:bg-[#06B6D4] px-4 py-1.5 text-xs font-semibold text-white dark:text-slate-950 disabled:opacity-40"
                  >
                    Indeks Script
                  </button>
                </form>

                {/* Indexed Files */}
                <div className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-4 space-y-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[#9CA3AF]">
                    File Terindeks ({projectFiles.length})
                  </h3>
                  {projectFiles.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
                      Belum ada file di project ini.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {projectFiles.map((f) => (
                        <div
                          key={f.id}
                          className="rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] p-3 flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2 text-xs font-mono font-semibold">
                              <FileCode2 className="w-4 h-4 text-cyan-500 shrink-0" />
                              <span className="truncate">{f.path}</span>
                              <span className="text-[11px] text-slate-400">
                                {formatFileSize(f.content.length)}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {f.symbols.slice(0, 8).map((s) => (
                                <span
                                  key={s}
                                  className="rounded bg-slate-200 dark:bg-[#262B36] px-1.5 py-0.5 text-[10px] font-mono text-slate-700 dark:text-[#D1D5DB]"
                                >
                                  {s}
                                </span>
                              ))}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => void removeProjectFile(activeProject, f)}
                            className="text-slate-400 hover:text-red-400"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Architecture Audit Summary */}
                {activeProject.architectureSummary && (
                  <div className="rounded-xl border border-emerald-500/30 bg-white dark:bg-[#12141A] p-4 space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-500">
                      Laporan Audit Arsitektur AI
                    </h3>
                    <FormattedMarkdownMessage content={activeProject.architectureSummary} />
                  </div>
                )}
              </>
            ) : (
              <EmptyStatePanel
                icon={<FolderGit2 className="w-5 h-5" />}
                title="Pilih atau Buat Project RAG"
                description="Pilih salah satu project di sebelah kiri untuk mengelola file Luau dan audit arsitektur AI."
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
