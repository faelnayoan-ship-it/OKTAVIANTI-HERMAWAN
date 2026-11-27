import React, { useMemo, useState } from 'react';
import { History, MessageSquare, Pencil, Search, Trash2 } from 'lucide-react';
import { EmptyStatePanel } from '../components/CommonComponents';
import { useWorkspace } from '../context/WorkspaceContext';

export const HistoryPage: React.FC = () => {
  const { chats, setActiveChatId, setRoute, renameChat, removeChat } = useWorkspace();
  const [queryText, setQueryText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        (c.topicSummary || '').toLowerCase().includes(q)
    );
  }, [chats, queryText]);

  const handleRenameSubmit = async (chatId: string) => {
    if (!draftTitle.trim()) return;
    await renameChat(chatId, draftTitle);
    setEditingId(null);
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold">Riwayat Percakapan</h1>
            <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
              Lanjutkan sesi coding Luau atau kelola topik tersimpan di Firestore.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Cari judul atau ringkasan..."
              className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyStatePanel
            icon={<History className="w-5 h-5" />}
            title="Belum Ada Riwayat Chat"
            description="Mulai percakapan baru di AI Chat Luau untuk melihat daftar sesi tersimpan di sini."
            action={
              <button
                type="button"
                onClick={() => setRoute('chat')}
                className="rounded-lg bg-cyan-600 dark:bg-[#06B6D4] px-4 py-2 text-xs font-semibold text-white dark:text-slate-950"
              >
                Buka AI Chat
              </button>
            }
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((chat) => (
              <div
                key={chat.id}
                className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  {editingId === chat.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        className="flex-1 rounded border border-cyan-500 bg-slate-50 dark:bg-[#1A1E26] px-2.5 py-1 text-sm"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => void handleRenameSubmit(chat.id)}
                        className="rounded bg-cyan-600 px-3 py-1 text-xs font-semibold text-white"
                      >
                        Simpan
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded border border-slate-300 dark:border-[#262B36] px-2.5 py-1 text-xs"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {chat.title}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-500 dark:text-[#9CA3AF]">
                    <span className="rounded bg-slate-100 dark:bg-[#1A1E26] px-1.5 py-0.5 uppercase">
                      {chat.presetRole}
                    </span>
                    <span>{chat.model}</span>
                    <span className="tabular-nums">{chat.messageCount} pesan</span>
                  </div>

                  {chat.topicSummary && (
                    <p className="text-xs text-slate-500 dark:text-[#9CA3AF] line-clamp-2 pt-1">
                      {chat.topicSummary}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveChatId(chat.id);
                      setRoute('chat');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 dark:bg-[#06B6D4] px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-950"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Buka
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(chat.id);
                      setDraftTitle(chat.title);
                    }}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-[#262B36] text-slate-500 hover:text-cyan-400"
                    title="Ubah judul"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeChat(chat.id)}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-[#262B36] text-slate-500 hover:text-red-400"
                    title="Hapus chat"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
