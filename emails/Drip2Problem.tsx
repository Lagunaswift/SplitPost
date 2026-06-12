import { Layout, Heading, Paragraph, Button } from "./components/Layout";

interface Drip2ProblemProps {
  name?: string;
  userId?: string;
  unsubscribeSig?: string;
}

export function Drip2Problem({ name: _name, userId, unsubscribeSig }: Drip2ProblemProps) {
  return (
    <Layout preview="Generating content is the easy bit." promotional userId={userId} unsubscribeSig={unsubscribeSig}>
      <Heading>The part they skip</Heading>

      <Paragraph>
        I built SplitPost because every repurposing tool I tried had the same
        problem.
      </Paragraph>
      <Paragraph>
        The first generation looked fine. By the third or fourth, the output
        started drifting. &quot;Here&apos;s what I learned&quot; crept in. Sentences got
        longer. The register flattened across platforms. My Instagram started
        reading like my LinkedIn, and both started reading like ChatGPT.
      </Paragraph>
      <Paragraph>
        The tools I tried treated this as a tone problem. They add a tone
        slider with presets like &quot;professional&quot; or &quot;casual&quot;. That never
        worked, because tone is subjective and models interpret it differently
        every time.
      </Paragraph>
      <Paragraph>
        So I built something that treats it as a constraint problem instead.
        You define specific rules: phrases that are banned, sentence
        structures that aren&apos;t yours, the exact register each platform should
        hit. A validator enforces those rules on every generation. If a line
        breaks a rule, it gets rewritten before you see the output.
      </Paragraph>
      <Paragraph>
        If the output follows your actual rules, you don&apos;t need to edit it.
        If it only sounds roughly like you, you do.
      </Paragraph>

      <Button href="https://splitpost.io/dashboard?utm_source=email&utm_medium=drip&utm_campaign=onboarding&utm_content=drip2">
        Try a generation
      </Button>
    </Layout>
  );
}

export default Drip2Problem;
