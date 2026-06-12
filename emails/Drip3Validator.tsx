import { Layout, Heading, Paragraph, Button } from "./components/Layout";
import { Section, Text } from "@react-email/components";

interface Drip3ValidatorProps {
  name?: string;
  userId?: string;
  unsubscribeSig?: string;
}

const BEFORE_BLOCK_STYLE = {
  backgroundColor: "#F5E4E8",
  borderLeft: "3px solid #C47A8A",
  padding: "16px 20px",
  margin: "0 0 16px 0",
  borderRadius: "4px",
};

const AFTER_BLOCK_STYLE = {
  backgroundColor: "#E3EFE5",
  borderLeft: "3px solid #6B8F71",
  padding: "16px 20px",
  margin: "0 0 16px 0",
  borderRadius: "4px",
};

const BLOCK_LABEL_STYLE = {
  fontSize: "11px",
  fontFamily: "'Courier New', monospace",
  letterSpacing: "1px",
  textTransform: "uppercase" as const,
  color: "#5E6D82",
  margin: "0 0 8px 0",
};

const BLOCK_TEXT_STYLE = {
  fontSize: "14px",
  color: "#1E2A3A",
  lineHeight: "22px",
  margin: "0",
  fontStyle: "italic" as const,
};

export function Drip3Validator({ name: _name, userId, unsubscribeSig }: Drip3ValidatorProps) {
  return (
    <Layout preview="What the validator actually does to a generation." promotional userId={userId} unsubscribeSig={unsubscribeSig}>
      <Heading>2 violations caught</Heading>

      <Paragraph>
        I ran a generation with a few strict voice rules to show you what the
        validator does. The profile had three banned phrases and a
        no-rhetorical-questions rule.
      </Paragraph>
      <Paragraph>
        The first pass produced this LinkedIn opening:
      </Paragraph>

      <Section style={BEFORE_BLOCK_STYLE}>
        <Text style={BLOCK_LABEL_STYLE}>Before</Text>
        <Text style={BLOCK_TEXT_STYLE}>
          &quot;Ever wondered why your content falls flat? The truth is, most
          creators are playing a losing game.&quot;
        </Text>
      </Section>

      <Paragraph>
        The validator caught two violations. A rhetorical question in the
        opener, and &quot;game changer&quot; later in the body. Here&apos;s what it rewrote
        them to:
      </Paragraph>

      <Section style={AFTER_BLOCK_STYLE}>
        <Text style={BLOCK_LABEL_STYLE}>After</Text>
        <Text style={BLOCK_TEXT_STYLE}>
          &quot;Most LinkedIn posts lose readers in the first line. The opening
          sounds like every other AI-generated post in the feed.&quot;
        </Text>
      </Section>

      <Paragraph>
        The rhetorical question became a direct statement. &quot;Game changer&quot;
        became a specific claim. Two violations, zero in the final output.
        I only saw the clean version.
      </Paragraph>
      <Paragraph>
        This runs on every generation you do. Every output in the app includes
        the full validator report: what was flagged, which rule it broke, and
        the exact rewrite.
      </Paragraph>

      <Button href="https://splitpost.io/dashboard?utm_source=email&utm_medium=drip&utm_campaign=onboarding&utm_content=drip3">
        See it in action
      </Button>
    </Layout>
  );
}

export default Drip3Validator;
