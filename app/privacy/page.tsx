import Link from "next/link";

export const metadata = {
  title: "Privacy Policy : SplitPost",
  description: "How SplitPost collects, stores, and protects your data. Covers cookies, analytics, AI processing with zero data retention, and your rights under UK GDPR.",
  alternates: { canonical: "/privacy" },
  openGraph: {
    title: "Privacy Policy : SplitPost",
    description: "How SplitPost collects, stores, and protects your data.",
    url: "https://splitpost.io/privacy",
    siteName: "SplitPost",
    type: "website",
  },
};

export default function PrivacyPage() {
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
          Privacy Policy
        </h1>
        <p className="text-sm text-[var(--navy-faint)] mb-10">
          Last updated: 11 June 2026
        </p>

        <div className="space-y-8 text-sm leading-relaxed text-[var(--navy-soft)]">
          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">1. Who We Are</h2>
            <p>
              SplitPost is a content repurposing service. This policy explains how we collect, use, and protect your personal data when you use our website and service.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">2. Data We Collect</h2>
            <p className="mb-2">We collect the following categories of data:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Account data:</strong> email address, display name, and authentication identifiers provided via Firebase Authentication.</li>
              <li><strong>Content data:</strong> text you submit for generation, voice profiles, pillar configurations, and generated output. This is stored in Firestore and associated with your account.</li>
              <li><strong>Usage data:</strong> generation counts, feature usage, and subscription status.</li>
              <li><strong>Payment data:</strong> processed by Stripe. We do not store card numbers, bank details, or other payment credentials on our servers. See <a href="https://stripe.com/privacy" className="text-[var(--rose)] hover:underline" target="_blank" rel="noopener noreferrer">Stripe&apos;s privacy policy</a>.</li>
              <li><strong>Technical data:</strong> IP address, browser type, and device information collected automatically when you use the Service (via Vercel edge logs and Firebase request metadata).</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">3. How We Use Your Data</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>To provide and operate the Service, including generating content and enforcing your voice rules.</li>
              <li>To manage your account and subscription.</li>
              <li>To communicate service updates, billing notices, and support responses.</li>
              <li>To send onboarding, educational, and promotional emails. These emails may include tracking pixels to measure open rates and link clicks, which helps us improve email content and frequency. You can unsubscribe from promotional emails at any time via the link in each email or your account settings.</li>
              <li>To detect and prevent abuse, fraud, or violations of our Terms.</li>
              <li>To improve the Service through aggregated, anonymised usage analytics.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">4. AI Processing</h2>
            <p>
              Your Input Content is sent to third-party AI providers (Anthropic) for generation and validation. This processing is performed solely to deliver the Service. <strong>We do not use your content to train AI models.</strong> Anthropic&apos;s data retention policies apply to data in transit; see <a href="https://www.anthropic.com/privacy" className="text-[var(--rose)] hover:underline" target="_blank" rel="noopener noreferrer">Anthropic&apos;s privacy policy</a>.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">5. Data Sharing</h2>
            <p className="mb-2">We share data only with the following categories of third parties, and only as necessary to provide the Service:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Anthropic</strong> — AI generation and validation.</li>
              <li><strong>Firebase / Google Cloud</strong> — authentication and data storage.</li>
              <li><strong>Stripe</strong> — payment processing.</li>
              <li><strong>Vercel</strong> — hosting and edge infrastructure.</li>
              <li><strong>PostHog</strong> — product analytics (event tracking, feature usage). See <a href="https://posthog.com/privacy" className="text-[var(--rose)] hover:underline" target="_blank" rel="noopener noreferrer">PostHog&apos;s privacy policy</a>.</li>
              <li><strong>Resend</strong> — transactional and marketing email delivery. See <a href="https://resend.com/legal/privacy-policy" className="text-[var(--rose)] hover:underline" target="_blank" rel="noopener noreferrer">Resend&apos;s privacy policy</a>.</li>
              <li><strong>Upstash</strong> — rate limiting infrastructure (Redis). See <a href="https://upstash.com/trust/privacy.pdf" className="text-[var(--rose)] hover:underline" target="_blank" rel="noopener noreferrer">Upstash&apos;s privacy policy</a>.</li>
            </ul>
            <p className="mt-2">We do not sell your personal data to third parties.</p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">6. Data Retention</h2>
            <p className="mb-2">
              Your content and account data are retained for as long as your account is active. Specific retention periods:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Generation history:</strong> retained according to your plan tier (90 days for free accounts, longer or indefinitely for paid plans).</li>
              <li><strong>Voice profiles and projects:</strong> retained while your account is active.</li>
              <li><strong>Account and usage data:</strong> retained while your account is active.</li>
              <li><strong>Aggregated usage statistics:</strong> retained for 90 days, then automatically expired.</li>
              <li><strong>Billing records:</strong> retained as required by applicable tax and accounting laws (typically 6 years under UK law).</li>
              <li><strong>Audit logs:</strong> retained for 12 months for security and compliance purposes.</li>
            </ul>
            <p className="mt-2">
              Upon account deletion, your personal data will be permanently deleted within 30 days. Aggregated, anonymised analytics data may be retained indefinitely.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">7. Your Rights</h2>
            <p className="mb-2">Depending on your jurisdiction, you may have the following rights under applicable data protection law (including GDPR, UK GDPR, CCPA, and equivalent regulations):</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Access the personal data we hold about you.</li>
              <li>Request correction of inaccurate data.</li>
              <li>Request deletion of your data (&ldquo;right to be forgotten&rdquo;).</li>
              <li>Export your data in a portable format (data portability).</li>
              <li>Object to or restrict certain processing.</li>
              <li>Withdraw consent where processing is based on consent.</li>
              <li>Opt out of the sale or sharing of personal information (California residents — we do not sell your data).</li>
              <li>Lodge a complaint with your local data protection authority.</li>
            </ul>
            <p className="mt-2">
              To exercise any of these rights, contact us at{" "}
              <a href="mailto:hello@splitpost.io" className="text-[var(--rose)] hover:underline">
                hello@splitpost.io
              </a>. We will respond within 30 days, or sooner where required by law.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">8. Cookies</h2>
            <p className="mb-2">We use the following categories of cookies and local storage:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Essential cookies:</strong> required for authentication and session management (Firebase Authentication). These are necessary for the Service to function.</li>
              <li><strong>Analytics cookies:</strong> PostHog sets cookies and uses local storage to track anonymised product usage events (page views, feature interactions). These help us improve the Service. You can opt out of analytics tracking in your account settings.</li>
            </ul>
            <p className="mt-2">We do not use third-party advertising cookies or sell data collected via cookies.</p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">9. Security</h2>
            <p>
              We implement industry-standard security measures including encryption in transit (TLS), secure authentication via Firebase, and access controls on stored data. No system is completely secure, and we cannot guarantee absolute security of your data.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">10. Children</h2>
            <p>
              The Service is not intended for children under 16. We do not knowingly collect data from children. If you believe a child has provided us with personal data, contact us and we will delete it.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">11. International Transfers</h2>
            <p>
              Your data may be processed in countries outside your own, including the United States (where our infrastructure providers operate). Where required by law (e.g. GDPR), we rely on Standard Contractual Clauses or equivalent mechanisms approved by relevant authorities to ensure appropriate safeguards for international data transfers.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">12. Legal Basis for Processing (EEA/UK)</h2>
            <p className="mb-2">If you are in the European Economic Area or the United Kingdom, our legal basis for processing your data is:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Contract:</strong> processing necessary to provide the Service you signed up for.</li>
              <li><strong>Legitimate interest:</strong> analytics, security, and service improvement.</li>
              <li><strong>Legal obligation:</strong> billing records and compliance with applicable laws.</li>
              <li><strong>Consent:</strong> where you have explicitly opted in (e.g. marketing communications).</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">13. Data Protection Contact &amp; EU Representative</h2>
            <p>
              The data protection contact for SplitPost is James Swift (<a href="mailto:hello@splitpost.io" className="text-[var(--rose)] hover:underline">hello@splitpost.io</a>).
            </p>
            <p className="mt-2">
              If you are in the European Economic Area and wish to contact us regarding data protection matters, or if you require an EU representative under Article 27 GDPR, please email{" "}
              <a href="mailto:hello@splitpost.io" className="text-[var(--rose)] hover:underline">
                hello@splitpost.io
              </a>{" "}
              and we will direct your enquiry appropriately.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">14. Changes to This Policy</h2>
            <p>
              We may update this policy from time to time. Material changes will be communicated via email or an in-app notice. The &ldquo;Last updated&rdquo; date at the top reflects the most recent revision.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">15. Contact</h2>
            <p>
              For privacy-related questions or requests, email{" "}
              <a href="mailto:hello@splitpost.io" className="text-[var(--rose)] hover:underline">
                hello@splitpost.io
              </a>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
