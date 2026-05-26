import { getAdminDb } from "./firebase-admin";
import { User, Project, SiblingBlogPost } from "./types";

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

export async function getSiblingBlogPosts(
  userId: string,
  projectId: string,
  pillarId: string,
  excludeTopic: string,
  limit = 10
): Promise<SiblingBlogPost[]> {
  const db = getAdminDb();
  const snap = await db
    .collection("generations")
    .where("userId", "==", userId)
    .where("projectId", "==", projectId)
    .where("pillarId", "==", pillarId)
    .where("generationType", "==", "blog")
    .orderBy("createdAt", "desc")
    .limit(limit + 1)
    .get();

  const excludeLower = excludeTopic.toLowerCase();
  return snap.docs
    .map((doc) => {
      const d = doc.data();
      return {
        topic: (d.topic as string) ?? "",
        metaTitle: (d.metaTitle as string) ?? "",
        targetKeyword: (d.targetKeyword as string) ?? "",
      };
    })
    .filter((p) => p.topic.toLowerCase() !== excludeLower)
    .slice(0, limit);
}
