import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import { extractLuauSymbols } from '../lib/luauAnalyzer';
import {
  BOOTSTRAPPED_ADMIN_EMAILS,
  type AppConfig,
  type BillingRequest,
  type ChatMessage,
  type ChatThread,
  type CodeRepository,
  type LuauProject,
  type PlanTier,
  type PresetRole,
  type ProjectFile,
  type RepoCategory,
  type RepoFile,
  type RepoFileVersion,
  type RepoVisibility,
  type StudioSnapshot,
  type UserProfile,
  type UserRole,
} from '../types/models';

function sanitizeUsername(raw: string, uid: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
  if (cleaned.length >= 2) return cleaned;
  return `dev_${uid.slice(0, 8)}`;
}

function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function isBootstrappedAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return BOOTSTRAPPED_ADMIN_EMAILS.includes(email.toLowerCase());
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const email = user.email || `${user.uid}@nexcode.local`;
    const isAdmin = isBootstrappedAdminEmail(email) && user.emailVerified;
    const baseName = email.split('@')[0] || user.displayName || 'developer';
    const username = sanitizeUsername(baseName, user.uid);

    const newProfile: UserProfile = {
      uid: user.uid,
      email,
      displayName: (user.displayName || username).slice(0, 80),
      username,
      photoUrl: (user.photoURL || '').slice(0, 1000),
      role: isAdmin ? 'owner' : 'user',
      plan: isAdmin ? 'ultra' : 'free',
      preferredModel: 'gemini-3.8-flash',
      theme: 'dark',
      ttsEnabled: false,
      ttsVoice: 'Kore',
      ttsSpeed: 1.0,
      webSearchEnabled: false,
      dailyUsedCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, newProfile);
    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void
): Unsubscribe {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      onData(snap.exists() ? (snap.data() as UserProfile) : null);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function updateUserProfileFields(
  uid: string,
  fields: Partial<
    Pick<
      UserProfile,
      | 'displayName'
      | 'username'
      | 'preferredModel'
      | 'theme'
      | 'ttsEnabled'
      | 'ttsVoice'
      | 'ttsSpeed'
      | 'webSearchEnabled'
      | 'dailyUsedCount'
    >
  >
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const payload: Record<string, unknown> = { ...fields, updatedAt: serverTimestamp() };
    if (typeof fields.username === 'string') {
      payload.username = sanitizeUsername(fields.username, uid);
    }
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Chats & Messages ---

export function subscribeChats(
  uid: string,
  onData: (threads: ChatThread[]) => void
): Unsubscribe {
  const path = `users/${uid}/chats`;
  const q = query(collection(db, 'users', uid, 'chats'), orderBy('updatedAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ ...(d.data() as Omit<ChatThread, 'id'>), id: d.id })));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeMessages(
  uid: string,
  chatId: string,
  onData: (messages: ChatMessage[]) => void
): Unsubscribe {
  const path = `users/${uid}/chats/${chatId}/messages`;
  const q = query(
    collection(db, 'users', uid, 'chats', chatId, 'messages'),
    orderBy('createdAt', 'asc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ ...(d.data() as Omit<ChatMessage, 'id'>), id: d.id })));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createChatThread(params: {
  uid: string;
  title: string;
  presetRole: PresetRole;
  projectId: string;
  model: string;
}): Promise<string> {
  const chatId = generateId('chat');
  const path = `users/${params.uid}/chats/${chatId}`;
  try {
    await setDoc(doc(db, 'users', params.uid, 'chats', chatId), {
      uid: params.uid,
      title: params.title.slice(0, 120) || 'Chat Baru Luau',
      topicSummary: '',
      presetRole: params.presetRole,
      projectId: params.projectId || '',
      model: params.model,
      messageCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return chatId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateChatThread(
  uid: string,
  chatId: string,
  fields: Partial<
    Pick<ChatThread, 'title' | 'topicSummary' | 'presetRole' | 'projectId' | 'model' | 'messageCount'>
  >
): Promise<void> {
  const path = `users/${uid}/chats/${chatId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'chats', chatId), {
      ...fields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addChatMessage(params: {
  uid: string;
  chatId: string;
  role: 'user' | 'model';
  content: string;
  model: string;
  nextMessageCount: number;
}): Promise<string> {
  const messageId = generateId('msg');
  const path = `users/${params.uid}/chats/${params.chatId}/messages/${messageId}`;
  try {
    await setDoc(doc(db, 'users', params.uid, 'chats', params.chatId, 'messages', messageId), {
      uid: params.uid,
      chatId: params.chatId,
      role: params.role,
      content: params.content.slice(0, 119000),
      model: params.model,
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'users', params.uid, 'chats', params.chatId), {
      messageCount: params.nextMessageCount,
      updatedAt: serverTimestamp(),
    });
    return messageId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteChatThread(uid: string, chatId: string): Promise<void> {
  const path = `users/${uid}/chats/${chatId}`;
  try {
    const msgsSnap = await getDocs(collection(db, 'users', uid, 'chats', chatId, 'messages'));
    const batch = writeBatch(db);
    msgsSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'users', uid, 'chats', chatId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- RAG Workspace Projects ---

export function subscribeProjects(
  uid: string,
  onData: (projects: LuauProject[]) => void
): Unsubscribe {
  const path = `users/${uid}/projects`;
  const q = query(collection(db, 'users', uid, 'projects'), orderBy('updatedAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ ...(d.data() as Omit<LuauProject, 'id'>), id: d.id })));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeProjectFiles(
  uid: string,
  projectId: string,
  onData: (files: ProjectFile[]) => void
): Unsubscribe {
  const path = `users/${uid}/projects/${projectId}/files`;
  const q = query(
    collection(db, 'users', uid, 'projects', projectId, 'files'),
    orderBy('updatedAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ ...(d.data() as Omit<ProjectFile, 'id'>), id: d.id })));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createLuauProject(
  uid: string,
  name: string,
  description: string
): Promise<string> {
  const projectId = generateId('proj');
  const path = `users/${uid}/projects/${projectId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'projects', projectId), {
      uid,
      name: name.slice(0, 80),
      description: description.slice(0, 500),
      fileCount: 0,
      symbolCount: 0,
      architectureSummary: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return projectId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addProjectFile(params: {
  uid: string;
  project: LuauProject;
  filePath: string;
  content: string;
}): Promise<void> {
  const fileId = generateId('pfile');
  const path = `users/${params.uid}/projects/${params.project.id}/files/${fileId}`;
  try {
    const { symbols } = extractLuauSymbols(params.content);
    const trimmedSymbols = symbols.map((s) => s.slice(0, 80)).slice(0, 40);
    await setDoc(
      doc(db, 'users', params.uid, 'projects', params.project.id, 'files', fileId),
      {
        uid: params.uid,
        projectId: params.project.id,
        path: params.filePath.slice(0, 200),
        content: params.content.slice(0, 64000),
        symbolsCount: trimmedSymbols.length,
        symbols: trimmedSymbols,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }
    );

    await updateDoc(doc(db, 'users', params.uid, 'projects', params.project.id), {
      fileCount: params.project.fileCount + 1,
      symbolCount: params.project.symbolCount + trimmedSymbols.length,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveProjectArchitectureSummary(
  uid: string,
  projectId: string,
  summary: string
): Promise<void> {
  const path = `users/${uid}/projects/${projectId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'projects', projectId), {
      architectureSummary: summary.slice(0, 12000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteLuauProject(uid: string, projectId: string): Promise<void> {
  const path = `users/${uid}/projects/${projectId}`;
  try {
    const filesSnap = await getDocs(collection(db, 'users', uid, 'projects', projectId, 'files'));
    const batch = writeBatch(db);
    filesSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'users', uid, 'projects', projectId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteProjectFile(
  uid: string,
  project: LuauProject,
  file: ProjectFile
): Promise<void> {
  const path = `users/${uid}/projects/${project.id}/files/${file.id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'projects', project.id, 'files', file.id));
    await updateDoc(doc(db, 'users', uid, 'projects', project.id), {
      fileCount: Math.max(0, project.fileCount - 1),
      symbolCount: Math.max(0, project.symbolCount - file.symbolsCount),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Script Vault & Explore ---

export function subscribeUserRepositories(
  uid: string,
  onData: (repos: CodeRepository[]) => void
): Unsubscribe {
  const path = 'repositories(mine)';
  const q = query(
    collection(db, 'repositories'),
    where('ownerUid', '==', uid),
    orderBy('updatedAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ ...(d.data() as Omit<CodeRepository, 'id'>), id: d.id })));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribePublicRepositories(
  onData: (repos: CodeRepository[]) => void
): Unsubscribe {
  const path = 'repositories(public)';
  const q = query(
    collection(db, 'repositories'),
    where('visibility', '==', 'public'),
    orderBy('starsCount', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ ...(d.data() as Omit<CodeRepository, 'id'>), id: d.id })));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeRepoFiles(
  repoId: string,
  onData: (files: RepoFile[]) => void
): Unsubscribe {
  const path = `repositories/${repoId}/files`;
  const q = query(collection(db, 'repositories', repoId, 'files'), orderBy('updatedAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ ...(d.data() as Omit<RepoFile, 'id'>), id: d.id })));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createRepository(params: {
  ownerUid: string;
  ownerUsername: string;
  name: string;
  description: string;
  category: RepoCategory;
  visibility: RepoVisibility;
}): Promise<string> {
  const repoId = generateId('repo');
  const path = `repositories/${repoId}`;
  const slug =
    params.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 75) || 'repo';

  try {
    await setDoc(doc(db, 'repositories', repoId), {
      ownerUid: params.ownerUid,
      ownerUsername: params.ownerUsername.slice(0, 40),
      name: params.name.slice(0, 80),
      slug,
      description: params.description.slice(0, 500),
      category: params.category,
      visibility: params.visibility,
      shareToken: generateId('tok'),
      starsCount: 0,
      forksCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return repoId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleRepositoryVisibility(
  repo: CodeRepository,
  nextVisibility: RepoVisibility
): Promise<void> {
  const path = `repositories/${repo.id}`;
  try {
    const filesSnap = await getDocs(collection(db, 'repositories', repo.id, 'files'));
    const batch = writeBatch(db);
    batch.update(doc(db, 'repositories', repo.id), {
      visibility: nextVisibility,
      updatedAt: serverTimestamp(),
    });
    filesSnap.docs.forEach((d) => {
      batch.update(d.ref, {
        visibility: nextVisibility,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function rotateShareToken(repoId: string): Promise<string> {
  const nextToken = generateId('tok');
  const path = `repositories/${repoId}`;
  try {
    await updateDoc(doc(db, 'repositories', repoId), {
      shareToken: nextToken,
      updatedAt: serverTimestamp(),
    });
    return nextToken;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRepository(repoId: string): Promise<void> {
  const path = `repositories/${repoId}`;
  try {
    const filesSnap = await getDocs(collection(db, 'repositories', repoId, 'files'));
    const batch = writeBatch(db);
    for (const fileDoc of filesSnap.docs) {
      const versSnap = await getDocs(
        collection(db, 'repositories', repoId, 'files', fileDoc.id, 'versions')
      );
      versSnap.docs.forEach((v) => batch.delete(v.ref));
      batch.delete(fileDoc.ref);
    }
    batch.delete(doc(db, 'repositories', repoId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createRepoFile(params: {
  ownerUid: string;
  repo: CodeRepository;
  filePath: string;
  content: string;
}): Promise<string> {
  const fileId = generateId('rfile');
  const path = `repositories/${params.repo.id}/files/${fileId}`;
  try {
    await setDoc(doc(db, 'repositories', params.repo.id, 'files', fileId), {
      ownerUid: params.ownerUid,
      visibility: params.repo.visibility,
      repoId: params.repo.id,
      path: params.filePath.slice(0, 200),
      content: params.content.slice(0, 64000),
      version: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const verId = generateId('ver');
    await setDoc(
      doc(db, 'repositories', params.repo.id, 'files', fileId, 'versions', verId),
      {
        ownerUid: params.ownerUid,
        visibility: params.repo.visibility,
        repoId: params.repo.id,
        fileId,
        path: params.filePath.slice(0, 200),
        content: params.content.slice(0, 64000),
        version: 1,
        commitMessage: 'Initial commit',
        createdAt: serverTimestamp(),
      }
    );

    return fileId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function commitRepoFileVersion(params: {
  ownerUid: string;
  repoVisibility: RepoVisibility;
  repoId: string;
  fileId: string;
  path: string;
  content: string;
  currentVersion: number;
  commitMessage: string;
}): Promise<number> {
  const nextVersion = params.currentVersion + 1;
  const docPath = `repositories/${params.repoId}/files/${params.fileId}`;
  try {
    await updateDoc(doc(db, 'repositories', params.repoId, 'files', params.fileId), {
      content: params.content.slice(0, 64000),
      version: nextVersion,
      updatedAt: serverTimestamp(),
    });

    const verId = generateId('ver');
    await setDoc(
      doc(db, 'repositories', params.repoId, 'files', params.fileId, 'versions', verId),
      {
        ownerUid: params.ownerUid,
        visibility: params.repoVisibility,
        repoId: params.repoId,
        fileId: params.fileId,
        path: params.path.slice(0, 200),
        content: params.content.slice(0, 64000),
        version: nextVersion,
        commitMessage: (params.commitMessage || `Update v${nextVersion}`).slice(0, 200),
        createdAt: serverTimestamp(),
      }
    );

    return nextVersion;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function fetchRepoFileVersions(
  repoId: string,
  fileId: string
): Promise<RepoFileVersion[]> {
  const path = `repositories/${repoId}/files/${fileId}/versions`;
  try {
    const q = query(
      collection(db, 'repositories', repoId, 'files', fileId, 'versions'),
      orderBy('version', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<RepoFileVersion, 'id'>),
      id: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function starPublicRepository(repo: CodeRepository): Promise<void> {
  const path = `repositories/${repo.id}`;
  try {
    await updateDoc(doc(db, 'repositories', repo.id), {
      starsCount: repo.starsCount + 1,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function forkPublicRepository(
  sourceRepo: CodeRepository,
  user: UserProfile
): Promise<string> {
  const newRepoId = generateId('repo');
  const path = `repositories/${newRepoId}`;
  try {
    const sourceFilesSnap = await getDocs(collection(db, 'repositories', sourceRepo.id, 'files'));

    await updateDoc(doc(db, 'repositories', sourceRepo.id), {
      forksCount: sourceRepo.forksCount + 1,
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'repositories', newRepoId), {
      ownerUid: user.uid,
      ownerUsername: user.username.slice(0, 40),
      name: `${sourceRepo.name} (Fork)`.slice(0, 80),
      slug: `${sourceRepo.slug}-fork`.slice(0, 80),
      description: sourceRepo.description.slice(0, 500),
      category: sourceRepo.category,
      visibility: 'private',
      shareToken: generateId('tok'),
      starsCount: 0,
      forksCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const fileDoc of sourceFilesSnap.docs) {
      const f = fileDoc.data() as Omit<RepoFile, 'id'>;
      const newFileId = generateId('rfile');
      await setDoc(doc(db, 'repositories', newRepoId, 'files', newFileId), {
        ownerUid: user.uid,
        visibility: 'private',
        repoId: newRepoId,
        path: f.path,
        content: f.content,
        version: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    return newRepoId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Studio Snapshots (3D Presets, Image Prompts, Voice Notes) ---

export function subscribeStudioSnapshots(
  uid: string,
  onData: (snapshots: StudioSnapshot[]) => void
): Unsubscribe {
  const path = `users/${uid}/studioSnapshots`;
  const q = query(
    collection(db, 'users', uid, 'studioSnapshots'),
    orderBy('updatedAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ ...(d.data() as Omit<StudioSnapshot, 'id'>), id: d.id })));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createStudioSnapshot(params: {
  uid: string;
  type: StudioSnapshot['type'];
  title: string;
  summary: string;
  model: string;
  tags: string[];
}): Promise<void> {
  const snapId = generateId('snap');
  const path = `users/${params.uid}/studioSnapshots/${snapId}`;
  try {
    await setDoc(doc(db, 'users', params.uid, 'studioSnapshots', snapId), {
      uid: params.uid,
      type: params.type,
      title: params.title.slice(0, 120),
      summary: params.summary.slice(0, 4000),
      model: params.model.slice(0, 64),
      tags: params.tags.slice(0, 8).map((t) => t.slice(0, 32)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteStudioSnapshot(uid: string, snapshotId: string): Promise<void> {
  const path = `users/${uid}/studioSnapshots/${snapshotId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'studioSnapshots', snapshotId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Billing & Global Config ---

export function subscribeAppConfig(onData: (config: AppConfig) => void): Unsubscribe {
  const defaultConfig: AppConfig = {
    announcementBanner: '',
    maintenanceMode: false,
    danaNumber: '0812-3456-7890 (NexCode Official)',
    gopayNumber: '0812-3456-7890 (NexCode Official)',
    proPriceIdr: 49000,
    ultraPriceIdr: 129000,
  };
  return onSnapshot(
    doc(db, 'appConfig', 'global'),
    (snap) => {
      onData(snap.exists() ? (snap.data() as AppConfig) : defaultConfig);
    },
    () => {
      onData(defaultConfig);
    }
  );
}

export function subscribeUserBillingRequests(
  uid: string,
  onData: (requests: BillingRequest[]) => void
): Unsubscribe {
  const path = 'billingRequests(mine)';
  const q = query(
    collection(db, 'billingRequests'),
    where('uid', '==', uid),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ ...(d.data() as Omit<BillingRequest, 'id'>), id: d.id })));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function submitBillingRequest(params: {
  uid: string;
  email: string;
  targetPlan: 'pro' | 'ultra';
  paymentMethod: 'DANA' | 'GoPay';
  amountIdr: number;
  referenceNote: string;
}): Promise<void> {
  const requestId = generateId('bill');
  const path = `billingRequests/${requestId}`;
  try {
    await setDoc(doc(db, 'billingRequests', requestId), {
      uid: params.uid,
      email: params.email.slice(0, 320),
      targetPlan: params.targetPlan,
      paymentMethod: params.paymentMethod,
      amountIdr: params.amountIdr,
      referenceNote: params.referenceNote.slice(0, 300),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Admin SaaS Dashboard Operations ---

export async function fetchAllUsersAdmin(): Promise<UserProfile[]> {
  const path = 'users(all)';
  try {
    const snap = await getDocs(collection(db, 'users'));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllBillingRequestsAdmin(): Promise<BillingRequest[]> {
  const path = 'billingRequests(all)';
  try {
    const q = query(collection(db, 'billingRequests'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<BillingRequest, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function reviewBillingRequestAdmin(
  request: BillingRequest,
  decision: 'approved' | 'rejected'
): Promise<void> {
  const path = `billingRequests/${request.id}`;
  try {
    await updateDoc(doc(db, 'billingRequests', request.id), {
      status: decision,
      updatedAt: serverTimestamp(),
    });
    if (decision === 'approved') {
      await updateDoc(doc(db, 'users', request.uid), {
        plan: request.targetPlan,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserTierAdmin(
  uid: string,
  plan: PlanTier,
  role: UserRole
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      plan,
      role,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveAppConfigAdmin(config: Omit<AppConfig, 'updatedAt'>): Promise<void> {
  const path = 'appConfig/global';
  try {
    await setDoc(doc(db, 'appConfig', 'global'), {
      announcementBanner: config.announcementBanner.slice(0, 400),
      maintenanceMode: config.maintenanceMode,
      danaNumber: config.danaNumber.slice(0, 40),
      gopayNumber: config.gopayNumber.slice(0, 40),
      proPriceIdr: Number(config.proPriceIdr) || 0,
      ultraPriceIdr: Number(config.ultraPriceIdr) || 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
