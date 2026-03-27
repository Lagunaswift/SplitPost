"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignupPage() {
  const { signUp, signInWithGoogle } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!agreedTerms) {
      setError("You must agree to the Terms and Privacy Policy.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setLoading(true);
    try {
      await signUp(email, password, name, new Date().toISOString());
      router.push("/dashboard/projects/new");
    } catch {
      setError("Could not create account. Email may already be in use.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError("");
    if (!agreedTerms) {
      setError("You must agree to the Terms and Privacy Policy.");
      return;
    }
    try {
      await signInWithGoogle(new Date().toISOString());
      router.push("/dashboard/projects/new");
    } catch {
      setError("Google sign-in failed.");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F0F0F8] dark:bg-gray-950 px-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <img src="/icon-192.png" alt="SplitPost" className="mx-auto h-14 w-14" />
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">Create your account</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-xl bg-[#F8F8FF] dark:bg-gray-900 p-8 shadow-sm ring-1 ring-gray-200 dark:ring-gray-700">
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Name</label>
            <input id="name" type="text" required value={name} onChange={(e) => setName(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 px-3 py-2 text-sm text-slate-800 dark:text-gray-100 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500" />
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
            <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 px-3 py-2 text-sm text-slate-800 dark:text-gray-100 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500" />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Password</label>
            <input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 px-3 py-2 text-sm text-slate-800 dark:text-gray-100 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500" />
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={agreedTerms}
              onChange={(e) => setAgreedTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
              I agree to the{" "}
              <Link href="/terms" target="_blank" className="text-indigo-600 dark:text-indigo-400 underline hover:text-indigo-500">Terms of Service</Link>
              {" "}and{" "}
              <Link href="/privacy" target="_blank" className="text-indigo-600 dark:text-indigo-400 underline hover:text-indigo-500">Privacy Policy</Link>
            </span>
          </label>

          <button type="submit" disabled={loading || !agreedTerms}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50">
            {loading ? "Creating account..." : "Create account"}
          </button>

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200 dark:border-gray-700" /></div>
            <div className="relative flex justify-center text-sm"><span className="bg-[#F8F8FF] dark:bg-gray-900 px-2 text-gray-500 dark:text-gray-400">or</span></div>
          </div>

          <button type="button" onClick={handleGoogle}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-[#F0F0F8] dark:hover:bg-gray-700">
            Continue with Google
          </button>

          <p className="text-center text-sm text-gray-600 dark:text-gray-400">
            Already have an account? <Link href="/login" className="font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-500">Sign in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
