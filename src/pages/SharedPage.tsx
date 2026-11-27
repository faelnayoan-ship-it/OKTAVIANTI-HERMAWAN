import React, { useMemo } from 'react';
import { Copy, Globe, Lock, RefreshCw, Share2 } from 'lucide-react';
import { EmptyStatePanel } from '../components/CommonComponents';
import { useWorkspace } from '../context/WorkspaceContext';

export const SharedPage: React.FC = () => {
  const { myRepos, publicRepos, rotateRepoToken, showToast } = useWorkspace();

  const sharedRepos = useMemo(() => {
    const map = new Map<string, (typeof myRepos)[number]>();
    myRepos.forEach((r) => map.set(r.id, r));
    publicRepos.forEach((r) => {
      if (!map.has(r.id)) map.set(r.id, r);
    });
    return Array.from(map.values()).filter((r) => Boolean(r.shareToken));
  }, [myRepos, publicRepos]);

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="max-w-4xl mx-auto space-y-5">
        <div>
          <h1 className="text-xl font-bold">Shared Projects & Token Links</h1>
          <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
            Kelola tautan berbagi `nexcode://share/...` dan rotasi token akses Script Vault Anda.
          </p>
        </div>

        {sharedRepos.length === 0 ? (
          <EmptyStatePanel
            icon={<Share2 className="w-5 h-5" />}
            title="Belum Ada Link Berbagi"
            description="Buat repository di Script Vault untuk mendapatkan tautan berbagi otomatis."
          />
        ) : (
          <div className="space-y-3">
            {sharedRepos.map((repo) => {
              const isMine = myRepos.some((m) => m.id === repo.id);
              const link = `nexcode://share/${repo.shareToken}`;
              return (
                <div
                  key={repo.id}
                  className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {repo.visibility === 'public' ? (
                        <Globe className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Lock className="w-4 h-4 text-amber-500" />
                      )}
                      <span className="text-sm font-bold">{repo.name}</span>
                      <span className="rounded bg-slate-100 dark:bg-[#1A1E26] px-1.5 py-0.5 text-[10px] font-mono">
                        @{repo.ownerUsername}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">
                      {repo.category}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 border border-slate-200 dark:border-[#262B36] text-xs font-mono">
                    <span className="truncate">{link}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(link);
                          showToast('Link berbagi disalin.', 'success');
                        }}
                        className="inline-flex items-center gap-1 text-cyan-500 hover:underline"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Salin Link
                      </button>
                      {isMine && (
                        <button
                          type="button"
                          onClick={() => void rotateRepoToken(repo.id)}
                          className="inline-flex items-center gap-1 text-slate-400 hover:text-white"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Rotasi Token
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
