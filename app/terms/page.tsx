import Link from "next/link";

export const metadata = {
  title: "Terms of Service : SplitPost",
  description: "Terms of service for SplitPost, the voice-enforced content repurposing platform. Covers account usage, billing, intellectual property, and data handling.",
  alternates: { canonical: "/terms" },
  openGraph: {
    title: "Terms of Service : SplitPost",
    description: "Terms of service for SplitPost, the voice-enforced content repurposing platform.",
    url: "https://splitpost.io/terms",
    siteName: "SplitPost",
    type: "website",
  },
};

export default function TermsPage() {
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
          Terms of Service
        </h1>
        <p className="text-sm text-[var(--navy-faint)] mb-10">
          Last updated: 28 March 2026
        </p>

        <div className="space-y-8 text-sm leading-relaxed text-[var(--navy-soft)]">
          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">1. Agreement to Terms</h2>
            <p>
              By accessing or using SplitPost (&ldquo;the Service&rdquo;), you agree to be bound by these Terms of Service. If you do not agree, do not use the Service.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">2. Description of Service</h2>
            <p>
              SplitPost is a content repurposing tool that generates platform-native variants of your content using AI, enforced against your voice profile rules. The Service is provided on a subscription basis with free and paid tiers.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">3. Accounts</h2>
            <p>
              You must provide accurate information when creating an account. You are responsible for maintaining the security of your account credentials and for all activity under your account. You must be at least 16 years old to use the Service.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">4. Your Content</h2>
            <p>
              You retain ownership of all content you submit to the Service (&ldquo;Input Content&rdquo;) and all content generated for you (&ldquo;Output Content&rdquo;). You grant SplitPost a limited licence to process your Input Content solely to provide the Service. We do not use your content to train AI models.
            </p>
            <p className="mt-2">
              You represent and warrant that you own or have obtained all necessary rights, licences, and permissions to submit your Input Content to the Service. You are solely responsible for ensuring that your use of the Service does not infringe or violate the intellectual property rights, privacy rights, or any other rights of any third party. SplitPost does not verify the ownership or originality of Input Content and accepts no liability for claims arising from content you did not have the right to submit.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">5. Acceptable Use</h2>
            <p>
              You agree to comply with our{" "}
              <Link href="/acceptable-use" className="text-[var(--rose)] hover:underline">
                Acceptable Use Policy
              </Link>. In particular, you agree not to:
            </p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>Submit content that you do not own or do not have a valid licence or permission to use, including but not limited to blog posts, articles, newsletters, transcripts, or any other written material authored by a third party.</li>
              <li>Use the Service to generate content that is unlawful, harmful, threatening, abusive, or otherwise objectionable.</li>
              <li>Attempt to reverse-engineer, decompile, or extract source code from the Service.</li>
              <li>Circumvent usage limits, rate limits, or access controls.</li>
              <li>Resell or redistribute the Service without written permission.</li>
              <li>Use automated means, scripts, or bots to access the Service in ways not explicitly permitted.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">6. Subscriptions and Billing</h2>
            <p>
              Paid plans are billed monthly via Stripe. You may cancel at any time; access continues until the end of the current billing period. Except where required by applicable consumer protection law — including the right of withdrawal under UK and EU regulations — refunds are not provided for partial billing periods. We may change pricing with 30 days&apos; notice.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">7. AI-Generated Content</h2>
            <p>
              Output Content is generated by AI and may contain errors, inaccuracies, or unintended statements. You are solely responsible for reviewing, editing, and publishing any Output Content. SplitPost does not guarantee that Output Content is accurate, original, or fit for any particular purpose.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">8. Intellectual Property Claims</h2>
            <p className="mb-2">
              SplitPost respects the intellectual property rights of others. If you believe that content processed through our Service infringes your copyright or other intellectual property rights, you may submit a notice to{" "}
              <a href="mailto:legal@splitpost.io" className="text-[var(--rose)] hover:underline">
                legal@splitpost.io
              </a>{" "}
              containing:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>A description of the copyrighted work you believe has been infringed.</li>
              <li>Evidence that the original work is yours (e.g. a link to the original publication).</li>
              <li>A description of where or how you believe the infringement occurred.</li>
              <li>Your contact information (name, email address).</li>
              <li>A statement that you have a good-faith belief that the use is not authorised by the copyright owner, its agent, or the law.</li>
              <li>A statement, under penalty of perjury, that the information in the notice is accurate and that you are the copyright owner or authorised to act on their behalf.</li>
            </ul>
            <p className="mt-2">
              Upon receiving a valid notice, we will investigate and may suspend or terminate the account of the user responsible. Because generated output is published on third-party platforms outside our control, we cannot remove content that has already been posted elsewhere. We will respond to valid notices within 14 business days.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">9. Service Availability</h2>
            <p>
              We aim to maintain high availability but do not guarantee uninterrupted access. The Service may be temporarily unavailable for maintenance, updates, or circumstances beyond our control. We reserve the right to modify or discontinue features with reasonable notice.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">10. Limitation of Liability</h2>
            <p>
              To the maximum extent permitted by law, SplitPost and its operators shall not be liable for any indirect, incidental, special, consequential, or punitive damages, or any loss of profits or revenue, whether incurred directly or indirectly. Our total liability shall not exceed the amount you paid for the Service in the 12 months preceding the claim.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">11. Termination</h2>
            <p>
              We may suspend or terminate your account if you violate these Terms, including but not limited to submitting content you do not have the right to use or receiving a valid intellectual property complaint against your account. You may delete your account at any time. Upon termination, your data will be deleted within 30 days, except where retention is required by law. Termination does not entitle you to a refund for the current billing period.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">12. Changes to Terms</h2>
            <p>
              We may update these Terms from time to time. Material changes will be communicated via email or an in-app notice at least 14 days before they take effect. Continued use of the Service after changes constitutes acceptance.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">13. Data Protection</h2>
            <p>
              Your use of the Service is also governed by our <Link href="/privacy" className="text-[var(--rose)] hover:underline">Privacy Policy</Link>. Where applicable, we comply with the General Data Protection Regulation (GDPR), UK GDPR, the California Consumer Privacy Act (CCPA), and equivalent data protection legislation in your jurisdiction.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">14. Governing Law</h2>
            <p>
              These Terms are governed by the laws of England and Wales. Nothing in these Terms limits any rights you may have under the mandatory laws of your country of residence, including applicable consumer protection and data protection legislation. Where local law requires disputes to be heard in local courts, that requirement takes precedence.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">15. Contact</h2>
            <p>
              Questions about these Terms? Email us at{" "}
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
