import React, { useEffect, useState } from 'react';
import { Check, Copy, CreditCard, RefreshCw, Save, Settings, Shield, User, Volume2 } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { getAppCheckStatus, regenerateAppCheckDebugSecret } from '../lib/firebase';
import { ttsPlayer } from '../lib/ttsPlayer';
import {
  AI_MODELS,
  TTS_VOICES,
  formatIdr,
  getPlanDailyQuota,
  type TtsVoiceOption,
} from '../types/models';

export const SettingsPage: React.FC = () => {
  const { userProfile, updateProfilePrefs, showToast } = useWorkspace();

  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [username, setUsername] = useState(userProfile?.username || '');
  const [preferredModel, setPreferredModel] = useState(
    userProfile?.preferredModel || 'gemini-3.8-flash'
  );
  const [theme, setTheme] = useState<'dark' | 'light'>(userProfile?.theme || 'dark');
  const [ttsEnabled, setTtsEnabled] = useState(userProfile?.ttsEnabled ?? false);
  const [ttsVoice, setTtsVoice] = useState<TtsVoiceOption['id']>(
    userProfile?.ttsVoice || 'Kore'
  );
  const [ttsSpeed, setTtsSpeed] = useState(userProfile?.ttsSpeed ?? 1.0);
  const [webSearchEnabled, setWebSearchEnabled] = useState(
    userProfile?.webSearchEnabled ?? false
  );
  const [testingVoice, setTestingVoice] = useState(false);
  const [appCheckStatus, setAppCheckStatus] = useState(() => getAppCheckStatus());
  const [debugSecret, setDebugSecret] = useState(appCheckStatus.debugSecret);

  useEffect(() => {
    if (!userProfile) return;
    setDisplayName(userProfile.displayName);
    setUsername(userProfile.username);
    setPreferredModel(userProfile.preferredModel);
    setTheme(userProfile.theme);
    setTtsEnabled(userProfile.ttsEnabled);
    setTtsVoice(userProfile.ttsVoice || 'Kore');
    setTtsSpeed(userProfile.ttsSpeed ?? 1.0);
    setWebSearchEnabled(userProfile.webSearchEnabled);
  }, [userProfile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfilePrefs({
      displayName: displayName.trim(),
      username: username.trim(),
      preferredModel,
      theme,
      ttsEnabled,
      ttsVoice,
      ttsSpeed,
      webSearchEnabled,
    });
  };

  const handleTestVoice = async () => {
    setTestingVoice(true);
    try {
      await ttsPlayer.speak({
        messageId: 'settings_preview',
        text: `Halo! Ini adalah pratinjau suara ${ttsVoice} di NexCode Studio untuk membantu coding Roblox Luau Anda.`,
        voiceName: ttsVoice,
        speed: ttsSpeed,
        onStateChange: (id) => {
          if (!id) setTestingVoice(false);
        },
        onError: (err) => {
          showToast(err, 'info');
          setTestingVoice(false);
        },
      });
    } finally {
      setTimeout(() => setTestingVoice(false), 3000);
    }
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <form onSubmit={handleSave} className="max-w-3xl mx-auto space-y-5">
        <div className="flex items-center gap-2.5">
          <Settings className="w-5 h-5 text-cyan-500" />
          <div>
            <h1 className="text-xl font-bold">Pengaturan Studio</h1>
            <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
              Atur profil developer, model AI bawaan, tema, Web Search, dan suara Gemini TTS.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-5 space-y-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[#9CA3AF]">
            Identitas & Model AI
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Nama Tampilan</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Model Default</label>
              <select
                value={preferredModel}
                onChange={(e) => setPreferredModel(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 text-xs"
              >
                {AI_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Tema Tampilan</label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as 'dark' | 'light')}
                className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 text-xs"
              >
                <option value="dark">Dark (Obsidian)</option>
                <option value="light">Light (Clean Slate)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-2">
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={webSearchEnabled}
                onChange={(e) => setWebSearchEnabled(e.target.checked)}
                className="accent-cyan-500"
              />
              Aktifkan Google Search Grounding di AI Chat
            </label>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={ttsEnabled}
                onChange={(e) => setTtsEnabled(e.target.checked)}
                className="accent-cyan-500"
              />
              Aktifkan suara Gemini TTS (diputar manual lewat tombol Suara)
            </label>
          </div>
        </div>

        {/* Gemini TTS Voice Picker */}
        <div className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[#9CA3AF]">
              Suara Gemini TTS Indonesia
            </h2>
            <button
              type="button"
              onClick={() => void handleTestVoice()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-600 dark:text-cyan-300"
            >
              <Volume2 className="w-3.5 h-3.5" />
              {testingVoice ? 'Memutar...' : 'Tes Suara'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {TTS_VOICES.map((v) => {
              const selected = ttsVoice === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setTtsVoice(v.id)}
                  className={`text-left rounded-lg border p-3 transition-colors ${
                    selected
                      ? 'border-cyan-500 bg-cyan-500/10'
                      : 'border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>{v.label}</span>
                    {selected && <Check className="w-3.5 h-3.5 text-cyan-500" />}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-[#9CA3AF] mt-0.5">
                    {v.description}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span>Kecepatan Bicara</span>
              <span className="font-mono tabular-nums text-cyan-500">{ttsSpeed.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min={0.75}
              max={1.5}
              step={0.05}
              value={ttsSpeed}
              onChange={(e) => setTtsSpeed(Number(e.target.value))}
              className="w-full accent-cyan-500"
            />
          </div>
        </div>

        {/* Firebase App Check (Debug Token) */}
        <div className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[#9CA3AF]">
                Firebase App Check (Debug)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-[#9CA3AF] mt-0.5">
                {appCheckStatus.recaptchaConfigured
                  ? 'reCAPTCHA v3 Web App Check aktif. Daftarkan Debug Secret di Firebase Console untuk pengujian lokal.'
                  : 'Mode Web Proxy aktif: Gemini AI berjalan melalui server backend aman (/api/gemini/*). UUID Debug Secret tetap tersedia di bawah.'}
              </p>
            </div>
            <span className="rounded bg-cyan-500/15 px-2 py-0.5 text-[11px] font-mono text-cyan-500">
              {appCheckStatus.initError
                ? 'Error Init'
                : appCheckStatus.initialized
                  ? 'Web App Check Aktif'
                  : 'Server Proxy'}
            </span>
          </div>

          {appCheckStatus.initError && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
              {appCheckStatus.initError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 text-xs font-mono">
            <span className="truncate text-slate-800 dark:text-[#E5E7EB]">{debugSecret}</span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(debugSecret);
                  showToast('Debug token App Check disalin.', 'success');
                }}
                className="inline-flex items-center gap-1 rounded bg-cyan-600 dark:bg-[#06B6D4] px-2.5 py-1 text-xs font-semibold text-white dark:text-slate-950"
              >
                <Copy className="w-3.5 h-3.5" />
                Salin token
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = regenerateAppCheckDebugSecret();
                  setDebugSecret(next);
                  setAppCheckStatus(getAppCheckStatus());
                  showToast('UUID Debug Secret baru dibuat.', 'info');
                }}
                className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-[#262B36] px-2 py-1 text-xs text-slate-600 dark:text-[#D1D5DB]"
                title="Buat UUID baru"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 dark:bg-[#06B6D4] px-5 py-2.5 text-xs font-bold text-white dark:text-slate-950"
        >
          <Save className="w-4 h-4" />
          Simpan Pengaturan
        </button>
      </form>
    </div>
  );
};

export const AccountPage: React.FC = () => {
  const { userProfile, chats, projects, myRepos, setRoute, signOut } = useWorkspace();
  if (!userProfile) return null;

  const limit = getPlanDailyQuota(userProfile.plan);
  const pct = Math.min(100, Math.round((userProfile.dailyUsedCount / limit) * 100));

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="flex items-center gap-2.5">
          <User className="w-5 h-5 text-cyan-500" />
          <h1 className="text-xl font-bold">Profil & Kuota Developer</h1>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {userProfile.photoUrl ? (
              <img
                src={userProfile.photoUrl}
                alt={userProfile.displayName}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-xl object-cover border border-cyan-500/40"
              />
            ) : (
              <div className="w-14 h-14 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-xl font-bold">
                {userProfile.username[0]?.toUpperCase() || 'N'}
              </div>
            )}
            <div>
              <div className="text-base font-bold">{userProfile.displayName}</div>
              <div className="text-xs font-mono text-cyan-500">@{userProfile.username}</div>
              <div className="text-xs text-slate-500 dark:text-[#9CA3AF]">{userProfile.email}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded px-2.5 py-1 text-xs font-mono uppercase bg-cyan-500/15 text-cyan-500 border border-cyan-500/30">
              Plan: {userProfile.plan}
            </span>
            <span className="rounded px-2.5 py-1 text-xs font-mono uppercase bg-slate-100 dark:bg-[#1A1E26] border border-slate-200 dark:border-[#262B36]">
              Role: {userProfile.role}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold">Penggunaan Kuota AI Harian</span>
            <span className="font-mono tabular-nums">
              {userProfile.dailyUsedCount} / {limit} request ({pct}%)
            </span>
          </div>
          <div className="h-2.5 rounded bg-slate-200 dark:bg-[#262B36] overflow-hidden">
            <div className="h-full bg-cyan-500" style={{ width: `${pct}%` }} />
          </div>
          <div className="grid grid-cols-3 gap-3 pt-2 text-center">
            <div className="rounded-lg bg-slate-50 dark:bg-[#1A1E26] p-3">
              <div className="text-lg font-bold font-mono tabular-nums">{chats.length}</div>
              <div className="text-[11px] text-slate-500 dark:text-[#9CA3AF]">Chat Threads</div>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-[#1A1E26] p-3">
              <div className="text-lg font-bold font-mono tabular-nums">{projects.length}</div>
              <div className="text-[11px] text-slate-500 dark:text-[#9CA3AF]">RAG Projects</div>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-[#1A1E26] p-3">
              <div className="text-lg font-bold font-mono tabular-nums">{myRepos.length}</div>
              <div className="text-[11px] text-slate-500 dark:text-[#9CA3AF]">Vault Repos</div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setRoute('billing')}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 dark:bg-[#06B6D4] px-4 py-2 text-xs font-bold text-white dark:text-slate-950"
          >
            <CreditCard className="w-4 h-4" />
            Upgrade Paket
          </button>
          <button
            type="button"
            onClick={signOut}
            className="inline-flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-500"
          >
            <Shield className="w-4 h-4" />
            Keluar Akun
          </button>
        </div>
      </div>
    </div>
  );
};

export const BillingPage: React.FC = () => {
  const { userProfile, appConfig, billingRequests, createBillingSubmission } = useWorkspace();
  const [targetPlan, setTargetPlan] = useState<'pro' | 'ultra'>('pro');
  const [paymentMethod, setPaymentMethod] = useState<'DANA' | 'GoPay'>('DANA');
  const [referenceNote, setReferenceNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedAmount =
    targetPlan === 'pro' ? appConfig.proPriceIdr : appConfig.ultraPriceIdr;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createBillingSubmission({
        targetPlan,
        paymentMethod,
        amountIdr: selectedAmount,
        referenceNote: referenceNote.trim(),
      });
      setReferenceNote('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="max-w-4xl mx-auto space-y-5">
        <div>
          <h1 className="text-xl font-bold">Upgrade Paket NexCode Studio</h1>
          <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
            Paket aktif saat ini:{' '}
            <span className="font-mono uppercase font-semibold text-cyan-500">
              {userProfile?.plan || 'free'}
            </span>
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-4 space-y-2">
            <div className="text-sm font-bold">Free</div>
            <div className="text-xl font-bold font-mono tabular-nums">Rp 0</div>
            <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
              25 request/hari, Script Vault standar, 3D Viewport & Image Studio dasar.
            </p>
          </div>
          <div
            onClick={() => setTargetPlan('pro')}
            className={`cursor-pointer rounded-xl border p-4 space-y-2 ${
              targetPlan === 'pro'
                ? 'border-cyan-500 bg-cyan-500/5 dark:bg-[#1A1E26]'
                : 'border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A]'
            }`}
          >
            <div className="text-sm font-bold text-cyan-500">Pro Developer</div>
            <div className="text-xl font-bold font-mono tabular-nums">
              {formatIdr(appConfig.proPriceIdr)}
            </div>
            <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
              150 request/hari, prioritas Gemini 3.8 Flash & RAG Workspace Luau penuh.
            </p>
          </div>
          <div
            onClick={() => setTargetPlan('ultra')}
            className={`cursor-pointer rounded-xl border p-4 space-y-2 ${
              targetPlan === 'ultra'
                ? 'border-amber-500 bg-amber-500/5 dark:bg-[#1A1E26]'
                : 'border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A]'
            }`}
          >
            <div className="text-sm font-bold text-amber-400">Ultra Studio</div>
            <div className="text-xl font-bold font-mono tabular-nums">
              {formatIdr(appConfig.ultraPriceIdr)}
            </div>
            <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
              1000 request/hari, Gemini 4 Argon deep reasoning, & kuota studio maksimal.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-5 space-y-4"
        >
          <h2 className="text-sm font-bold">Konfirmasi Transfer Manual (DANA / GoPay)</h2>
          <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
            Lakukan transfer ke rekening resmi berikut, lalu kirim catatan referensi untuk
            diverifikasi admin di Owner Dashboard.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg bg-slate-50 dark:bg-[#1A1E26] border border-slate-200 dark:border-[#262B36] p-3">
              <div className="font-semibold text-cyan-500">Nomor DANA</div>
              <div className="font-mono mt-0.5">{appConfig.danaNumber}</div>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-[#1A1E26] border border-slate-200 dark:border-[#262B36] p-3">
              <div className="font-semibold text-emerald-500">Nomor GoPay</div>
              <div className="font-mono mt-0.5">{appConfig.gopayNumber}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Paket Target</label>
              <select
                value={targetPlan}
                onChange={(e) => setTargetPlan(e.target.value as 'pro' | 'ultra')}
                className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 text-xs"
              >
                <option value="pro">Pro ({formatIdr(appConfig.proPriceIdr)})</option>
                <option value="ultra">Ultra ({formatIdr(appConfig.ultraPriceIdr)})</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Metode</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as 'DANA' | 'GoPay')}
                className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 text-xs"
              >
                <option value="DANA">DANA</option>
                <option value="GoPay">GoPay</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Nama Pengirim / Ref</label>
              <input
                type="text"
                required
                value={referenceNote}
                onChange={(e) => setReferenceNote(e.target.value)}
                placeholder="Nama pengirim & ID transaksi"
                className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-cyan-600 dark:bg-[#06B6D4] px-4 py-2 text-xs font-bold text-white dark:text-slate-950 disabled:opacity-50"
          >
            {submitting ? 'Mengirim...' : 'Kirim Konfirmasi Pembayaran'}
          </button>
        </form>

        {billingRequests.length > 0 && (
          <div className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-5 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[#9CA3AF]">
              Riwayat Verifikasi Pembayaran
            </h2>
            <div className="space-y-2">
              {billingRequests.map((req) => (
                <div
                  key={req.id}
                  className="rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-semibold uppercase">{req.targetPlan}</span> •{' '}
                    {req.paymentMethod} •{' '}
                    <span className="font-mono tabular-nums">{formatIdr(req.amountIdr)}</span>
                    {req.referenceNote && (
                      <div className="text-[11px] text-slate-500 dark:text-[#9CA3AF]">
                        Ref: {req.referenceNote}
                      </div>
                    )}
                  </div>
                  <span
                    className={`rounded px-2 py-0.5 font-mono uppercase text-[11px] ${
                      req.status === 'approved'
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : req.status === 'rejected'
                          ? 'bg-red-500/15 text-red-500'
                          : 'bg-amber-500/15 text-amber-500'
                    }`}
                  >
                    {req.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
