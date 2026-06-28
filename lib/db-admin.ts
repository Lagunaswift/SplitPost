import { getAdminDb } from "./firebase-admin";
import { User, Project } from "./types";

export async function getUser(uid: string): Promise<User | null> {
  const db = getAdminDb();
  const snap = await db.collection("users").doc(uid).get();
  return snap.exists ? (snap.data() as User) : null;
}

export async function getProject(projectId: string): Promise<Project | null> {
  const db = getAdminDb();
  const snap = await db.collection("projects").doc(projectId).get();
  return snap.exists ? (snap.data() as Project) : null;
}
