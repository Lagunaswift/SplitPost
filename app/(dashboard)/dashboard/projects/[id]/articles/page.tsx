"use client";

import { useEffect, useState, useRef, use } from "react";
import { useAuth } from "@/lib/auth-context";
import { getProject } from "@/lib/db";
import { Project, Article, PLAN_LIMITS } from "@/lib/types";
import { getEffectivePlanLimits } from "@/lib/plan-resolver";
import Link from "next/link";
import { ArticlesPageSkeleton } from "@/components/ui/skeleton";
import readingTime from "reading-time";
import { toast } from "sonner";

export default function ArticlesPage(props: { params: Promise<{ id: string }> }) {
  const { id } = use(props.params);
  const { user, getIdToken } = useAuth();
  const [project, setProject] = useState<Project | null>(null);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newContent, setNewContent] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [showForm, setShowForm] = useState(false);

  const fetchArticles = async () => {
    const token = await getIdToken();
    if (!token) return;
    const res = await fetch(`/api/articles?projectId=${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setArticles(data.articles);
    }
  };

  useEffect(() => {
    if (!user) return;
    getProject(id).then((p) => {
      setProject(p);
      setLoading(false);
    });
    fetchArticles();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, id]);

  const handleSave = async () => {
    if (!newContent.trim()) return;
    setSaving(true);
    try {
      const token = await getIdToken();
      const res = await fetch("/api/articles", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          projectId: id,
          title: newTitle.trim() || undefined,
          content: newContent,
        }),
      });
      if (res.ok) {
        setNewContent("");
        setNewTitle("");
        setShowForm(false);
        await fetchArticles();
      }
    } finally {
      setSaving(false);
    }
  };

  const pendingDeleteRef = useRef<Set<string>>(new Set());

  const handleDelete = (articleId: string) => {
    const original = articles;
    setArticles((prev) => prev.filter((a) => a.id !== articleId));
    pendingDeleteRef.current.add(articleId);

    toast("Article deleted", {
      action: {
        label: "Undo",
        onClick: () => {
          pendingDeleteRef.current.delete(articleId);
          setArticles(original);
        },
      },
      duration: 5000,
      onAutoClose: () => commitDelete(articleId),
      onDismiss: () => commitDelete(articleId),
    });
  };

  const commitDelete = async (articleId: string) => {
    if (!pendingDeleteRef.current.has(articleId)) return;
    pendingDeleteRef.current.delete(articleId);
    const token = await getIdToken();
    await fetch(`/api/articles/${articleId}`, {
      method: "DELETE",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  };

  if (loading) {
    return <ArticlesPageSkeleton />;
  }

  if (!project) {
    return <p className="py-20 text-center text-[var(--navy-faint)]">Project not found.</p>;
  }

  const planLimits = user ? getEffectivePlanLimits(user).limits : PLAN_LIMITS.free;

  // Free users: locked
  if (!planLimits.articleLibrary) {
    return (
      <div>
        <Header project={project} />
        <div className="mt-12 text-center">
          <div className="inline-block rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-8 max-w-md">
            <p className="text-sm font-medium text-[var(--navy)]">The article library is available on Pro.</p>
            <p className="mt-2 text-xs text-[var(--navy-hint)] leading-relaxed">
              Save your blog posts and newsletters for quick reuse across generations.
            </p>
            <Link
              href="/dashboard"
              className="mt-4 inline-block rounded-3xl bg-[var(--rose)] px-5 py-2 text-sm font-medium text-white hover:opacity-90 transition-opacity"
            >
              Upgrade to Pro
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Header project={project} />

      <div data-tour="articles-header" className="mt-6 flex items-center justify-between">
        <p className="text-sm text-[var(--navy-hint)]">{articles.length} article{articles.length !== 1 ? "s" : ""}</p>
        <button
          onClick={() => setShowForm(!showForm)}
          className="rounded-3xl bg-[var(--rose)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 transition-opacity"
        >
          {showForm ? "Cancel" : "Add Article"}
        </button>
      </div>

      {/* Add article form */}
      {showForm && (
        <div data-tour="articles-form" className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-5">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Title (auto-detected if empty)"
            className="w-full px-4 py-2.5 rounded-xl border-[1.5px] border-[var(--border)] bg-[var(--card-bg)] text-sm text-[var(--navy)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
          />
          <textarea
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            rows={8}
            placeholder="Paste your article, blog post, or newsletter content..."
            className="mt-3 w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] bg-[var(--card-bg)] text-sm text-[var(--navy)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none resize-y"
          />
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-[var(--navy-hint)]">{newContent.length.toLocaleString()} characters</span>
            <button
              onClick={handleSave}
              disabled={saving || !newContent.trim()}
              className="rounded-3xl bg-[var(--sage)] px-5 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {saving ? "Saving..." : "Save to Library"}
            </button>
          </div>
        </div>
      )}

      {/* Article list */}
      {articles.length === 0 && !showForm ? (
        <div className="mt-12 text-center text-[var(--navy-hint)]">
          <p>No articles saved yet. Add your first article to get started.</p>
        </div>
      ) : (
        <div data-tour="articles-list" className="mt-4 space-y-3">
          {articles.map((article) => (
            <div key={article.id} className="rounded-2xl bg-[var(--card-bg)] border border-[var(--border)] p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-medium text-[var(--navy)] truncate">{article.title}</h3>
                  <div className="mt-1 flex items-center gap-3 text-xs text-[var(--navy-hint)]">
                    <span>{readingTime(article.content || "").words} words</span>
                    <span>{readingTime(article.content || "").text}</span>
                    <span>Used {article.usedCount} time{article.usedCount !== 1 ? "s" : ""}</span>
                    <span>{new Date(article.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 ml-3">
                  <Link
                    href={`/dashboard/projects/${project.id}?masterContent=${encodeURIComponent(article.content.slice(0, 2000))}`}
                    className="rounded-3xl border border-[var(--border)] px-3 py-1 text-xs font-medium text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)] transition-colors"
                  >
                    Generate
                  </Link>
                  <button
                    onClick={() => handleDelete(article.id)}
                    className="rounded-3xl border border-[var(--border)] px-3 py-1 text-xs font-medium text-[var(--rose-deep)] hover:bg-[var(--rose-light)] transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
              <p className="mt-2 text-sm text-[var(--navy-soft)] line-clamp-2">
                {article.content.slice(0, 150)}{article.content.length > 150 ? "..." : ""}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Header({ project }: { project: Project }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="h-5 w-5 rounded-full" style={{ backgroundColor: project.color }} />
        <h1 className="font-display text-h3 text-[var(--navy)]">Article Library</h1>
      </div>
      <div className="flex items-center gap-3">
        <Link
          href={`/dashboard/projects/${project.id}`}
          className="rounded-3xl border border-[var(--border)] px-4 py-1.5 text-sm text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)] transition-colors"
        >
          Generate
        </Link>
        <Link
          href={`/dashboard/projects/${project.id}/voice`}
          className="rounded-3xl border border-[var(--border)] px-4 py-1.5 text-sm text-[var(--navy-faint)] hover:bg-[var(--white-deep)] hover:text-[var(--navy)] transition-colors"
        >
          Edit Voice
        </Link>
      </div>
    </div>
  );
}
