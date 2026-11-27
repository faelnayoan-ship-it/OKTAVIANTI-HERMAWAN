import React, { useState } from 'react';
import {
  Archive,
  Code2,
  Copy,
  FileCode2,
  Globe,
  Lock,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { EmptyStatePanel } from '../components/CommonComponents';
import { useWorkspace } from '../context/WorkspaceContext';
import type { RepoCategory, RepoVisibility } from '../types/models';

const CATEGORIES: RepoCategory[] = ['Systems', 'UI', 'DataStore', 'Combat', 'Economy'];

export const VaultPage: React.FC = () => {
  const {
    myRepos,
    activeRepoId,
    setActiveRepoId,
    repoFiles,
    createVaultRepo,
    toggleRepoVis,
    rotateRepoToken,
    removeRepo,
    addFileToRepo,
    openInEditor,
    showToast,
  } = useWorkspace();

  const [showCreate, setShowCreate] = useState(false);
  const [repoName, setRepoName] = useState('');
  const [repoDesc, setRepoDesc] = useState('');
  const [repoCat, setRepoCat] = useState<RepoCategory>('Systems');
  const [repoVis, setRepoVis] = useState<RepoVisibility>('private');

  const [scriptPath, setScriptPath] = useState('ReplicatedStorage/NewModule.luau');
  const [scriptContent, setScriptContent] = useState(
    '--!strict\nlocal Module = {}\n\nfunction Module.Init()\n\tprint("Initialized")\nend\n\nreturn Module'
  );

  const activeRepo = myRepos.find((r) => r.id === activeRepoId) || null;

  const handleCreateRepo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoName.trim()) return;
    await createVaultRepo({
      name: repoName.trim(),
      description: repoDesc.trim(),
      category: repoCat,
      visibility: repoVis,
    });
    setRepoName('');
    setRepoDesc('');
    setShowCreate(false);
  };

  const handleAddScript = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRepo || !scriptPath.trim()) return;
    await addFileToRepo(activeRepo, scriptPath.trim(), scriptContent);
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold">Script Vault</h1>
            <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
              Simpan modul Luau berversi dengan kontrol visibilitas Private/Public dan Share Link.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 dark:bg-[#06B6D4] px-3.5 py-2 text-xs font-semibold text-white dark:text-slate-950"
          >
            <Plus className="w-4 h-4" />
            Repository Baru
          </button>
        </div>

        {showCreate && (
          <form
            onSubmit={handleCreateRepo}
            className="rounded-xl border border-cyan-500/30 bg-white dark:bg-[#12141A] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium mb-1">Nama Repository</label>
              <input
                type="text"
                required
                value={repoName}
                onChange={(e) => setRepoName(e.target.value)}
                placeholder="InventorySystemV2"
                className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Deskripsi</label>
              <input
                type="text"
                value={repoDesc}
                onChange={(e) => setRepoDesc(e.target.value)}
                placeholder="Modular inventory dengan DataStore"
                className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium mb-1">Kategori</label>
                <select
                  value={repoCat}
                  onChange={(e) => setRepoCat(e.target.value as RepoCategory)}
                  className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-2 py-2 text-xs"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Visibilitas</label>
                <select
                  value={repoVis}
                  onChange={(e) => setRepoVis(e.target.value as RepoVisibility)}
                  className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-2 py-2 text-xs"
                >
                  <option value="private">Private</option>
                  <option value="public">Public</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              className="rounded-lg bg-cyan-600 dark:bg-[#06B6D4] px-4 py-2 text-xs font-semibold text-white dark:text-slate-950"
            >
              Buat Repository
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Repo list */}
          <div className="lg:col-span-4 space-y-2.5">
            {myRepos.length === 0 ? (
              <EmptyStatePanel
                icon={<Archive className="w-5 h-5" />}
                title="Vault Masih Kosong"
                description="Buat repository untuk menyimpan script Luau Anda dengan version control."
              />
            ) : (
              myRepos.map((repo) => {
                const selected = repo.id === activeRepo?.id;
                return (
                  <div
                    key={repo.id}
                    onClick={() => setActiveRepoId(repo.id)}
                    className={`cursor-pointer rounded-xl border p-3.5 space-y-1.5 transition-colors ${
                      selected
                        ? 'border-cyan-500 bg-cyan-500/5 dark:bg-[#1A1E26]'
                        : 'border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] hover:border-cyan-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold truncate">{repo.name}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-mono uppercase ${
                          repo.visibility === 'public'
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : 'bg-slate-200 dark:bg-[#262B36] text-slate-600 dark:text-[#9CA3AF]'
                        }`}
                      >
                        {repo.visibility}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-[#9CA3AF] line-clamp-2">
                      {repo.description || 'Tanpa deskripsi'}
                    </p>
                    <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                      {repo.category} • ★ {repo.starsCount} • Fork {repo.forksCount}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Active Repo Details */}
          <div className="lg:col-span-8 space-y-4">
            {activeRepo ? (
              <>
                <div className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold">{activeRepo.name}</h2>
                      <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
                        {activeRepo.description || 'Repository Script Vault'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void toggleRepoVis(activeRepo)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-2.5 py-1.5 text-xs font-medium"
                      >
                        {activeRepo.visibility === 'public' ? (
                          <Globe className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Lock className="w-3.5 h-3.5 text-amber-500" />
                        )}
                        Ubah ke {activeRepo.visibility === 'public' ? 'Private' : 'Public'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void removeRepo(activeRepo.id)}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-[#262B36] text-red-500 hover:bg-red-500/10"
                        title="Hapus Repository"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 border border-slate-200 dark:border-[#262B36] text-xs font-mono">
                    <span className="truncate text-slate-600 dark:text-[#D1D5DB]">
                      nexcode://share/{activeRepo.shareToken}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(
                            `nexcode://share/${activeRepo.shareToken}`
                          );
                          showToast('Share link disalin.', 'success');
                        }}
                        className="inline-flex items-center gap-1 text-cyan-500 hover:underline"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Salin
                      </button>
                      <button
                        type="button"
                        onClick={() => void rotateRepoToken(activeRepo.id)}
                        className="inline-flex items-center gap-1 text-slate-400 hover:text-white"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Rotasi
                      </button>
                    </div>
                  </div>
                </div>

                {/* Files in Vault */}
                <div className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-4 space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[#9CA3AF]">
                    Daftar Script ({repoFiles.length})
                  </h3>
                  {repoFiles.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
                      Belum ada file di repository ini.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {repoFiles.map((file) => (
                        <div
                          key={file.id}
                          className="rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <FileCode2 className="w-4 h-4 text-cyan-500 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-xs font-mono font-semibold truncate">
                                {file.path}
                              </div>
                              <div className="text-[11px] text-slate-400 tabular-nums">
                                Revisi v{file.version}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              openInEditor({
                                repoId: activeRepo.id,
                                fileId: file.id,
                                path: file.path,
                                content: file.content,
                                version: file.version,
                                readOnly: false,
                                repoName: activeRepo.name,
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 dark:bg-[#06B6D4] px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-950"
                          >
                            <Code2 className="w-3.5 h-3.5" />
                            Buka Editor
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Add Script Form */}
                <form
                  onSubmit={handleAddScript}
                  className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-4 space-y-3"
                >
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[#9CA3AF]">
                    Tambah Script Baru
                  </h3>
                  <input
                    type="text"
                    value={scriptPath}
                    onChange={(e) => setScriptPath(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 text-xs font-mono"
                  />
                  <textarea
                    rows={5}
                    value={scriptContent}
                    onChange={(e) => setScriptContent(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] p-3 text-xs font-mono"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-cyan-600 dark:bg-[#06B6D4] px-4 py-1.5 text-xs font-semibold text-white dark:text-slate-950"
                  >
                    Tambah ke Vault
                  </button>
                </form>
              </>
            ) : (
              <EmptyStatePanel
                icon={<Archive className="w-5 h-5" />}
                title="Pilih Repository Vault"
                description="Pilih repository di sebelah kiri atau buat repository baru."
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
