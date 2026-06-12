import { Layout, Heading, Paragraph, Button } from "./components/Layout";

interface Drip4FreeTierProps {
  name?: string;
  userId?: string;
  unsubscribeSig?: string;
}

export function Drip4FreeTier({ name: _name, userId, unsubscribeSig }: Drip4FreeTierProps) {
  return (
    <Layout preview="Here's what I'd do with the first one." promotional userId={userId} unsubscribeSig={unsubscribeSig}>
      <Heading>3 free generations</Heading>

      <Paragraph>
        You&apos;ve got 3 generations this month. Here&apos;s what I&apos;d do with the
        first one.
      </Paragraph>
      <Paragraph>
        Paste something you&apos;ve already published and generate for a platform
        you usually write manually. Compare the output against what you&apos;d
        write yourself. Check whether the voice rules held.
      </Paragraph>
      <Paragraph>
        If the output needs corrections, look at the rules you&apos;ve set.
        Tighten them, run another generation, and see if the corrections
        disappear.
      </Paragraph>
      <Paragraph>
        Three generations is enough to know whether the output matches your
        voice without manual editing.
      </Paragraph>

      <Button href="https://splitpost.io/dashboard?utm_source=email&utm_medium=drip&utm_campaign=onboarding&utm_content=drip4">
        Run your first generation
      </Button>
    </Layout>
  );
}

export default Drip4FreeTier;
