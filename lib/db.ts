import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit as firestoreLimit,
  writeBatch,
} from "firebase/firestore";
import { getDbInstance } from "./firebase";
import { User, Project, Generation, Article, Workspace, BlogGeneration, AdGeneration } from "./types";
import { getEffectivePlanLimits } from "./plan-resolver";

function db() {
  return getDbInstance();
}

// ── Users ──

export async function getUser(uid: string): Promise<User | null> {
  const snap = await getDoc(doc(db(), "users", uid));
  return snap.exists() ? (snap.data() as User) : null;
}

export async function createUser(uid: string, data: Partial<User> & { referredByCode?: string }): Promise<void> {
  const workspaceId = `ws_${uid}`;
  const now = new Date().toISOString();
  const database = db();

  // Generate a referral code from the first 8 chars of the UID
  const referralCode = uid.slice(0, 8);

  // Batched write — both user + workspace succeed or both fail
  const batch = writeBatch(database);

  batch.set(doc(database, "workspaces", workspaceId), {
    id: workspaceId,
    name: data.name ? `${data.name}'s Workspace` : "My Workspace",
    ownerId: uid,
    members: [{
      userId: uid,
      email: data.email ?? "",
      name: data.name ?? "",
      role: "owner",
      joinedAt: now,
    }],
    memberIds: [uid],
    createdAt: now,
  });

  // Strip referredByCode from data — it's not a User field
  const { referredByCode, ...userData } = data;
  void referredByCode; // used below via the captured variable

  batch.set(doc(database, "users", uid), {
    id: uid,
    email: data.email ?? "",
    name: data.name ?? "",
    plan: process.env.NODE_ENV === "development" ? "agency" : "free",
    generationsUsed: 0,
    billingPeriodStart: now,
    createdAt: now,
    defaultWorkspaceId: workspaceId,
    referralCode,
    referralCount: 0,
    ...userData,
  });

  await batch.commit();
}

export async function updateUser(uid: string, data: Partial<User>): Promise<void> {
  await updateDoc(doc(db(),"users", uid), data);
}

// ── Workspaces ──

export async function createWorkspace(workspace: Workspace): Promise<void> {
  await setDoc(doc(db(), "workspaces", workspace.id), workspace);
}

export async function getWorkspace(workspaceId: string): Promise<Workspace | null> {
  const snap = await getDoc(doc(db(), "workspaces", workspaceId));
  return snap.exists() ? (snap.data() as Workspace) : null;
}

export async function getWorkspaces(userId: string): Promise<Workspace[]> {
  const q = query(
    collection(db(), "workspaces"),
    where("ownerId", "==", userId),
    orderBy("createdAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as Workspace);
}

// ── Projects ──

export async function getProjects(userId: string): Promise<Project[]> {
  const q = query(collection(db(),"projects"), where("userId", "==", userId), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data() as Project;
    return { ...data, platforms: data.platforms ?? [], pillars: data.pillars ?? [] };
  }).filter((p) => !p.trashedAt);
}

export async function getTrashedProjects(userId: string): Promise<Project[]> {
  const q = query(collection(db(),"projects"), where("userId", "==", userId), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data() as Project;
    return { ...data, platforms: data.platforms ?? [], pillars: data.pillars ?? [] };
  }).filter((p) => !!p.trashedAt);
}

export async function trashProject(projectId: string): Promise<void> {
  await updateDoc(doc(db(),"projects", projectId), { trashedAt: new Date().toISOString() });
}

export async function restoreProject(projectId: string): Promise<void> {
  await updateDoc(doc(db(),"projects", projectId), { trashedAt: null });
}

/** Permanently delete projects that have been in trash for more than 30 days */
export async function purgeExpiredTrashedProjects(userId: string): Promise<number> {
  const trashed = await getTrashedProjects(userId);
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  let purged = 0;
  for (const p of trashed) {
    if (p.trashedAt && new Date(p.trashedAt).getTime() < thirtyDaysAgo) {
      await deleteDoc(doc(db(),"projects", p.id));
      purged++;
    }
  }
  return purged;
}

export async function getProject(projectId: string): Promise<Project | null> {
  const snap = await getDoc(doc(db(),"projects", projectId));
  if (!snap.exists()) return null;
  const data = snap.data() as Project;
  return { ...data, platforms: data.platforms ?? [], pillars: data.pillars ?? [] };
}

export async function validateProjectLimits(userId: string): Promise<string | null> {
  const user = await getUser(userId);
  if (!user) return "User not found";
  const { limits } = getEffectivePlanLimits(user);

  const projects = await getProjects(userId);
  if (projects.length >= limits.projects) {
    return `Project limit reached (${limits.projects} on your current plan). Upgrade for more.`;
  }

  return null;
}

export async function createProject(project: Project): Promise<string | null> {
  // Server-side project count enforcement
  const error = await validateProjectLimits(project.userId);
  if (error) return error;

  await setDoc(doc(db(),"projects", project.id), project);
  return null;
}

export async function updateProject(projectId: string, data: Partial<Project>): Promise<void> {
  await updateDoc(doc(db(),"projects", projectId), data as Record<string, unknown>);
}

export async function deleteProject(projectId: string): Promise<void> {
  await deleteDoc(doc(db(),"projects", projectId));
}

// ── Generations ──

export async function createGeneration(generation: Generation): Promise<void> {
  await setDoc(doc(db(),"generations", generation.id), generation);
}

export type HistoryEntry = Generation | BlogGeneration | AdGeneration;

export async function getGenerations(userId: string, projectId: string, maxResults: number = 20): Promise<HistoryEntry[]> {
  const q = query(
    collection(db(),"generations"),
    where("userId", "==", userId),
    where("projectId", "==", projectId),
    orderBy("createdAt", "desc"),
    firestoreLimit(maxResults)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    if (data.generationType === "blog") {
      return {
        ...data,
        pillarId: data.pillarId ?? "",
        pillarLabel: data.pillarLabel ?? "",
        topic: data.topic ?? "",
        draft: data.draft ?? "",
        outline: data.outline ?? [],
        answerIntentQueries: data.answerIntentQueries ?? [],
        faqPairs: data.faqPairs ?? [],
        articleSchema: data.articleSchema ?? null,
        starred: data.starred ?? false,
      } as BlogGeneration;
    }
    if (data.generationType === "ad") {
      return {
        ...data,
        adPlatformIds: data.adPlatformIds ?? [],
        adResults: data.adResults ?? [],
        offerDetails: data.offerDetails ?? "",
        landingUrl: data.landingUrl ?? "",
        starred: data.starred ?? false,
      } as AdGeneration;
    }
    return {
      ...data,
      masterContent: data.masterContent ?? "",
      pillarId: data.pillarId ?? "",
      pillarLabel: data.pillarLabel ?? "",
      platforms: data.platforms ?? [],
      results: data.results ?? [],
      hooks: data.hooks ?? [],
      starred: data.starred ?? false,
    } as Generation;
  });
}

/** Lightweight cross-project generation feed. Returns metadata only — strips results/masterContent to reduce memory. */
export async function getRecentGenerations(userId: string, maxResults: number = 10): Promise<GenerationMeta[]> {
  // Requires composite index: userId ASC, createdAt DESC
  const q = query(
    collection(db(), "generations"),
    where("userId", "==", userId),
    orderBy("createdAt", "desc"),
    firestoreLimit(maxResults)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: data.id,
      projectId: data.projectId,
      generationType: data.generationType,
      pillarId: data.pillarId ?? "",
      pillarLabel: data.pillarLabel ?? "",
      platforms: data.platforms ?? [],
      adPlatformIds: data.adPlatformIds,
      createdAt: data.createdAt,
      starred: data.starred ?? false,
    };
  });
}

/** Metadata-only shape for the activity feed — avoids keeping full results in memory. */
export interface GenerationMeta {
  id: string;
  projectId: string;
  generationType?: string;
  pillarId: string;
  pillarLabel: string;
  platforms: string[];
  adPlatformIds?: string[];
  createdAt: string;
  starred: boolean;
}

export async function getGeneration(generationId: string): Promise<Generation | null> {
  const snap = await getDoc(doc(db(), "generations", generationId));
  return snap.exists() ? (snap.data() as Generation) : null;
}

export async function deleteGeneration(generationId: string): Promise<void> {
  await deleteDoc(doc(db(), "generations", generationId));
}

export async function toggleGenerationStar(generationId: string, starred: boolean): Promise<void> {
  await updateDoc(doc(db(), "generations", generationId), { starred });
}

// ── Articles ──

export async function getArticles(userId: string, projectId: string): Promise<Article[]> {
  const q = query(
    collection(db(), "articles"),
    where("userId", "==", userId),
    where("projectId", "==", projectId),
    orderBy("createdAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as Article);
}

export async function getArticle(articleId: string): Promise<Article | null> {
  const snap = await getDoc(doc(db(), "articles", articleId));
  return snap.exists() ? (snap.data() as Article) : null;
}

export async function saveArticle(article: Article): Promise<void> {
  await setDoc(doc(db(), "articles", article.id), article);
}

export async function updateArticle(articleId: string, data: Partial<Article>): Promise<void> {
  await updateDoc(doc(db(), "articles", articleId), data as Record<string, unknown>);
}

export async function deleteArticle(articleId: string): Promise<void> {
  await deleteDoc(doc(db(), "articles", articleId));
}
