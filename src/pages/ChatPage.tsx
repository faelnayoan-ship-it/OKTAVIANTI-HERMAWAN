import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Copy,
  ImagePlus,
  RotateCcw,
  Send,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { FormattedMarkdownMessage } from '../components/CommonComponents';
import { useWorkspace } from '../context/WorkspaceContext';
import { getAppCheckStatus } from '../lib/firebase';
import { AI_MODELS, type PresetRole } from '../types/models';

const QUICK_PROMPTS = [
  {
    title: 'Sistem Combat Server-Side',
    prompt:
      'Buatkan modul Roblox Luau --!strict untuk sistem Melee Combat (ServerScriptService/CombatServer.luau dan ReplicatedStorage/CombatConfig.luau) lengkap dengan sanity check cooldown & hitbox anti-exploit.',
  },
  {
    title: 'DataStore Session Manager',
    prompt:
      'Buat DataStoreSessionManager.luau di ServerScriptService dengan auto-save interval, BindToClose safety, retry pcall, dan leaderstats sync.',
  },
  {
    title: 'Desain Shop GUI + Preview',
    prompt:
      'Buatkan script LocalScript Roblox untuk Shop ScreenGui bergaya cyberpunk gelap beserta preview visual HTML di blok html-preview agar saya bisa melihat tampilannya langsung.',
  },
  {
    title: 'Audit Keamanan RemoteEvent',
    prompt:
      'Jelaskan pola validasi tipe data dan rate-limit RemoteEvent Roblox Luau yang aman dari exploit client spoofing, sertakan contoh modul RateLimiter.luau.',
  },
];

const ROLE_OPTIONS: Array<{ id: PresetRole; label: string }> = [
  { id: 'general', label: 'General Copilot' },
  { id: 'architect', label: 'System Architect' },
  { id: 'auditor', label: 'Security Auditor' },
  { id: 'debugger', label: 'Debugger' },
];

export const ChatPage: React.FC = () => {
  const {
    messages,
    streamingReply,
    streamStatus,
    isGenerating,
    chatError,
    clearChatError,
    retryLastChat,
    playingMessageId,
    selectedModel,
    setSelectedModel,
    presetRole,
    setPresetRole,
    selectedProjectId,
    setSelectedProjectId,
    projects,
    sendChatMessage,
    stopGeneration,
    toggleSpeakMessage,
    showToast,
  } = useWorkspace();

  const [input, setInput] = useState('');
  const [imageAttachment, setImageAttachment] = useState<{
    base64: string;
    mimeType: string;
    name: string;
  } | null>(null);

  const endRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    requestAnimationFrame(() => {
      endRef.current?.scrollIntoView({ behavior, block: 'end' });
    });
  }, []);

  useEffect(() => {
    scrollToBottom(streamingReply ? 'auto' : 'smooth');
  }, [messages.length, streamingReply, scrollToBottom]);

  // Keep latest message visible when mobile Chrome virtual keyboard resizes the viewport
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onResize = () => {
      if (document.activeElement === textareaRef.current || messages.length > 0) {
        scrollToBottom('auto');
      }
    };
    vv.addEventListener('resize', onResize);
    return () => vv.removeEventListener('resize', onResize);
  }, [messages.length, scrollToBottom]);

  // Auto-resize textarea up to 5 lines (~120px) and scroll internally beyond that
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(120, Math.max(42, el.scrollHeight))}px`;
  }, [input]);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      if (commaIdx > -1) {
        setImageAttachment({
          base64: result.slice(commaIdx + 1),
          mimeType: file.type || 'image/png',
          name: file.name,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isGenerating) return;
    const prompt = input;
    const attachment = imageAttachment
      ? { base64: imageAttachment.base64, mimeType: imageAttachment.mimeType }
      : undefined;
    setInput('');
    setImageAttachment(null);
    await sendChatMessage(prompt, attachment);
  };

  const isAppCheckErr =
    Boolean(chatError) && /app\s*check|token/i.test(chatError || '');
  const appCheckInfo = isAppCheckErr ? getAppCheckStatus() : null;

  return (
    <div className="h-full min-h-0 flex flex-col">
      {/* 1. Fixed Top Toolbar */}
      <div className="shrink-0 border-b border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] px-4 py-2.5 flex flex-wrap items-center gap-2.5">
        <select
          value={selectedModel}
          onChange={(e) => void setSelectedModel(e.target.value)}
          className="rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-[#F3F4F6]"
          aria-label="Pilih Model AI"
        >
          {AI_MODELS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label} ({m.badge})
            </option>
          ))}
        </select>

        <select
          value={presetRole}
          onChange={(e) => setPresetRole(e.target.value as PresetRole)}
          className="rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-[#F3F4F6]"
          aria-label="Pilih Peran AI"
        >
          {ROLE_OPTIONS.map((r) => (
            <option key={r.id} value={r.id}>
              Role: {r.label}
            </option>
          ))}
        </select>

        <select
          value={selectedProjectId}
          onChange={(e) => setSelectedProjectId(e.target.value)}
          className="rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-[#F3F4F6] max-w-[220px]"
          aria-label="Konteks RAG Project"
        >
          <option value="">RAG Project: Nonaktif</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              RAG: {p.name} ({p.fileCount} file)
            </option>
          ))}
        </select>
      </div>

      {/* 2. Scrollable Chat Stream / Empty Welcome State (flex-1 min-h-0 keeps composer visible above mobile keyboard) */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-5 space-y-4">
        {messages.length === 0 && !isGenerating ? (
          <div className="max-w-3xl mx-auto py-4 sm:py-8 space-y-5">
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                NexCode Luau Workspace
              </h2>
              <p className="text-sm text-slate-500 dark:text-[#9CA3AF]">
                Tanyakan arsitektur script, debugging RemoteEvent, sistem DataStore, atau minta
                mockup GUI Roblox dengan preview visual langsung.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q.title}
                  type="button"
                  onClick={() => void sendChatMessage(q.prompt)}
                  className="text-left rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-4 hover:border-cyan-500/50 transition-colors space-y-1.5"
                >
                  <div className="text-sm font-semibold text-cyan-600 dark:text-cyan-400">
                    {q.title}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-[#9CA3AF] line-clamp-2">
                    {q.prompt}
                  </p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto space-y-4 pb-2">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isSpeaking = playingMessageId === msg.id;
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`rounded-2xl px-4 py-3 ${
                      isUser
                        ? 'max-w-[85%] bg-cyan-600 text-white'
                        : 'w-full border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A]'
                    }`}
                  >
                    {isUser ? (
                      <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-[#262B36]">
                          <span className="text-[11px] font-mono text-cyan-600 dark:text-cyan-400">
                            NexCode AI • {msg.model || selectedModel}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void toggleSpeakMessage(msg.id, msg.content)}
                              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs ${
                                isSpeaking
                                  ? 'bg-cyan-500/20 text-cyan-400'
                                  : 'text-slate-500 dark:text-[#9CA3AF] hover:bg-slate-100 dark:hover:bg-[#1A1E26]'
                              }`}
                              title={isSpeaking ? 'Hentikan suara' : 'Bacakan dengan Gemini TTS'}
                            >
                              {isSpeaking ? (
                                <VolumeX className="w-3.5 h-3.5" />
                              ) : (
                                <Volume2 className="w-3.5 h-3.5" />
                              )}
                              {isSpeaking ? 'Stop' : 'Suara'}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await navigator.clipboard.writeText(msg.content);
                                showToast('Jawaban disalin.', 'success');
                              }}
                              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-slate-500 dark:text-[#9CA3AF] hover:bg-slate-100 dark:hover:bg-[#1A1E26]"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              Salin
                            </button>
                          </div>
                        </div>
                        <FormattedMarkdownMessage content={msg.content} />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isGenerating && (
              <div className="rounded-2xl border border-cyan-500/30 bg-white dark:bg-[#12141A] p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-cyan-500 font-mono">
                  <span>{streamStatus || 'Menulis jawaban Luau...'}</span>
                </div>
                {streamingReply ? (
                  <FormattedMarkdownMessage content={streamingReply} />
                ) : (
                  <div className="text-xs text-slate-500 dark:text-[#9CA3AF]">
                    Menyusun analisis & blok kode...
                  </div>
                )}
              </div>
            )}

            <div ref={endRef} className="h-1" />
          </div>
        )}
      </div>

      {/* 3. Inline Error Banner Above Composer + Bottom Composer */}
      <div className="shrink-0 border-t border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A]">
        {chatError && (
          <div className="px-3 sm:px-4 pt-3">
            <div className="max-w-4xl mx-auto rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-start gap-2 min-w-0 flex-1 text-red-600 dark:text-red-300">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="min-w-0 space-y-1">
                  <div className="break-words">{chatError}</div>
                  {appCheckInfo && (
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-amber-300">
                      <span>Debug Secret: {appCheckInfo.debugSecret}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(appCheckInfo.debugSecret);
                          showToast('Debug token App Check disalin.', 'success');
                        }}
                        className="underline text-cyan-400"
                      >
                        Salin token
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void retryLastChat()}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-600 hover:bg-red-500 px-2.5 py-1 text-xs font-semibold text-white"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Coba lagi
                </button>
                <button
                  type="button"
                  onClick={clearChatError}
                  className="p-1 text-red-400 hover:text-red-200"
                  aria-label="Tutup error"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-3 sm:p-4">
          <div className="max-w-4xl mx-auto space-y-2">
            {imageAttachment && (
              <div className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs text-cyan-600 dark:text-cyan-300">
                <span className="truncate max-w-[200px]">{imageAttachment.name}</span>
                <button
                  type="button"
                  onClick={() => setImageAttachment(null)}
                  className="hover:text-red-400"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-end gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImagePick}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2.5 rounded-xl border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] text-slate-600 dark:text-[#9CA3AF] hover:text-cyan-500 shrink-0"
                title="Lampirkan gambar / screenshot UI Roblox"
              >
                <ImagePlus className="w-5 h-5" />
              </button>

              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onFocus={() => scrollToBottom('auto')}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSubmit();
                  }
                }}
                placeholder="Tanya script Luau, debugging, atau desain GUI Roblox..."
                className="flex-1 min-h-[42px] max-h-[120px] overflow-y-auto resize-none rounded-xl border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3.5 py-2.5 text-sm text-slate-900 dark:text-[#F3F4F6] placeholder:text-slate-400 focus:outline-none focus:border-cyan-500"
              />

              {isGenerating ? (
                <button
                  type="button"
                  onClick={stopGeneration}
                  className="p-2.5 rounded-xl bg-red-500 hover:bg-red-400 text-white transition-colors shrink-0"
                  title="Hentikan generasi"
                >
                  <Square className="w-5 h-5" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim()}
                  className="p-2.5 rounded-xl bg-cyan-600 dark:bg-[#06B6D4] hover:bg-cyan-500 disabled:opacity-40 text-white dark:text-slate-950 transition-colors shrink-0"
                  title="Kirim pesan"
                >
                  <Send className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
