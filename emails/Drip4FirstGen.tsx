import { Layout, Heading, Paragraph, Button } from "./components/Layout";

interface Drip4FirstGenProps {
  name?: string;
  remaining: number;
  userId?: string;
  unsubscribeSig?: string;
}

export function Drip4FirstGen({ name, remaining, userId, unsubscribeSig }: Drip4FirstGenProps) {
  return (
    <Layout preview="You've run your first generation. Here's what I'd try next." promotional userId={userId} unsubscribeSig={unsubscribeSig}>
      <Heading>{name ? `${name}, what to try next` : "What to try next"}</Heading>

      <Paragraph>
        You&apos;ve run your first generation. Here&apos;s what I&apos;d try next.
      </Paragraph>
      <Paragraph>
        Open the generation in your dashboard and check the validator report.
        It shows every line the validator flagged, what rule it broke, and
        how it was rewritten. A clean pass means your rules held. If you want
        tighter control, add more specific constraints and regenerate the
        same content to see what changes.
      </Paragraph>
      <Paragraph>
        Try generating the same content for a different platform. The output
        for Instagram should read differently from LinkedIn, not just shorter.
        If the register feels the same across platforms, add platform-specific
        rules to your voice profile.
      </Paragraph>
      <Paragraph>
        You&apos;ve got {remaining} generation{remaining === 1 ? "" : "s"} left this month.
      </Paragraph>

      <Button href="https://splitpost.io/dashboard?utm_source=email&utm_medium=drip&utm_campaign=onboarding&utm_content=drip4b">
        Open your generations
      </Button>
    </Layout>
  );
}

export default Drip4FirstGen;
