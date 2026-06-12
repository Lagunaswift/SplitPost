"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";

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
        className="text-body-sm text-error hover:underline"
      >
        Delete my account
      </button>
    );
  }

  return (
    <div className="rounded-xl border border-error/20 bg-error-subtle p-4">
      <h3 className="text-h6 text-error mb-2">
        Delete your account permanently
      </h3>
      <p className="text-caption text-error-strong leading-relaxed mb-3">
        This will permanently delete your account, all projects, voice profiles,
        generation history, and saved articles. If you have an active
        subscription, it will be cancelled immediately. This cannot be undone.
      </p>
      <p className="text-caption text-error-strong mb-2">
        Type <strong>delete my account</strong> to confirm:
      </p>
      <input
        type="text"
        value={typedConfirm}
        onChange={(e) => setTypedConfirm(e.target.value)}
        placeholder="delete my account"
        className="w-full rounded-lg border border-error/20 px-3 py-2 text-body-sm mb-3 focus:outline-none focus:ring-1 focus:ring-error/40"
        autoComplete="off"
      />
      <div className="flex gap-2">
        <Button
          variant="destructive"
          onClick={handleDelete}
          disabled={typedConfirm !== "delete my account"}
          loading={loading}
          loadingText="Deleting..."
        >
          Permanently delete
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setShowConfirm(false);
            setTypedConfirm("");
            setError("");
          }}
        >
          Cancel
        </Button>
      </div>
      {error && <p role="alert" className="mt-2 text-caption text-error">{error}</p>}
    </div>
  );
}
