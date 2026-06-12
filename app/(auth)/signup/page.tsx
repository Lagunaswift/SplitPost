"use client";

import { useState, useEffect } from "react";
import { track, EVENTS } from "@/lib/analytics-events";
import { useAuth } from "@/lib/auth-context";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { LogoSvg } from "@/components/Logo";
import { getRecaptchaToken } from "@/lib/recaptcha-client";

function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export default function SignupPage() {
  const { user, loading: authLoading, signUp, signInWithGoogle } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const googleNeedsSignup = searchParams.get("reason") === "google-needs-signup";
  const rawRef = searchParams.get("ref") || "";
  const isBetalist = rawRef.toLowerCase() === "betalist" || getCookie("ref_betalist") === "1" || getCookie("acq_source") === "betalist";
  const referralCode = isBetalist ? "" : rawRef;
  const [acquisitionSource, setAcquisitionSource] = useState(isBetalist ? "betalist" : "direct");
  const [promoCode, setPromoCode] = useState<string | null>(null);
  const [firstBlogPost, setFirstBlogPost] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && user) {
      router.replace("/dashboard");
    }
  }, [authLoading, user, router]);

  // Capture UTM source and promo code from URL params or cookies
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (!isBetalist) {
      const source = params.get("utm_source") || getCookie("acq_source");
      if (source) {
        setAcquisitionSource(source);
        document.cookie = `acq_source=${source};path=/;max-age=${60 * 60 * 24 * 30};SameSite=Lax`;
      }
    }

    const promo = params.get("promo") || getCookie("promo_code");
    if (promo) {
      const code = promo.toUpperCase().trim();
      setPromoCode(code);
      document.cookie = `promo_code=${code};path=/;max-age=${60 * 60 * 24 * 30};SameSite=Lax`;
    }

    const blogTouch = getCookie("first_blog_post");
    if (blogTouch) setFirstBlogPost(blogTouch);
  }, [isBetalist]);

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
      const token = await getRecaptchaToken("signup");
      const captchaRes = await fetch("/api/recaptcha/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, action: "signup" }),
      });
      if (!captchaRes.ok) {
        setError("reCAPTCHA verification failed. Please try again.");
        setLoading(false);
        return;
      }
      const { needsVerification } = await signUp(email, password, name, new Date().toISOString(), acquisitionSource, promoCode, firstBlogPost, marketingConsent);
      track(EVENTS.AUTH_SIGNUP_COMPLETED, { method: "password", first_blog_post: firstBlogPost ?? null, acquisition_source: acquisitionSource });
      if (typeof window !== 'undefined' && window.rdt) {
        window.rdt('track', 'SignUp');
      }

      // Process referral if present (fire-and-forget — don't block signup)
      if (referralCode) {
        try {
          const auth = (await import("firebase/auth")).getAuth();
          const token = await auth.currentUser?.getIdToken();
          if (token) {
            fetch("/api/referral/process", {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
              body: JSON.stringify({ referralCode }),
            }).catch(() => {});
          }
        } catch {}
      }

      router.push(needsVerification ? "/verify-email" : "/dashboard/projects/new");
    } catch {
      setError("Could not create account. Email may already be in use.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    if (googleLoading) return;
    setError("");
    if (!agreedTerms) {
      setError("You must agree to the Terms and Privacy Policy.");
      return;
    }
    setGoogleLoading(true);
    try {
      const token = await getRecaptchaToken("signup_google");
      const captchaRes = await fetch("/api/recaptcha/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, action: "signup_google" }),
      });
      if (!captchaRes.ok) {
        setError("reCAPTCHA verification failed. Please try again.");
        return;
      }
      const { created } = await signInWithGoogle(new Date().toISOString(), acquisitionSource, promoCode, firstBlogPost, marketingConsent);
      if (created) {
        track(EVENTS.AUTH_SIGNUP_COMPLETED, { method: "google", first_blog_post: firstBlogPost ?? null, acquisition_source: acquisitionSource });
        if (typeof window !== 'undefined' && window.rdt) {
          window.rdt('track', 'SignUp');
        }
      }

      // Process referral if present
      if (referralCode) {
        try {
          const auth = (await import("firebase/auth")).getAuth();
          const token = await auth.currentUser?.getIdToken();
          if (token) {
            fetch("/api/referral/process", {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
              body: JSON.stringify({ referralCode }),
            }).catch(() => {});
          }
        } catch {}
      }

      router.push("/dashboard/projects/new");
    } catch {
      setError("Google sign-in failed.");
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[var(--white-deep)] px-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <div className="flex justify-center">
            <LogoSvg width={44} height={42} />
          </div>
          <p className="mt-2 text-sm text-[var(--navy-faint)] font-body">Create your account</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl bg-[var(--card-bg)] p-8 shadow-sm ring-1 ring-[var(--border)]">
          {isBetalist && (
            <div className="rounded-lg bg-[var(--rose-light)] px-4 py-3 text-sm text-[var(--navy)]">
              <p className="font-semibold">Thanks for joining the beta from BetaList</p>
              <p className="mt-0.5 text-[var(--navy-faint)]">You get 2 bonus generations free so you can try voice-enforced output properly.</p>
            </div>
          )}
          {googleNeedsSignup && (
            <p className="text-sm text-[var(--navy-faint)] bg-[var(--white-deep)] rounded-lg px-3 py-2">
              No account found for that Google login. Create one below, then sign up with Google.
            </p>
          )}
          {error && <p id="form-error" role="alert" className="text-sm text-[var(--rose-deep)]">{error}</p>}

          <div>
            <label htmlFor="name" className="block text-sm font-medium text-[var(--navy)]">Name</label>
            <input id="name" type="text" required autoComplete="name" aria-describedby={error ? "form-error" : undefined} value={name} onChange={(e) => setName(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-[var(--border)] bg-[var(--white)] px-3 py-2 text-sm text-[var(--navy)] shadow-sm focus:border-[var(--rose)] focus:outline-none focus:ring-1 focus:ring-[var(--rose)]" />
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-[var(--navy)]">Email</label>
            <input id="email" type="email" required autoComplete="email" aria-describedby={error ? "form-error" : undefined} value={email} onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-[var(--border)] bg-[var(--white)] px-3 py-2 text-sm text-[var(--navy)] shadow-sm focus:border-[var(--rose)] focus:outline-none focus:ring-1 focus:ring-[var(--rose)]" />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-[var(--navy)]">Password</label>
            <input id="password" type="password" required autoComplete="new-password" aria-describedby={error ? "form-error" : undefined} value={password} onChange={(e) => setPassword(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-[var(--border)] bg-[var(--white)] px-3 py-2 text-sm text-[var(--navy)] shadow-sm focus:border-[var(--rose)] focus:outline-none focus:ring-1 focus:ring-[var(--rose)]" />
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer min-h-[44px]">
            <input
              type="checkbox"
              checked={agreedTerms}
              onChange={(e) => setAgreedTerms(e.target.checked)}
              className="mt-0.5 h-5 w-5 rounded border-[var(--border)] accent-[var(--rose)]"
            />
            <span className="text-xs text-[var(--navy-faint)] leading-relaxed">
              I agree to the{" "}
              <Link href="/terms" target="_blank" className="text-[var(--rose)] underline hover:text-[var(--rose-deep)]">Terms of Service</Link>
              {" "}and{" "}
              <Link href="/privacy" target="_blank" className="text-[var(--rose)] underline hover:text-[var(--rose-deep)]">Privacy Policy</Link>
            </span>
          </label>

          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={marketingConsent}
              onChange={(e) => setMarketingConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[var(--border)] accent-[var(--rose)]"
            />
            <span className="text-xs text-[var(--navy-faint)] leading-relaxed">
              Send me product updates, tips, and occasional promotional emails. You can unsubscribe anytime.
            </span>
          </label>

          <Button type="submit" disabled={!agreedTerms} loading={loading} loadingText="Creating account..." className="w-full" size="lg">
            Create account
          </Button>

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-[var(--border)]" /></div>
            <div className="relative flex justify-center text-sm"><span className="bg-[var(--card-bg)] px-2 text-[var(--navy-hint)]">or</span></div>
          </div>

          <button type="button" onClick={handleGoogle}
            disabled={googleLoading || loading}
            className="w-full rounded-3xl border border-[var(--border)] bg-[var(--white)] px-4 py-2.5 text-sm font-medium text-[var(--navy-soft)] hover:bg-[var(--white-deep)] transition-colors flex items-center justify-center gap-2.5 disabled:opacity-60 disabled:cursor-not-allowed">
            <svg width="18" height="18" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A11.96 11.96 0 0 0 0 12c0 1.94.46 3.77 1.28 5.4l3.56-2.77.01-.54z" fill="#FBBC05"/><path d="M12 4.75c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.09 14.97 0 12 0 7.7 0 3.99 2.47 2.18 6.07l3.66 2.84c.87-2.6 3.3-4.16 6.16-4.16z" fill="#EA4335"/></svg>
            {googleLoading ? "Signing up..." : "Sign up with Google"}
          </button>

          <p className="text-center text-sm text-[var(--navy-faint)]">
            Already have an account? <Link href="/login" className="font-medium text-[var(--rose)] hover:text-[var(--rose-deep)]">Sign in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
