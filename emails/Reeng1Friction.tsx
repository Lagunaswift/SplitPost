import { Layout, Heading, Paragraph, Button } from "./components/Layout";

interface Reeng1FrictionProps {
  name?: string;
  userId?: string;
  unsubscribeSig?: string;
}

export function Reeng1Friction({ name: _name, userId, unsubscribeSig }: Reeng1FrictionProps) {
  return (
    <Layout preview="No setup needed to test the output." promotional userId={userId} unsubscribeSig={unsubscribeSig}>
      <Heading>Still have 3 free generations</Heading>

      <Paragraph>
        Your account still has 3 unused generations this month.
      </Paragraph>
      <Paragraph>
        If you haven&apos;t tried it yet because setting up a voice profile felt
        like too much work: you don&apos;t need one to start. The defaults generate
        platform-native output without any custom rules. Voice profiles make
        the output sound like you specifically, but the tool works without one.
      </Paragraph>
      <Paragraph>
        Paste any blog post, article, or newsletter you&apos;ve already written.
        Pick two platforms. Hit generate. The whole thing takes under a minute.
      </Paragraph>

      <Button href="https://splitpost.io/dashboard?utm_source=email&utm_medium=drip&utm_campaign=reengagement&utm_content=reeng1">
        Try it now
      </Button>
    </Layout>
  );
}

export default Reeng1Friction;
