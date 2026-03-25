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
  Timestamp,
} from "firebase/firestore";
import { db } from "./firebase";
import { User, Project, Generation } from "./types";

// ── Users ──

export async function getUser(uid: string): Promise<User | null> {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? (snap.data() as User) : null;
}

export async function createUser(uid: string, data: Partial<User>): Promise<void> {
  await setDoc(doc(db, "users", uid), {
    id: uid,
    email: data.email ?? "",
    name: data.name ?? "",
    plan: "free",
    generationsUsed: 0,
    billingPeriodStart: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    ...data,
  });
}

export async function updateUser(uid: string, data: Partial<User>): Promise<void> {
  await updateDoc(doc(db, "users", uid), data);
}

// ── Projects ──

export async function getProjects(userId: string): Promise<Project[]> {
  const q = query(collection(db, "projects"), where("userId", "==", userId), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as Project);
}

export async function getProject(projectId: string): Promise<Project | null> {
  const snap = await getDoc(doc(db, "projects", projectId));
  return snap.exists() ? (snap.data() as Project) : null;
}

export async function createProject(project: Project): Promise<void> {
  await setDoc(doc(db, "projects", project.id), project);
}

export async function updateProject(projectId: string, data: Partial<Project>): Promise<void> {
  await updateDoc(doc(db, "projects", projectId), data as Record<string, unknown>);
}

export async function deleteProject(projectId: string): Promise<void> {
  await deleteDoc(doc(db, "projects", projectId));
}

// ── Generations ──

export async function createGeneration(generation: Generation): Promise<void> {
  await setDoc(doc(db, "generations", generation.id), generation);
}

export async function getGenerations(userId: string, projectId: string): Promise<Generation[]> {
  const q = query(
    collection(db, "generations"),
    where("userId", "==", userId),
    where("projectId", "==", projectId),
    orderBy("createdAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as Generation);
}
