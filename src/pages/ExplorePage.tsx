import React, { useEffect, useMemo, useState } from 'react';
import { Code2, Compass, GitFork, Search, Star } from 'lucide-react';
import { EmptyStatePanel } from '../components/CommonComponents';
import { useWorkspace } from '../context/WorkspaceContext';
import { subscribeRepoFiles } from '../services/firestoreService';
import type { CodeRepository, RepoCategory, RepoFile } from '../types/models';

const CATEGORIES: Array<'All' | RepoCategory> = [
  'All',
  'Systems',
  'UI',
  'DataStore',
  'Combat',
  'Economy',
];

export const ExplorePage: React.FC = () => {
  const { publicRepos, starRepo, forkRepo, openInEditor } = useWorkspace();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | RepoCategory>('All');
  const [selectedRepo, setSelectedRepo] = useState<CodeRepository | null>(null);
  const [files, setFiles] = useState<RepoFile[]>([]);

  useEffect(() => {
    if (!selectedRepo) {
      setFiles([]);
      return;
    }
    const unsub = subscribeRepoFiles(selectedRepo.id, setFiles);
    return () => unsub();
  }, [selectedRepo]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return publicRepos.filter((r) => {
      if (category !== 'All' && r.category !== category) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.ownerUsername.toLowerCase().includes(q)
      );
    });
  }, [category, publicRepos, search]);

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold">Explore Public Repositories</h1>
            <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
              Jelajahi modul Luau komunitas, beri bintang, atau fork ke Script Vault pribadi Anda.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari repo atau kreator..."
              className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors ${
                category === cat
                  ? 'bg-cyan-600 dark:bg-[#06B6D4] text-white dark:text-slate-950 border-transparent font-semibold'
                  : 'border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] text-slate-600 dark:text-[#9CA3AF]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <EmptyStatePanel
            icon={<Compass className="w-5 h-5" />}
            title="Belum Ada Repository Publik"
            description="Ubah salah satu repository di Script Vault menjadi Public untuk tampil di Explore."
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 content-start">
              {filtered.map((repo) => {
                const active = selectedRepo?.id === repo.id;
                return (
                  <div
                    key={repo.id}
                    onClick={() => setSelectedRepo(repo)}
                    className={`cursor-pointer rounded-xl border p-4 space-y-3 transition-colors ${
                      active
                        ? 'border-cyan-500 bg-cyan-500/5 dark:bg-[#1A1E26]'
                        : 'border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] hover:border-cyan-500/40'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold truncate">{repo.name}</h3>
                        <span className="rounded bg-slate-100 dark:bg-[#262B36] px-1.5 py-0.5 text-[10px] font-mono">
                          {repo.category}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-cyan-600 dark:text-cyan-400">
                        @{repo.ownerUsername}
                      </div>
                    </div>

                    <p className="text-xs text-slate-500 dark:text-[#9CA3AF] line-clamp-2 min-h-[32px]">
                      {repo.description || 'Modul Roblox Luau komunitas.'}
                    </p>

                    <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-[#262B36]">
                      <div className="flex items-center gap-3 text-xs font-mono text-slate-500 dark:text-[#9CA3AF] tabular-nums">
                        <span>★ {repo.starsCount}</span>
                        <span>Fork {repo.forksCount}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void starRepo(repo);
                          }}
                          className="rounded border border-slate-200 dark:border-[#262B36] px-2 py-1 text-xs hover:text-amber-400"
                          title="Beri Bintang"
                        >
                          <Star className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void forkRepo(repo);
                          }}
                          className="inline-flex items-center gap-1 rounded bg-cyan-600 dark:bg-[#06B6D4] px-2.5 py-1 text-xs font-semibold text-white dark:text-slate-950"
                        >
                          <GitFork className="w-3.5 h-3.5" />
                          Fork
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="lg:col-span-5">
              {selectedRepo ? (
                <div className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-4 space-y-3">
                  <h2 className="text-sm font-bold">Script di {selectedRepo.name}</h2>
                  {files.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
                      Repository publik ini belum memiliki file script.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {files.map((f) => (
                        <div
                          key={f.id}
                          className="rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 flex items-center justify-between gap-2"
                        >
                          <span className="text-xs font-mono truncate">{f.path}</span>
                          <button
                            type="button"
                            onClick={() =>
                              openInEditor({
                                repoId: selectedRepo.id,
                                fileId: f.id,
                                path: f.path,
                                content: f.content,
                                version: f.version,
                                readOnly: true,
                                repoName: selectedRepo.name,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded bg-cyan-500/15 px-2.5 py-1 text-xs font-medium text-cyan-600 dark:text-cyan-300"
                          >
                            <Code2 className="w-3.5 h-3.5" />
                            Baca
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <EmptyStatePanel
                  icon={<Compass className="w-5 h-5" />}
                  title="Inspeksi File Publik"
                  description="Klik kartu repository di sebelah kiri untuk membaca file script secara read-only."
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
