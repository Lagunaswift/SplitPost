import { Layout, Heading, Paragraph, Button } from "./components/Layout";

interface Drip5BuildProps {
  name?: string;
  userId?: string;
  unsubscribeSig?: string;
}

export function Drip5Build({ name: _name, userId, unsubscribeSig }: Drip5BuildProps) {
  return (
    <Layout preview="Why I built this and what's coming next." promotional userId={userId} unsubscribeSig={unsubscribeSig}>
      <Heading>6 weeks, no funding</Heading>

      <Paragraph>
        I built SplitPost in 6 weeks. No team, no funding, no agency. The
        entire product, from voice extraction to validation to carousel
        rendering, ships from a single Next.js codebase on Vercel.
      </Paragraph>
      <Paragraph>
        I built it because the alternatives didn&apos;t work for me. SocialBee
        and Buffer handle scheduling but not voice. Jasper generates content
        but drifts from instructions within a few outputs. Correcting
        AI-generated content that&apos;s 80% right takes longer than writing from
        scratch, because you&apos;re hunting for the 20% that&apos;s off instead of
        building from zero.
      </Paragraph>
      <Paragraph>
        My approach was different: enforce the rules structurally so
        corrections aren&apos;t needed. If the validator catches a violation, you
        never see it.
      </Paragraph>
      <Paragraph>
        On the free plan you get 2 platforms per generation. Pro adds all
        7 platforms, carousel rendering for Instagram (the tool builds the
        slide images for you), and 15 generations per month. If you&apos;ve been
        hitting the free cap or want more platforms, that&apos;s what Pro is for.
      </Paragraph>

      <Button href="https://splitpost.io/dashboard/settings?utm_source=email&utm_medium=drip&utm_campaign=onboarding&utm_content=drip5">
        See Pro plan
      </Button>
    </Layout>
  );
}

export default Drip5Build;
