import React, { useCallback, useEffect, useState } from 'react';
import { Check, RefreshCw, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { EmptyStatePanel } from '../components/CommonComponents';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  fetchAllBillingRequestsAdmin,
  fetchAllUsersAdmin,
  reviewBillingRequestAdmin,
  saveAppConfigAdmin,
  updateUserTierAdmin,
} from '../services/firestoreService';
import {
  formatIdr,
  type BillingRequest,
  type PlanTier,
  type UserProfile,
  type UserRole,
} from '../types/models';

type AdminTab = 'overview' | 'payments' | 'users' | 'config';

export const AdminDashboardPage: React.FC = () => {
  const { isAdmin, appConfig, publicRepos, showToast } = useWorkspace();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [requests, setRequests] = useState<BillingRequest[]>([]);
  const [loading, setLoading] = useState(false);

  const [banner, setBanner] = useState(appConfig.announcementBanner);
  const [maintenanceMode, setMaintenanceMode] = useState(appConfig.maintenanceMode);
  const [danaNumber, setDanaNumber] = useState(appConfig.danaNumber);
  const [gopayNumber, setGopayNumber] = useState(appConfig.gopayNumber);
  const [proPriceIdr, setProPriceIdr] = useState(appConfig.proPriceIdr);
  const [ultraPriceIdr, setUltraPriceIdr] = useState(appConfig.ultraPriceIdr);

  useEffect(() => {
    setBanner(appConfig.announcementBanner);
    setMaintenanceMode(appConfig.maintenanceMode);
    setDanaNumber(appConfig.danaNumber);
    setGopayNumber(appConfig.gopayNumber);
    setProPriceIdr(appConfig.proPriceIdr);
    setUltraPriceIdr(appConfig.ultraPriceIdr);
  }, [appConfig]);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [u, r] = await Promise.all([
        fetchAllUsersAdmin(),
        fetchAllBillingRequestsAdmin(),
      ]);
      setUsers(u);
      setRequests(r);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat data admin.', 'error');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, showToast]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  if (!isAdmin) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <EmptyStatePanel
          icon={<ShieldAlert className="w-5 h-5 text-red-400" />}
          title="Akses Terbatas"
          description="Owner SaaS Dashboard hanya dapat diakses oleh akun admin atau owner NexCode Studio."
        />
      </div>
    );
  }

  const freeCount = users.filter((u) => u.plan === 'free').length;
  const proCount = users.filter((u) => u.plan === 'pro').length;
  const ultraCount = users.filter((u) => u.plan === 'ultra').length;
  const pendingReqs = requests.filter((r) => r.status === 'pending');

  const handleReview = async (req: BillingRequest, decision: 'approved' | 'rejected') => {
    await reviewBillingRequestAdmin(req, decision);
    showToast(`Permintaan ${req.email} ${decision}.`, 'success');
    await loadAdminData();
  };

  const handleUserChange = async (uid: string, plan: PlanTier, role: UserRole) => {
    await updateUserTierAdmin(uid, plan, role);
    showToast('Tier & role pengguna diperbarui.', 'success');
    await loadAdminData();
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveAppConfigAdmin({
      announcementBanner: banner,
      maintenanceMode,
      danaNumber,
      gopayNumber,
      proPriceIdr,
      ultraPriceIdr,
    });
    showToast('Konfigurasi global disimpan.', 'success');
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-cyan-500" />
            <div>
              <h1 className="text-xl font-bold">Owner SaaS Dashboard</h1>
              <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
                Monitoring pengguna, verifikasi billing DANA/GoPay, dan konfigurasi platform.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadAdminData()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] px-3 py-1.5 text-xs font-medium"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Segarkan
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-[#262B36] pb-3">
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'payments', label: `Verifikasi Billing (${pendingReqs.length})` },
              { id: 'users', label: `Pengguna (${users.length})` },
              { id: 'config', label: 'Konfigurasi Global' },
            ] as Array<{ id: AdminTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tab === t.id
                  ? 'bg-cyan-600 dark:bg-[#06B6D4] text-white dark:text-slate-950'
                  : 'bg-white dark:bg-[#12141A] border border-slate-200 dark:border-[#262B36] text-slate-600 dark:text-[#9CA3AF]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'overview' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-4">
                <div className="text-xs text-slate-500 dark:text-[#9CA3AF]">Total Pengguna</div>
                <div className="text-2xl font-bold font-mono tabular-nums mt-1">{users.length}</div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-4">
                <div className="text-xs text-slate-500 dark:text-[#9CA3AF]">Akun Berbayar (Pro+Ultra)</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-cyan-500 mt-1">
                  {proCount + ultraCount}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-4">
                <div className="text-xs text-slate-500 dark:text-[#9CA3AF]">Pending Billing</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-amber-400 mt-1">
                  {pendingReqs.length}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-4">
                <div className="text-xs text-slate-500 dark:text-[#9CA3AF]">Repo Publik Explore</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-emerald-500 mt-1">
                  {publicRepos.length}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-5 space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[#9CA3AF]">
                Distribusi Tier Paket
              </h2>
              {[
                { label: 'Free', count: freeCount, color: 'bg-slate-400' },
                { label: 'Pro', count: proCount, color: 'bg-cyan-500' },
                { label: 'Ultra', count: ultraCount, color: 'bg-amber-400' },
              ].map((row) => {
                const pct = users.length ? Math.round((row.count / users.length) * 100) : 0;
                return (
                  <div key={row.label} className="space-y-1 text-xs">
                    <div className="flex justify-between font-mono tabular-nums">
                      <span>{row.label}</span>
                      <span>
                        {row.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded bg-slate-100 dark:bg-[#1A1E26] overflow-hidden">
                      <div className={`h-full ${row.color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'payments' && (
          <div className="space-y-3">
            {requests.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
                Belum ada pengajuan upgrade paket.
              </p>
            ) : (
              requests.map((req) => (
                <div
                  key={req.id}
                  className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-1 text-xs">
                    <div className="font-semibold">
                      {req.email} —{' '}
                      <span className="font-mono uppercase text-cyan-500">{req.targetPlan}</span>
                    </div>
                    <div className="font-mono tabular-nums text-slate-500 dark:text-[#9CA3AF]">
                      {req.paymentMethod} • {formatIdr(req.amountIdr)} • Status: {req.status}
                    </div>
                    {req.referenceNote && (
                      <div className="text-slate-400">Catatan: {req.referenceNote}</div>
                    )}
                  </div>

                  {req.status === 'pending' && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleReview(req, 'approved')}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Setujui
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleReview(req, 'rejected')}
                        className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                        Tolak
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'users' && (
          <div className="space-y-2.5">
            {users.map((u) => (
              <div
                key={u.uid}
                className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-semibold">
                    {u.displayName} (@{u.username})
                  </div>
                  <div className="text-slate-500 dark:text-[#9CA3AF]">
                    {u.email} • Kuota terpakai:{' '}
                    <span className="font-mono tabular-nums">{u.dailyUsedCount}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={u.plan}
                    onChange={(e) =>
                      void handleUserChange(u.uid, e.target.value as PlanTier, u.role)
                    }
                    className="rounded border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-2 py-1"
                  >
                    <option value="free">free</option>
                    <option value="pro">pro</option>
                    <option value="ultra">ultra</option>
                  </select>
                  <select
                    value={u.role}
                    onChange={(e) =>
                      void handleUserChange(u.uid, u.plan, e.target.value as UserRole)
                    }
                    className="rounded border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-2 py-1"
                  >
                    <option value="user">user</option>
                    <option value="admin">admin</option>
                    <option value="owner">owner</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'config' && (
          <form
            onSubmit={handleSaveConfig}
            className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-5 space-y-4"
          >
            <div>
              <label className="block text-xs font-medium mb-1">Banner Pengumuman Global</label>
              <input
                type="text"
                value={banner}
                onChange={(e) => setBanner(e.target.value)}
                placeholder="Kosongkan jika tidak ada pengumuman"
                className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Nomor DANA</label>
                <input
                  type="text"
                  value={danaNumber}
                  onChange={(e) => setDanaNumber(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Nomor GoPay</label>
                <input
                  type="text"
                  value={gopayNumber}
                  onChange={(e) => setGopayNumber(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Harga Pro (IDR)</label>
                <input
                  type="number"
                  value={proPriceIdr}
                  onChange={(e) => setProPriceIdr(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 text-xs font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Harga Ultra (IDR)</label>
                <input
                  type="number"
                  value={ultraPriceIdr}
                  onChange={(e) => setUltraPriceIdr(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 text-xs font-mono tabular-nums"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={maintenanceMode}
                onChange={(e) => setMaintenanceMode(e.target.checked)}
                className="accent-amber-500"
              />
              Aktifkan Mode Pemeliharaan (Maintenance Banner)
            </label>

            <button
              type="submit"
              className="rounded-lg bg-cyan-600 dark:bg-[#06B6D4] px-5 py-2 text-xs font-bold text-white dark:text-slate-950"
            >
              Simpan Konfigurasi Global
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
