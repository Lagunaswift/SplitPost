import Link from "next/link";

export const metadata = {
  title: "Acceptable Use Policy : SplitPost",
  description: "Acceptable use policy for SplitPost. Covers prohibited content, rate-limit expectations, and enforcement actions for misuse of the platform.",
  alternates: { canonical: "/acceptable-use" },
  openGraph: {
    title: "Acceptable Use Policy : SplitPost",
    description: "Acceptable use policy for the SplitPost content repurposing platform.",
    url: "https://splitpost.io/acceptable-use",
    siteName: "SplitPost",
    type: "website",
  },
};

export default function AcceptableUsePage() {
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
          Acceptable Use Policy
        </h1>
        <p className="text-sm text-[var(--navy-faint)] mb-10">
          Last updated: 28 March 2026
        </p>

        <div className="space-y-8 text-sm leading-relaxed text-[var(--navy-soft)]">
          <section>
            <p>
              This Acceptable Use Policy (&ldquo;AUP&rdquo;) governs your use of
              SplitPost and supplements our{" "}
              <Link href="/terms" className="text-[var(--rose)] hover:underline">
                Terms of Service
              </Link>. Violation of this policy may result in immediate suspension
              or termination of your account.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">
              Content Ownership
            </h2>
            <p className="mb-2">
              SplitPost is designed to repurpose <strong>your own</strong> content.
              You must own or have explicit permission to use any content you submit
              to the Service. The following are prohibited:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                Submitting blog posts, articles, newsletters, transcripts, or any
                written material authored by someone else without their written
                permission.
              </li>
              <li>
                Using the Service to rewrite, paraphrase, or transform third-party
                content into your own voice for the purpose of passing it off as
                original work.
              </li>
              <li>
                Scraping, copying, or importing content from third-party websites,
                feeds, or publications for processing through the Service.
              </li>
            </ul>
            <p className="mt-2">
              If you are an agency or team processing content on behalf of clients,
              you are responsible for ensuring you have your client&rsquo;s
              authorisation to submit their content.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">
              Prohibited Content
            </h2>
            <p className="mb-2">You may not use the Service to generate content that:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Is unlawful, defamatory, threatening, abusive, harassing, or
              otherwise objectionable.</li>
              <li>Promotes violence, discrimination, or hatred against any individual
              or group.</li>
              <li>Contains or promotes illegal activity.</li>
              <li>Infringes any patent, trademark, trade secret, copyright, or other
              intellectual property right.</li>
              <li>Impersonates any person or entity, or misrepresents your
              affiliation with a person or entity.</li>
              <li>Contains malware, spam, or deceptive content.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">
              Service Integrity
            </h2>
            <p className="mb-2">You may not:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Circumvent, disable, or interfere with usage limits, rate limits,
              or access controls.</li>
              <li>Create multiple accounts to circumvent plan limits.</li>
              <li>Use automated scripts, bots, or tools to access the Service in
              ways not explicitly permitted.</li>
              <li>Attempt to reverse-engineer, decompile, or extract the source code,
              prompts, or system instructions used by the Service.</li>
              <li>Resell, sublicence, or redistribute access to the Service without
              written permission.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">
              Enforcement
            </h2>
            <p>
              We reserve the right to investigate suspected violations and take
              appropriate action, including issuing warnings, suspending access,
              or permanently terminating accounts. We may report illegal activity
              to the relevant authorities. If you believe a user is violating this
              policy, please contact us at{" "}
              <a href="mailto:legal@splitpost.io" className="text-[var(--rose)] hover:underline">
                legal@splitpost.io
              </a>.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">
              Contact
            </h2>
            <p>
              Questions about this policy? Email us at{" "}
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
