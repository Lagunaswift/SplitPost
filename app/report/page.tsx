import Link from "next/link";

export const metadata = {
  title: "Report Content — SplitPost",
};

export default function ReportPage() {
  return (
    <div className="min-h-screen bg-[var(--white)] text-[var(--navy)]">
      <div className="max-w-[720px] mx-auto px-6 py-20">
        <Link
          href="/"
          className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[2px] text-[var(--navy-hint)] hover:text-[var(--navy)] transition-colors"
        >
          &larr; Back to home
        </Link>

        <h1 className="font-[family-name:var(--font-display)] text-3xl mt-8 mb-2">
          Report Intellectual Property Infringement
        </h1>
        <p className="text-sm text-[var(--navy-faint)] mb-10">
          SplitPost respects the intellectual property rights of others.
        </p>

        <div className="space-y-8 text-sm leading-relaxed text-[var(--navy-soft)]">
          <section>
            <p>
              If you believe that content processed through SplitPost infringes
              your copyright or other intellectual property rights, please send a
              report to{" "}
              <a href="mailto:legal@splitpost.io" className="text-[var(--rose)] hover:underline">
                legal@splitpost.io
              </a>{" "}
              with the following information:
            </p>
          </section>

          <section>
            <ol className="list-decimal pl-5 space-y-2">
              <li>
                <strong>Your contact information</strong> — full name and email
                address.
              </li>
              <li>
                <strong>The original work</strong> — a description or link to the
                copyrighted work you believe has been infringed (e.g. a URL to
                your blog post, newsletter, or article).
              </li>
              <li>
                <strong>The infringing content</strong> — where you found the
                content you believe was generated using your work (e.g. a link to
                the social media post, screenshot, or other evidence).
              </li>
              <li>
                <strong>Good-faith statement</strong> — a statement that you have
                a good-faith belief that the use of your content is not authorised
                by the copyright owner, its agent, or the law.
              </li>
              <li>
                <strong>Accuracy statement</strong> — a statement, under penalty
                of perjury, that the information in your report is accurate and
                that you are the copyright owner or authorised to act on their
                behalf.
              </li>
            </ol>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">
              What happens next
            </h2>
            <p>
              We will review your report and respond within 14 business days.
              Where we find a violation, we may suspend or terminate the
              responsible account. Please note that because content generated
              through SplitPost is published by users on third-party platforms
              (such as LinkedIn, Twitter, Instagram, and Reddit), we cannot remove
              content that has already been posted elsewhere. You may need to
              contact those platforms directly to request removal of the published
              content.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-[var(--navy)] mb-2">
              Counter-notification
            </h2>
            <p>
              If you are a SplitPost user and believe your account was
              suspended in error following an intellectual property report, you
              may submit a counter-notification to{" "}
              <a href="mailto:legal@splitpost.io" className="text-[var(--rose)] hover:underline">
                legal@splitpost.io
              </a>{" "}
              explaining why you believe you had the right to use the content.
              We will review counter-notifications on a case-by-case basis.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
