export type UserRole = 'user' | 'admin' | 'owner';
export type PlanTier = 'free' | 'pro' | 'ultra';
export type ThemeMode = 'dark' | 'light';
export type PresetRole = 'general' | 'architect' | 'auditor' | 'debugger';
export type RepoCategory = 'Systems' | 'UI' | 'DataStore' | 'Combat' | 'Economy';
export type RepoVisibility = 'public' | 'private';

export interface TtsVoiceOption {
  id: 'Kore' | 'Puck' | 'Charon' | 'Aoede' | 'Fenrir' | 'Zephyr';
  label: string;
  description: string;
}

export const TTS_VOICES: TtsVoiceOption[] = [
  { id: 'Kore', label: 'Kore', description: 'Jernih & netral (Default)' },
  { id: 'Puck', label: 'Puck', description: 'Ceria & ekspresif' },
  { id: 'Charon', label: 'Charon', description: 'Dalam & berwibawa' },
  { id: 'Aoede', label: 'Aoede', description: 'Halus & hangat' },
  { id: 'Fenrir', label: 'Fenrir', description: 'Tegas & dinamis' },
  { id: 'Zephyr', label: 'Zephyr', description: 'Ringan & modern' },
];

export interface AiModelOption {
  id: 'gemini-3.8-flash' | 'gemini-3.5-flash-lite' | 'gemini-4-argon';
  label: string;
  badge: string;
  description: string;
}

export const AI_MODELS: AiModelOption[] = [
  {
    id: 'gemini-3.8-flash',
    label: 'Gemini 3.8 Flash',
    badge: 'Pro Code',
    description: 'Model utama untuk Luau, arsitektur sistem, dan debugging cepat.',
  },
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash-Lite',
    badge: 'Ultra Fast',
    description: 'Respon super cepat untuk pertanyaan ringan dan snippet instan.',
  },
  {
    id: 'gemini-4-argon',
    label: 'Gemini 4 Argon',
    badge: 'Deep Reason',
    description: 'Penalaran mendalam untuk sistem kompleks & audit keamanan.',
  },
];

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  username: string;
  photoUrl: string;
  role: UserRole;
  plan: PlanTier;
  preferredModel: string;
  theme: ThemeMode;
  ttsEnabled: boolean;
  ttsVoice: TtsVoiceOption['id'];
  ttsSpeed: number;
  webSearchEnabled: boolean;
  dailyUsedCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatThread {
  id: string;
  uid: string;
  title: string;
  topicSummary: string;
  presetRole: PresetRole;
  projectId: string;
  model: string;
  messageCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  uid: string;
  chatId: string;
  role: 'user' | 'model';
  content: string;
  model: string;
  createdAt?: unknown;
}

export interface LuauProject {
  id: string;
  uid: string;
  name: string;
  description: string;
  fileCount: number;
  symbolCount: number;
  architectureSummary: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProjectFile {
  id: string;
  uid: string;
  projectId: string;
  path: string;
  content: string;
  symbolsCount: number;
  symbols: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CodeRepository {
  id: string;
  ownerUid: string;
  ownerUsername: string;
  name: string;
  slug: string;
  description: string;
  category: RepoCategory;
  visibility: RepoVisibility;
  shareToken: string;
  starsCount: number;
  forksCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RepoFile {
  id: string;
  ownerUid: string;
  visibility: RepoVisibility;
  repoId: string;
  path: string;
  content: string;
  version: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RepoFileVersion {
  id: string;
  ownerUid: string;
  visibility: RepoVisibility;
  repoId: string;
  fileId: string;
  path: string;
  content: string;
  version: number;
  commitMessage: string;
  createdAt?: unknown;
}

export interface StudioSnapshot {
  id: string;
  uid: string;
  type: '3d_preset' | 'image_prompt' | 'voice_note' | 'chat_note';
  title: string;
  summary: string;
  model: string;
  tags: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BillingRequest {
  id: string;
  uid: string;
  email: string;
  targetPlan: 'pro' | 'ultra';
  paymentMethod: 'DANA' | 'GoPay';
  amountIdr: number;
  referenceNote: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppConfig {
  announcementBanner: string;
  maintenanceMode: boolean;
  danaNumber: string;
  gopayNumber: string;
  proPriceIdr: number;
  ultraPriceIdr: number;
  updatedAt?: unknown;
}

export type AppRoute =
  | 'chat'
  | 'history'
  | 'projects'
  | 'vault'
  | 'editor'
  | 'explore'
  | 'shared'
  | 'voice'
  | 'image'
  | 'scene3d'
  | 'settings'
  | 'account'
  | 'billing'
  | 'admin';

export interface ActiveEditorFile {
  repoId: string;
  fileId: string;
  path: string;
  content: string;
  version: number;
  readOnly: boolean;
  repoName: string;
}

export const BOOTSTRAPPED_ADMIN_EMAILS = ['neonj3193@gmail.com', 'ari.ybtsm@gmail.com'];

export function getPlanDailyQuota(plan: PlanTier | string): number {
  switch (plan) {
    case 'ultra':
      return 1000;
    case 'pro':
      return 150;
    default:
      return 25;
  }
}

export function formatIdr(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`;
}
