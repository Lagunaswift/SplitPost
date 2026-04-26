"use client";

import { useCallback, useEffect, useState } from "react";
import { Article } from "@/lib/types";

interface ArticleLibraryProps {
  projectId: string;
  getIdToken: () => Promise<string | null>;
  onSelect: (content: string) => void;
}

export function ArticleLibrary({ projectId, getIdToken, onSelect }: ArticleLibraryProps) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const fetchArticles = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/articles?projectId=${projectId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const data = await res.json();
        setArticles(data.articles);
      }
    } finally {
      setLoading(false);
    }
  }, [getIdToken, projectId]);

  useEffect(() => {
    if (open && articles.length === 0) {
      fetchArticles();
    }
  }, [open, articles.length, fetchArticles]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-caption font-medium text-[var(--rose)] hover:underline"
      >
        From library
      </button>
    );
  }

  return (
    <div className="mt-2 rounded-xl border border-[var(--border)] bg-[var(--card-bg)] p-3">
      <div className="flex items-center justify-between mb-2">
        <p className="text-caption font-medium text-[var(--navy)]">Select from library</p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-caption text-[var(--navy-hint)] hover:text-[var(--navy)]"
        >
          Close
        </button>
      </div>

      {loading ? (
        <p className="text-caption text-[var(--navy-hint)] py-2">Loading...</p>
      ) : articles.length === 0 ? (
        <p className="text-caption text-[var(--navy-hint)] py-2">No articles saved yet.</p>
      ) : (
        <div className="space-y-1.5 max-h-48 overflow-y-auto">
          {articles.map((article) => (
            <button
              key={article.id}
              type="button"
              onClick={() => {
                onSelect(article.content);
                setOpen(false);
              }}
              className="w-full text-left rounded-lg bg-[var(--white-deep)] hover:bg-[var(--white-dark)] p-2.5 transition-colors"
            >
              <p className="text-caption font-medium text-[var(--navy)] truncate">{article.title}</p>
              <p className="mt-0.5 text-overline text-[var(--navy-hint)]">
                {article.charCount.toLocaleString()} chars
                {article.usedCount > 0 ? ` · Used ${article.usedCount} time${article.usedCount !== 1 ? "s" : ""}` : " · Never used"}
                {" · "}
                {new Date(article.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
