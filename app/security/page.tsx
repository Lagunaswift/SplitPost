import Link from "next/link";

export const metadata = {
  title: "Security : SplitPost",
  description: "SplitPost security practices: encrypted data at rest and in transit, zero-retention AI processing, Firebase Auth, Stripe PCI compliance, and responsible disclosure policy.",
  alternates: { canonical: "/security" },
  openGraph: {
    title: "Security : SplitPost",
    description: "SplitPost security practices: encryption, zero-retention AI processing, and responsible disclosure.",
    url: "https://splitpost.io/security",
    siteName: "SplitPost",
    type: "website",
  },
};

export default function SecurityPage() {
  return (
    <div className="min-h-screen bg-[var(--white)] text-[var(--navy)]">
      <div className="max-w-[720px] mx-auto px-6 py-20">
        <Link
          href="/"
          className="font-mono text-overline uppercase tracking-[2px] text-[var(--navy-hint)] hover:text-[var(--navy)] transition-colors"
        >
          &larr; Back to home
        </Link>

        <h1 className="font-display text-3xl mt-8 mb-2">
          Security
        </h1>
        <p className="text-sm text-[var(--navy-faint)] mb-10">
          How SplitPost protects your data and content.
        </p>

        <div className="space-y-8 text-sm leading-relaxed text-[var(--navy-soft)]">
          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">Infrastructure</h2>
            <p>
              SplitPost runs on Vercel&apos;s edge network with automatic TLS encryption on every request. All data in transit between your browser and our servers is encrypted via HTTPS. Our application code is deployed as serverless functions with no persistent server infrastructure to maintain or patch.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">Authentication</h2>
            <p>
              Account authentication is handled by Firebase Authentication, a Google Cloud service. Passwords are hashed and salted using industry-standard algorithms. We support Google OAuth for passwordless sign-in. Session tokens are issued as secure, HTTP-only cookies and validated on every authenticated request.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">Data Storage</h2>
            <p>
              User data is stored in Google Cloud Firestore with enforced security rules that restrict access to authenticated users and their own data. Firestore encrypts all data at rest using AES-256. Database security rules are version-controlled and reviewed before deployment. No user can read, modify, or delete another user&apos;s data.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">AI Processing</h2>
            <p>
              Content generation and voice validation are processed through Anthropic&apos;s API with zero data retention enabled. This means Anthropic does not store your inputs or outputs and does not use them for model training. Your content exists in memory only for the duration of the API call. Once a response is returned, nothing persists on Anthropic&apos;s side.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">Payments</h2>
            <p>
              All payment processing is handled by Stripe, a PCI DSS Level 1 certified payment processor. We never see, store, or have access to your card number, CVV, or banking details. Subscription management, invoicing, and refunds are handled entirely within Stripe&apos;s infrastructure.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">Rate Limiting</h2>
            <p>
              API endpoints are protected by rate limiting via Upstash Redis to prevent abuse and ensure fair usage across all accounts. Limits are applied per-user and per-IP to mitigate automated attacks and brute-force attempts.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">Cookies</h2>
            <p>
              We use essential cookies only, strictly required for authentication and session management. No tracking cookies, analytics cookies, or third-party advertising cookies are used. This means we do not require a cookie consent banner under ePrivacy or GDPR regulations because there is nothing optional to consent to.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">Data Deletion</h2>
            <p>
              You can delete your account at any time from your dashboard settings. Upon deletion, all associated data including voice profiles, generation history, project configurations, and personal information is permanently removed within 30 days. Billing records are retained only where required by tax and accounting law.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">Compliance</h2>
            <p>
              SplitPost is built to comply with the General Data Protection Regulation (GDPR), UK GDPR, and the California Consumer Privacy Act (CCPA). For full details on data collection, processing, and your rights, see our{" "}
              <Link href="/privacy" className="text-[var(--rose)] hover:underline">
                Privacy Policy
              </Link>.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">Reporting a Vulnerability</h2>
            <p>
              If you discover a security issue, please email{" "}
              <a href="mailto:hello@splitpost.io" className="text-[var(--rose)] hover:underline">
                hello@splitpost.io
              </a>{" "}
              with a description of the vulnerability. We take all reports seriously and will respond within 48 hours.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
