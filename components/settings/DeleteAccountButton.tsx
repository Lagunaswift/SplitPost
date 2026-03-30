"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

export function DeleteAccountButton() {
  const { getIdToken, signOut } = useAuth();
  const [showConfirm, setShowConfirm] = useState(false);
  const [typedConfirm, setTypedConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleDelete() {
    if (typedConfirm !== "delete my account") return;
    setLoading(true);
    setError("");

    try {
      const token = await getIdToken();
      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ confirm: "DELETE_MY_ACCOUNT" }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Deletion failed.");
        return;
      }

      await signOut();
      router.push("/?deleted=true");
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  if (!showConfirm) {
    return (
      <button
        onClick={() => setShowConfirm(true)}
        className="text-sm text-[#DC2626] hover:underline"
      >
        Delete my account
      </button>
    );
  }

  return (
    <div className="rounded-xl border border-[#DC2626]/20 bg-[#FEF2F2] p-4">
      <h3 className="text-sm font-semibold text-[#DC2626] mb-2">
        Delete your account permanently
      </h3>
      <p className="text-xs text-[#7F1D1D] leading-relaxed mb-3">
        This will permanently delete your account, all projects, voice profiles,
        generation history, and saved articles. If you have an active
        subscription, it will be cancelled immediately. This cannot be undone.
      </p>
      <p className="text-xs text-[#7F1D1D] mb-2">
        Type <strong>delete my account</strong> to confirm:
      </p>
      <input
        type="text"
        value={typedConfirm}
        onChange={(e) => setTypedConfirm(e.target.value)}
        placeholder="delete my account"
        className="w-full rounded-lg border border-[#DC2626]/20 px-3 py-2 text-sm mb-3 focus:outline-none focus:ring-1 focus:ring-[#DC2626]/40"
        autoComplete="off"
      />
      <div className="flex gap-2">
        <button
          onClick={handleDelete}
          disabled={typedConfirm !== "delete my account" || loading}
          className="px-4 py-2 rounded-lg text-sm font-medium bg-[#DC2626] text-white disabled:opacity-40 hover:bg-[#B91C1C] transition-colors"
        >
          {loading ? "Deleting..." : "Permanently delete"}
        </button>
        <button
          onClick={() => {
            setShowConfirm(false);
            setTypedConfirm("");
            setError("");
          }}
          className="px-4 py-2 rounded-lg text-sm font-medium border border-[var(--border)] text-[var(--navy)] hover:bg-[var(--white-deep)] transition-colors"
        >
          Cancel
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-[#DC2626]">{error}</p>}
    </div>
  );
}
