import React, { useState } from 'react';
import {
  Archive,
  Box,
  Code2,
  Compass,
  CreditCard,
  FolderGit2,
  History,
  Image as ImageIcon,
  LogOut,
  Menu,
  MessageSquareCode,
  Mic,
  Moon,
  Plus,
  Settings,
  Share2,
  ShieldCheck,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { getPlanDailyQuota, type AppRoute } from '../types/models';

interface NavItem {
  route: AppRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: 'AI & Workspace',
    items: [
      { route: 'chat', label: 'AI Chat Luau', icon: MessageSquareCode },
      { route: 'history', label: 'Riwayat Chat', icon: History },
      { route: 'projects', label: 'RAG Projects', icon: FolderGit2 },
    ],
  },
  {
    title: 'Kode & Komunitas',
    items: [
      { route: 'vault', label: 'Script Vault', icon: Archive },
      { route: 'editor', label: 'Code Editor', icon: Code2 },
      { route: 'explore', label: 'Explore Public', icon: Compass },
      { route: 'shared', label: 'Shared Links', icon: Share2 },
    ],
  },
  {
    title: 'Multimodal Studio',
    items: [
      { route: 'voice', label: 'Voice Live', icon: Mic },
      { route: 'image', label: 'Image Studio', icon: ImageIcon },
      { route: 'scene3d', label: '3D Viewport', icon: Box },
    ],
  },
  {
    title: 'Akun & Admin',
    items: [
      { route: 'settings', label: 'Pengaturan', icon: Settings },
      { route: 'account', label: 'Profil & Kuota', icon: User },
      { route: 'billing', label: 'Upgrade Paket', icon: CreditCard },
      { route: 'admin', label: 'Owner Dashboard', icon: ShieldCheck, adminOnly: true },
    ],
  },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    userProfile,
    isAdmin,
    route,
    setRoute,
    startNewChat,
    appConfig,
    toast,
    dismissToast,
    updateProfilePrefs,
    signOut,
  } = useWorkspace();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isDark = (userProfile?.theme || 'dark') === 'dark';
  const quotaLimit = getPlanDailyQuota(userProfile?.plan || 'free');
  const usedCount = userProfile?.dailyUsedCount || 0;

  const handleNavigate = (next: AppRoute) => {
    setRoute(next);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white dark:bg-[#12141A] border-r border-slate-200 dark:border-[#262B36]">
      <div className="flex items-center justify-between px-4 py-4 border-b border-slate-200 dark:border-[#262B36]">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/nexcode-emblem.png"
            alt="NexCode Studio"
            className="w-8 h-8 rounded-lg object-cover border border-cyan-500/30 shrink-0"
          />
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-tight text-slate-900 dark:text-[#F3F4F6] truncate">
              NexCode Studio
            </div>
            <div className="text-[11px] font-mono text-cyan-600 dark:text-[#06B6D4] uppercase">
              {userProfile?.plan || 'free'} tier
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-[#1A1E26]"
          aria-label="Tutup menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-3 pt-3">
        <button
          type="button"
          onClick={() => {
            startNewChat();
            setMobileMenuOpen(false);
          }}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-cyan-600 dark:bg-[#06B6D4] px-3 py-2 text-xs font-semibold text-white dark:text-slate-950 hover:bg-cyan-500 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Chat Luau Baru
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((i) => !i.adminOnly || isAdmin);
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.title} className="space-y-1">
              <div className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-[#6B7280]">
                {group.title}
              </div>
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const active = route === item.route;
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => handleNavigate(item.route)}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? 'bg-cyan-500/10 text-cyan-700 dark:text-[#06B6D4] border border-cyan-500/30'
                        : 'text-slate-600 dark:text-[#9CA3AF] hover:bg-slate-100 dark:hover:bg-[#1A1E26] hover:text-slate-900 dark:hover:text-[#F3F4F6] border border-transparent'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-[#262B36] space-y-2.5">
        <div className="rounded-lg bg-slate-100 dark:bg-[#1A1E26] px-3 py-2 border border-slate-200 dark:border-[#262B36]">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-[#9CA3AF]">
            <span>Kuota Harian</span>
            <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-[#F3F4F6]">
              {usedCount} / {quotaLimit}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full rounded bg-slate-200 dark:bg-[#262B36] overflow-hidden">
            <div
              className="h-full bg-cyan-500 transition-all"
              style={{ width: `${Math.min(100, Math.round((usedCount / quotaLimit) * 100))}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => updateProfilePrefs({ theme: isDark ? 'light' : 'dark' })}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] py-1.5 text-xs font-medium text-slate-700 dark:text-[#D1D5DB] hover:border-cyan-500/40"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {isDark ? 'Terang' : 'Gelap'}
          </button>
          <button
            type="button"
            onClick={signOut}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-1.5 text-xs font-medium text-red-500 hover:bg-red-500/10"
            title="Keluar akun"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-dvh w-full overflow-hidden flex pb-[env(safe-area-inset-bottom)] bg-[#F8FAFC] dark:bg-[#0A0A0A] text-slate-900 dark:text-[#F3F4F6]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-full">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[82vw] h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Mobile Header */}
        <header className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-[#262B36] text-slate-700 dark:text-[#D1D5DB]"
            aria-label="Buka navigasi"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <img
              src="/nexcode-emblem.png"
              alt="NexCode"
              className="w-6 h-6 rounded object-cover"
            />
            <span className="text-sm font-bold">NexCode Studio</span>
          </div>
          {userProfile?.photoUrl ? (
            <img
              src={userProfile.photoUrl}
              alt={userProfile.displayName}
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-lg object-cover border border-slate-300 dark:border-[#262B36]"
            />
          ) : (
            <div className="w-7 h-7 rounded-lg bg-cyan-500/20 text-cyan-500 flex items-center justify-center text-xs font-bold">
              {(userProfile?.username || 'N')[0].toUpperCase()}
            </div>
          )}
        </header>

        {/* Global Announcement / Maintenance Banner */}
        {(appConfig.maintenanceMode || appConfig.announcementBanner) && (
          <div
            className={`px-4 py-2 text-xs font-medium border-b shrink-0 ${
              appConfig.maintenanceMode
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                : 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/20'
            }`}
          >
            {appConfig.maintenanceMode
              ? 'Mode Pemeliharaan Aktif: Sebagian fitur cloud sedang dalam pembaruan.'
              : appConfig.announcementBanner}
          </div>
        )}

        <main className="flex-1 min-h-0 overflow-hidden">{children}</main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm rounded-lg border px-4 py-3 shadow-xl flex items-start gap-3 bg-white dark:bg-[#1A1E26] border-slate-200 dark:border-[#262B36]">
          <div
            className={`w-2 h-2 mt-1.5 rounded-sm shrink-0 ${
              toast.tone === 'error'
                ? 'bg-red-500'
                : toast.tone === 'success'
                  ? 'bg-emerald-500'
                  : 'bg-cyan-500'
            }`}
          />
          <p className="text-xs text-slate-800 dark:text-[#F3F4F6] flex-1">{toast.message}</p>
          <button
            type="button"
            onClick={dismissToast}
            className="text-slate-400 hover:text-slate-200"
            aria-label="Tutup notifikasi"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
