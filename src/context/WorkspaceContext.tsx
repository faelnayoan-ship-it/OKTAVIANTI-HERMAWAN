import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut, type User } from 'firebase/auth';
import { auth, googleProvider, testFirestoreConnection } from '../lib/firebase';
import { buildRagProjectContext } from '../lib/luauAnalyzer';
import { ttsPlayer } from '../lib/ttsPlayer';
import { generateTopicSummary, streamGeminiChat } from '../services/aiClient';
import {
  addChatMessage,
  addProjectFile,
  commitRepoFileVersion,
  createChatThread,
  createLuauProject,
  createRepoFile,
  createRepository,
  createStudioSnapshot,
  deleteChatThread,
  deleteLuauProject,
  deleteProjectFile,
  deleteRepository,
  deleteStudioSnapshot,
  ensureUserProfile,
  forkPublicRepository,
  isBootstrappedAdminEmail,
  rotateShareToken,
  saveProjectArchitectureSummary,
  starPublicRepository,
  submitBillingRequest,
  subscribeAppConfig,
  subscribeChats,
  subscribeMessages,
  subscribeProjectFiles,
  subscribeProjects,
  subscribePublicRepositories,
  subscribeRepoFiles,
  subscribeStudioSnapshots,
  subscribeUserBillingRequests,
  subscribeUserProfile,
  subscribeUserRepositories,
  toggleRepositoryVisibility,
  updateChatThread,
  updateUserProfileFields,
} from '../services/firestoreService';
import {
  getPlanDailyQuota,
  type ActiveEditorFile,
  type AppConfig,
  type AppRoute,
  type BillingRequest,
  type ChatMessage,
  type ChatThread,
  type CodeRepository,
  type LuauProject,
  type PresetRole,
  type ProjectFile,
  type RepoCategory,
  type RepoFile,
  type RepoVisibility,
  type StudioSnapshot,
  type UserProfile,
} from '../types/models';

export interface ToastState {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
}

interface WorkspaceContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  isAdmin: boolean;

  route: AppRoute;
  setRoute: (route: AppRoute) => void;

  chats: ChatThread[];
  activeChatId: string | null;
  setActiveChatId: (chatId: string | null) => void;
  messages: ChatMessage[];
  streamingReply: string;
  streamStatus: string;
  isGenerating: boolean;
  chatError: string | null;
  clearChatError: () => void;
  retryLastChat: () => Promise<void>;
  playingMessageId: string | null;

  selectedModel: string;
  setSelectedModel: (model: string) => Promise<void>;
  presetRole: PresetRole;
  setPresetRole: (role: PresetRole) => void;
  selectedProjectId: string;
  setSelectedProjectId: (projectId: string) => void;

  projects: LuauProject[];
  activeProjectId: string | null;
  setActiveProjectId: (id: string | null) => void;
  projectFiles: ProjectFile[];

  myRepos: CodeRepository[];
  publicRepos: CodeRepository[];
  activeRepoId: string | null;
  setActiveRepoId: (id: string | null) => void;
  repoFiles: RepoFile[];

  activeEditorFile: ActiveEditorFile | null;
  openInEditor: (file: ActiveEditorFile) => void;

  studioSnapshots: StudioSnapshot[];
  appConfig: AppConfig;
  billingRequests: BillingRequest[];

  pendingImagePrompt: string | null;
  sendGuiConceptToImageStudio: (htmlCode: string, title: string) => void;
  clearPendingImagePrompt: () => void;

  toast: ToastState | null;
  showToast: (message: string, tone?: 'info' | 'success' | 'error') => void;
  dismissToast: () => void;

  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;

  sendChatMessage: (
    prompt: string,
    imageAttachment?: { base64: string; mimeType: string }
  ) => Promise<void>;
  stopGeneration: () => void;
  startNewChat: () => void;
  renameChat: (chatId: string, title: string) => Promise<void>;
  removeChat: (chatId: string) => Promise<void>;
  toggleSpeakMessage: (messageId: string, text: string) => Promise<void>;

  createProject: (name: string, description: string) => Promise<void>;
  addFileToProject: (project: LuauProject, path: string, content: string) => Promise<void>;
  removeProjectFile: (project: LuauProject, file: ProjectFile) => Promise<void>;
  removeProject: (projectId: string) => Promise<void>;
  saveProjectSummary: (projectId: string, summary: string) => Promise<void>;

  createVaultRepo: (params: {
    name: string;
    description: string;
    category: RepoCategory;
    visibility: RepoVisibility;
  }) => Promise<void>;
  toggleRepoVis: (repo: CodeRepository) => Promise<void>;
  rotateRepoToken: (repoId: string) => Promise<void>;
  removeRepo: (repoId: string) => Promise<void>;
  addFileToRepo: (repo: CodeRepository, path: string, content: string) => Promise<void>;
  saveEditorCommit: (content: string, commitMessage: string) => Promise<void>;
  starRepo: (repo: CodeRepository) => Promise<void>;
  forkRepo: (repo: CodeRepository) => Promise<void>;

  saveSnapshot: (params: {
    type: StudioSnapshot['type'];
    title: string;
    summary: string;
    model: string;
    tags: string[];
  }) => Promise<void>;
  removeSnapshot: (snapshotId: string) => Promise<void>;

  updateProfilePrefs: (
    fields: Parameters<typeof updateUserProfileFields>[1]
  ) => Promise<void>;
  createBillingSubmission: (params: {
    targetPlan: 'pro' | 'ultra';
    paymentMethod: 'DANA' | 'GoPay';
    amountIdr: number;
    referenceNote: string;
  }) => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const [route, setRoute] = useState<AppRoute>('chat');
  const [chats, setChats] = useState<ChatThread[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streamingReply, setStreamingReply] = useState('');
  const [streamStatus, setStreamStatus] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);

  const [selectedModel, setSelectedModelState] = useState('gemini-3.8-flash');
  const [presetRole, setPresetRole] = useState<PresetRole>('general');
  const [selectedProjectId, setSelectedProjectId] = useState('');

  const [projects, setProjects] = useState<LuauProject[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [projectFiles, setProjectFiles] = useState<ProjectFile[]>([]);

  const [myRepos, setMyRepos] = useState<CodeRepository[]>([]);
  const [publicRepos, setPublicRepos] = useState<CodeRepository[]>([]);
  const [activeRepoId, setActiveRepoId] = useState<string | null>(null);
  const [repoFiles, setRepoFiles] = useState<RepoFile[]>([]);
  const [activeEditorFile, setActiveEditorFile] = useState<ActiveEditorFile | null>(null);

  const [studioSnapshots, setStudioSnapshots] = useState<StudioSnapshot[]>([]);
  const [appConfig, setAppConfig] = useState<AppConfig>({
    announcementBanner: '',
    maintenanceMode: false,
    danaNumber: '0812-3456-7890 (NexCode Official)',
    gopayNumber: '0812-3456-7890 (NexCode Official)',
    proPriceIdr: 49000,
    ultraPriceIdr: 129000,
  });
  const [billingRequests, setBillingRequests] = useState<BillingRequest[]>([]);
  const [pendingImagePrompt, setPendingImagePrompt] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const lastChatAttemptRef = useRef<{
    prompt: string;
    imageAttachment?: { base64: string; mimeType: string };
  } | null>(null);

  const clearChatError = useCallback(() => setChatError(null), []);

  const showToast = useCallback(
    (message: string, tone: 'info' | 'success' | 'error' = 'info') => {
      const id = Date.now();
      setToast({ id, message, tone });
      setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback(() => setToast(null), []);

  // Theme sync on <html>
  useEffect(() => {
    const theme = userProfile?.theme || 'dark';
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [userProfile?.theme]);

  // Auth listener + Firestore connection test
  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          await ensureUserProfile(user);
        } catch (err) {
          showToast(
            err instanceof Error ? err.message : 'Gagal memuat profil pengguna.',
            'error'
          );
        }
      } else {
        setUserProfile(null);
        setChats([]);
        setMessages([]);
        setProjects([]);
        setMyRepos([]);
        setPublicRepos([]);
        setStudioSnapshots([]);
        setBillingRequests([]);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [showToast]);

  // User-scoped Firestore subscriptions
  useEffect(() => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const unsubs = [
      subscribeUserProfile(uid, (profile) => {
        setUserProfile(profile);
        if (profile?.preferredModel) {
          setSelectedModelState(profile.preferredModel);
        }
      }),
      subscribeChats(uid, setChats),
      subscribeProjects(uid, (list) => {
        setProjects(list);
        setActiveProjectId((curr) => curr || list[0]?.id || null);
      }),
      subscribeUserRepositories(uid, (list) => {
        setMyRepos(list);
        setActiveRepoId((curr) => curr || list[0]?.id || null);
      }),
      subscribePublicRepositories(setPublicRepos),
      subscribeStudioSnapshots(uid, setStudioSnapshots),
      subscribeAppConfig(setAppConfig),
      subscribeUserBillingRequests(uid, setBillingRequests),
    ];
    return () => unsubs.forEach((u) => u());
  }, [firebaseUser]);

  // Active Chat messages
  useEffect(() => {
    if (!firebaseUser || !activeChatId) {
      setMessages([]);
      return;
    }
    const unsub = subscribeMessages(firebaseUser.uid, activeChatId, setMessages);
    return () => unsub();
  }, [firebaseUser, activeChatId]);

  // Active Project files (either activeProjectId on Projects page or selectedProjectId in Chat)
  const watchedProjectId = route === 'chat' ? selectedProjectId || activeProjectId : activeProjectId;
  useEffect(() => {
    if (!firebaseUser || !watchedProjectId) {
      setProjectFiles([]);
      return;
    }
    const unsub = subscribeProjectFiles(firebaseUser.uid, watchedProjectId, setProjectFiles);
    return () => unsub();
  }, [firebaseUser, watchedProjectId]);

  // Active Repo files
  useEffect(() => {
    if (!firebaseUser || !activeRepoId) {
      setRepoFiles([]);
      return;
    }
    const unsub = subscribeRepoFiles(activeRepoId, setRepoFiles);
    return () => unsub();
  }, [firebaseUser, activeRepoId]);

  const isAdmin =
    userProfile?.role === 'admin' ||
    userProfile?.role === 'owner' ||
    isBootstrappedAdminEmail(firebaseUser?.email);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Berhasil masuk ke NexCode Studio.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Login Google dibatalkan.', 'error');
    }
  }, [showToast]);

  const signOut = useCallback(async () => {
    ttsPlayer.stop();
    setPlayingMessageId(null);
    await firebaseSignOut(auth);
    setRoute('chat');
  }, []);

  const setSelectedModel = useCallback(
    async (model: string) => {
      setSelectedModelState(model);
      if (firebaseUser) {
        try {
          await updateUserProfileFields(firebaseUser.uid, { preferredModel: model });
        } catch {
          // non-blocking preference sync
        }
      }
    },
    [firebaseUser]
  );

  const startNewChat = useCallback(() => {
    setActiveChatId(null);
    setMessages([]);
    setStreamingReply('');
    setStreamStatus('');
    setChatError(null);
    setRoute('chat');
  }, []);

  const stopGeneration = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsGenerating(false);
    setStreamStatus('');
  }, []);

  const toggleSpeakMessage = useCallback(
    async (messageId: string, text: string) => {
      await ttsPlayer.speak({
        messageId,
        text,
        voiceName: userProfile?.ttsVoice || 'Kore',
        speed: userProfile?.ttsSpeed || 1.0,
        onStateChange: setPlayingMessageId,
        onError: (err) => showToast(`TTS: ${err} (fallback suara perangkat)`, 'info'),
      });
    },
    [userProfile?.ttsSpeed, userProfile?.ttsVoice, showToast]
  );

  const sendChatMessage = useCallback(
    async (prompt: string, imageAttachment?: { base64: string; mimeType: string }) => {
      if (!firebaseUser || !userProfile || isGenerating) return;
      const trimmed = prompt.trim();
      if (!trimmed) return;

      const limit = getPlanDailyQuota(userProfile.plan);
      if (userProfile.dailyUsedCount >= limit && !isAdmin) {
        showToast(
          `Kuota harian paket ${userProfile.plan.toUpperCase()} (${limit} request) telah habis.`,
          'error'
        );
        return;
      }

      setChatError(null);
      lastChatAttemptRef.current = { prompt: trimmed, imageAttachment };
      setIsGenerating(true);
      setStreamingReply('');
      setStreamStatus('Memproses permintaan Luau...');

      let chatId = activeChatId;
      const existingThread = chats.find((c) => c.id === chatId);
      let nextCount = existingThread?.messageCount || messages.length;

      try {
        if (!chatId) {
          chatId = await createChatThread({
            uid: firebaseUser.uid,
            title: trimmed.slice(0, 60),
            presetRole,
            projectId: selectedProjectId,
            model: selectedModel,
          });
          setActiveChatId(chatId);
          nextCount = 0;
        }

        const userMsgText = imageAttachment ? `${trimmed}\n\n[Lampiran Gambar]` : trimmed;
        await addChatMessage({
          uid: firebaseUser.uid,
          chatId,
          role: 'user',
          content: userMsgText,
          model: selectedModel,
          nextMessageCount: nextCount + 1,
        });
        nextCount += 1;

        let projectContext = '';
        if (selectedProjectId) {
          const boundProj = projects.find((p) => p.id === selectedProjectId);
          if (boundProj) {
            projectContext = buildRagProjectContext(
              boundProj.name,
              boundProj.architectureSummary,
              projectFiles,
              trimmed
            );
          }
        }

        let topicSummary = existingThread?.topicSummary || '';
        const priorMessages = messages.map((m) => ({ role: m.role, content: m.content }));
        if (priorMessages.length >= 12 && !topicSummary) {
          try {
            topicSummary = await generateTopicSummary('', priorMessages.slice(0, -6));
            await updateChatThread(firebaseUser.uid, chatId, { topicSummary });
          } catch {
            // optional background summary
          }
        }

        const controller = new AbortController();
        abortRef.current = controller;

        let buffer = '';
        const finalText = await streamGeminiChat({
          prompt: trimmed,
          modelId: selectedModel,
          presetRole,
          projectContext,
          topicSummary,
          history: priorMessages.slice(-14),
          webSearchEnabled: userProfile.webSearchEnabled,
          imageBase64: imageAttachment?.base64,
          imageMimeType: imageAttachment?.mimeType,
          signal: controller.signal,
          onDelta: (delta) => {
            buffer += delta;
            setStreamingReply(buffer);
            setStreamStatus('');
          },
          onStatus: (status) => {
            setStreamStatus(status);
          },
        });

        const textToSave = finalText.trim() || buffer.trim();
        if (textToSave) {
          await addChatMessage({
            uid: firebaseUser.uid,
            chatId,
            role: 'model',
            content: textToSave,
            model: selectedModel,
            nextMessageCount: nextCount + 1,
          });
          await updateUserProfileFields(firebaseUser.uid, {
            dailyUsedCount: userProfile.dailyUsedCount + 1,
          });
        }
      } catch (err) {
        if ((err as { name?: string })?.name !== 'AbortError') {
          const msg = err instanceof Error ? err.message : 'Gagal mengirim pesan AI.';
          setChatError(msg);
          showToast(msg, 'error');
        }
      } finally {
        abortRef.current = null;
        setIsGenerating(false);
        setStreamingReply('');
        setStreamStatus('');
      }
    },
    [
      activeChatId,
      chats,
      firebaseUser,
      isAdmin,
      isGenerating,
      messages,
      presetRole,
      projectFiles,
      projects,
      selectedModel,
      selectedProjectId,
      showToast,
      userProfile,
    ]
  );

  const retryLastChat = useCallback(async () => {
    const last = lastChatAttemptRef.current;
    if (!last || isGenerating) return;
    await sendChatMessage(last.prompt, last.imageAttachment);
  }, [isGenerating, sendChatMessage]);

  const renameChat = useCallback(
    async (chatId: string, title: string) => {
      if (!firebaseUser) return;
      await updateChatThread(firebaseUser.uid, chatId, { title: title.trim() });
      showToast('Judul percakapan diperbarui.', 'success');
    },
    [firebaseUser, showToast]
  );

  const removeChat = useCallback(
    async (chatId: string) => {
      if (!firebaseUser) return;
      await deleteChatThread(firebaseUser.uid, chatId);
      if (activeChatId === chatId) {
        setActiveChatId(null);
      }
      showToast('Riwayat chat dihapus.', 'info');
    },
    [activeChatId, firebaseUser, showToast]
  );

  const createProject = useCallback(
    async (name: string, description: string) => {
      if (!firebaseUser) return;
      const id = await createLuauProject(firebaseUser.uid, name, description);
      setActiveProjectId(id);
      showToast(`Project "${name}" dibuat.`, 'success');
    },
    [firebaseUser, showToast]
  );

  const addFileToProject = useCallback(
    async (project: LuauProject, path: string, content: string) => {
      if (!firebaseUser) return;
      await addProjectFile({
        uid: firebaseUser.uid,
        project,
        filePath: path,
        content,
      });
      showToast(`File ${path} diindeks ke RAG.`, 'success');
    },
    [firebaseUser, showToast]
  );

  const removeProjectFile = useCallback(
    async (project: LuauProject, file: ProjectFile) => {
      if (!firebaseUser) return;
      await deleteProjectFile(firebaseUser.uid, project, file);
      showToast(`File ${file.path} dihapus.`, 'info');
    },
    [firebaseUser, showToast]
  );

  const removeProject = useCallback(
    async (projectId: string) => {
      if (!firebaseUser) return;
      await deleteLuauProject(firebaseUser.uid, projectId);
      if (activeProjectId === projectId) setActiveProjectId(null);
      if (selectedProjectId === projectId) setSelectedProjectId('');
      showToast('Project RAG dihapus.', 'info');
    },
    [activeProjectId, firebaseUser, selectedProjectId, showToast]
  );

  const saveProjectSummary = useCallback(
    async (projectId: string, summary: string) => {
      if (!firebaseUser) return;
      await saveProjectArchitectureSummary(firebaseUser.uid, projectId, summary);
      showToast('Ringkasan arsitektur disimpan.', 'success');
    },
    [firebaseUser, showToast]
  );

  const createVaultRepo = useCallback(
    async (params: {
      name: string;
      description: string;
      category: RepoCategory;
      visibility: RepoVisibility;
    }) => {
      if (!firebaseUser || !userProfile) return;
      const id = await createRepository({
        ownerUid: firebaseUser.uid,
        ownerUsername: userProfile.username,
        ...params,
      });
      setActiveRepoId(id);
      showToast(`Repository "${params.name}" dibuat.`, 'success');
    },
    [firebaseUser, showToast, userProfile]
  );

  const toggleRepoVis = useCallback(
    async (repo: CodeRepository) => {
      const next: RepoVisibility = repo.visibility === 'public' ? 'private' : 'public';
      await toggleRepositoryVisibility(repo, next);
      showToast(`Visibilitas diubah ke ${next}.`, 'success');
    },
    [showToast]
  );

  const rotateRepoToken = useCallback(
    async (repoId: string) => {
      await rotateShareToken(repoId);
      showToast('Share token baru dibuat.', 'success');
    },
    [showToast]
  );

  const removeRepo = useCallback(
    async (repoId: string) => {
      await deleteRepository(repoId);
      if (activeRepoId === repoId) setActiveRepoId(null);
      showToast('Repository dihapus.', 'info');
    },
    [activeRepoId, showToast]
  );

  const addFileToRepo = useCallback(
    async (repo: CodeRepository, path: string, content: string) => {
      if (!firebaseUser) return;
      await createRepoFile({
        ownerUid: firebaseUser.uid,
        repo,
        filePath: path,
        content,
      });
      showToast(`Script ${path} ditambahkan ke Vault.`, 'success');
    },
    [firebaseUser, showToast]
  );

  const openInEditor = useCallback((file: ActiveEditorFile) => {
    setActiveEditorFile(file);
    setRoute('editor');
  }, []);

  const saveEditorCommit = useCallback(
    async (content: string, commitMessage: string) => {
      if (!firebaseUser || !activeEditorFile || activeEditorFile.readOnly) return;
      const repo = myRepos.find((r) => r.id === activeEditorFile.repoId);
      const nextVersion = await commitRepoFileVersion({
        ownerUid: firebaseUser.uid,
        repoVisibility: repo?.visibility || 'private',
        repoId: activeEditorFile.repoId,
        fileId: activeEditorFile.fileId,
        path: activeEditorFile.path,
        content,
        currentVersion: activeEditorFile.version,
        commitMessage,
      });
      setActiveEditorFile((prev) =>
        prev ? { ...prev, content, version: nextVersion } : null
      );
      showToast(`Commit v${nextVersion} tersimpan.`, 'success');
    },
    [activeEditorFile, firebaseUser, myRepos, showToast]
  );

  const starRepo = useCallback(
    async (repo: CodeRepository) => {
      await starPublicRepository(repo);
      showToast(`Memberi bintang pada ${repo.name}.`, 'success');
    },
    [showToast]
  );

  const forkRepo = useCallback(
    async (repo: CodeRepository) => {
      if (!userProfile) return;
      const newId = await forkPublicRepository(repo, userProfile);
      setActiveRepoId(newId);
      setRoute('vault');
      showToast(`Repository ${repo.name} berhasil di-fork ke Vault Anda.`, 'success');
    },
    [showToast, userProfile]
  );

  const saveSnapshot = useCallback(
    async (params: {
      type: StudioSnapshot['type'];
      title: string;
      summary: string;
      model: string;
      tags: string[];
    }) => {
      if (!firebaseUser) return;
      await createStudioSnapshot({ uid: firebaseUser.uid, ...params });
      showToast('Disimpan ke Cloud Snapshots.', 'success');
    },
    [firebaseUser, showToast]
  );

  const removeSnapshot = useCallback(
    async (snapshotId: string) => {
      if (!firebaseUser) return;
      await deleteStudioSnapshot(firebaseUser.uid, snapshotId);
      showToast('Snapshot dihapus.', 'info');
    },
    [firebaseUser, showToast]
  );

  const updateProfilePrefs = useCallback(
    async (fields: Parameters<typeof updateUserProfileFields>[1]) => {
      if (!firebaseUser) return;
      await updateUserProfileFields(firebaseUser.uid, fields);
      showToast('Pengaturan disimpan.', 'success');
    },
    [firebaseUser, showToast]
  );

  const createBillingSubmission = useCallback(
    async (params: {
      targetPlan: 'pro' | 'ultra';
      paymentMethod: 'DANA' | 'GoPay';
      amountIdr: number;
      referenceNote: string;
    }) => {
      if (!firebaseUser || !userProfile) return;
      await submitBillingRequest({
        uid: firebaseUser.uid,
        email: userProfile.email,
        ...params,
      });
      showToast('Bukti pembayaran dikirim untuk verifikasi admin.', 'success');
    },
    [firebaseUser, showToast, userProfile]
  );

  const sendGuiConceptToImageStudio = useCallback((htmlCode: string, title: string) => {
    const cleanText = htmlCode
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 260);
    setPendingImagePrompt(
      `Desain konsep UI game Roblox modern bergaya dark futuristic untuk "${title}". Elemen interface: ${cleanText}. Tampilan clean vector HUD, sharp cyan & slate highlights, high contrast, crisp typography.`
    );
    setRoute('image');
  }, []);

  const clearPendingImagePrompt = useCallback(() => {
    setPendingImagePrompt(null);
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        authReady,
        firebaseUser,
        userProfile,
        isAdmin,
        route,
        setRoute,
        chats,
        activeChatId,
        setActiveChatId,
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
        activeProjectId,
        setActiveProjectId,
        projectFiles,
        myRepos,
        publicRepos,
        activeRepoId,
        setActiveRepoId,
        repoFiles,
        activeEditorFile,
        openInEditor,
        studioSnapshots,
        appConfig,
        billingRequests,
        pendingImagePrompt,
        sendGuiConceptToImageStudio,
        clearPendingImagePrompt,
        toast,
        showToast,
        dismissToast,
        signInWithGoogle,
        signOut,
        sendChatMessage,
        stopGeneration,
        startNewChat,
        renameChat,
        removeChat,
        toggleSpeakMessage,
        createProject,
        addFileToProject,
        removeProjectFile,
        removeProject,
        saveProjectSummary,
        createVaultRepo,
        toggleRepoVis,
        rotateRepoToken,
        removeRepo,
        addFileToRepo,
        saveEditorCommit,
        starRepo,
        forkRepo,
        saveSnapshot,
        removeSnapshot,
        updateProfilePrefs,
        createBillingSubmission,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
