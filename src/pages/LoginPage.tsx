import React, { useState } from 'react';
import { Code2, FolderGit2, Layers, Sparkles } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';

export const LoginPage: React.FC = () => {
  const { signInWithGoogle } = useWorkspace();
  const [signingIn, setSigningIn] = useState(false);

  const handleLogin = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#0A0A0A] text-[#F3F4F6] flex items-center justify-center p-4 relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          background:
            'radial-gradient(circle at 50% 18%, rgba(6,182,212,0.22), transparent 55%)',
        }}
      />

      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[#262B36] bg-[#12141A] p-7 sm:p-9 shadow-2xl space-y-6">
        <div className="flex items-center gap-4">
          <img
            src="/nexcode-emblem.png"
            alt="NexCode Studio Emblem"
            className="w-14 h-14 rounded-xl object-cover border border-cyan-500/40 shadow-lg"
          />
          <div>
            <div className="inline-block rounded px-2 py-0.5 text-[11px] font-mono uppercase tracking-wider bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 mb-1">
              Roblox Luau Cloud IDE
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">NexCode Studio</h1>
          </div>
        </div>

        <p className="text-sm text-[#9CA3AF] leading-relaxed">
          Workspace AI khusus pengembang Roblox Luau dengan RAG arsitektur proyek, Script Vault
          berversi, Preview GUI langsung di chat, Voice Live, Image Studio, dan 3D Viewport.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-[#262B36] bg-[#1A1E26] p-3.5 space-y-1">
            <div className="flex items-center gap-2 font-semibold text-cyan-400">
              <Code2 className="w-4 h-4" />
              Luau AI + Anti-Putus
            </div>
            <p className="text-[#9CA3AF]">
              Streaming terstruktur, mode Architect/Auditor/Debugger, dan ekspor otomatis .luau / .zip.
            </p>
          </div>
          <div className="rounded-xl border border-[#262B36] bg-[#1A1E26] p-3.5 space-y-1">
            <div className="flex items-center gap-2 font-semibold text-emerald-400">
              <FolderGit2 className="w-4 h-4" />
              RAG & Script Vault
            </div>
            <p className="text-[#9CA3AF]">
              Indeks simbol modul Roblox, repositori publik/privat, fork, star, dan riwayat revisi.
            </p>
          </div>
          <div className="rounded-xl border border-[#262B36] bg-[#1A1E26] p-3.5 space-y-1">
            <div className="flex items-center gap-2 font-semibold text-blue-400">
              <Sparkles className="w-4 h-4" />
              Image & Voice Studio
            </div>
            <p className="text-[#9CA3AF]">
              Buat konsep GUI/asset Roblox dan diskusi hands-free dengan suara Gemini TTS Indonesia.
            </p>
          </div>
          <div className="rounded-xl border border-[#262B36] bg-[#1A1E26] p-3.5 space-y-1">
            <div className="flex items-center gap-2 font-semibold text-amber-400">
              <Layers className="w-4 h-4" />
              3D Viewport PBR
            </div>
            <p className="text-[#9CA3AF]">
              Inspeksi model 3D Three.js interaktif dengan exploded view, material finish, dan preset.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogin}
          disabled={signingIn}
          className="w-full flex items-center justify-center gap-3 rounded-xl bg-[#06B6D4] hover:bg-cyan-400 disabled:opacity-60 px-5 py-3 text-sm font-bold text-slate-950 transition-colors"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
            />
          </svg>
          {signingIn ? 'Menghubungkan ke Google...' : 'Masuk dengan Google'}
        </button>
      </div>
    </div>
  );
};
