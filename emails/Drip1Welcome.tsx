import { Layout, Heading, Paragraph, Button } from "./components/Layout";
import { Section, Text } from "@react-email/components";

interface Drip1WelcomeProps {
  name?: string;
}

const EXAMPLE_BLOCK_STYLE = {
  backgroundColor: "#F5F3F0",
  borderLeft: "3px solid #1E2A3A",
  padding: "16px 20px",
  margin: "0 0 16px 0",
  borderRadius: "4px",
};

const EXAMPLE_LABEL_STYLE = {
  fontSize: "11px",
  fontFamily: "'Courier New', monospace",
  letterSpacing: "1px",
  textTransform: "uppercase" as const,
  color: "#5E6D82",
  margin: "0 0 8px 0",
};

const EXAMPLE_TEXT_STYLE = {
  fontSize: "14px",
  color: "#1E2A3A",
  lineHeight: "22px",
  margin: "0",
  fontStyle: "italic" as const,
};

export function Drip1Welcome({ name }: Drip1WelcomeProps) {
  return (
    <Layout preview="Here's what the output looks like.">
      <Heading>{name ? `${name}, you're in` : "You're in"}</Heading>

      <Paragraph>
        I wanted to show you what the output actually looks like before you
        try it yourself.
      </Paragraph>
      <Paragraph>
        I took a 600-word blog post about content strategy and ran it through
        SplitPost for LinkedIn and Instagram. Here&apos;s what came back:
      </Paragraph>

      <Section style={EXAMPLE_BLOCK_STYLE}>
        <Text style={EXAMPLE_LABEL_STYLE}>LinkedIn</Text>
        <Text style={EXAMPLE_TEXT_STYLE}>
          &quot;I published on four platforms for three months. Engagement was
          fine. The problem was voice. When I read the posts back to back,
          they sounded like four different people. The tools I&apos;d been using
          were reformatting the same text, not rewriting it for each
          platform.&quot;
        </Text>
      </Section>

      <Section style={EXAMPLE_BLOCK_STYLE}>
        <Text style={EXAMPLE_LABEL_STYLE}>Instagram</Text>
        <Text style={EXAMPLE_TEXT_STYLE}>
          &quot;Three months of daily posting across four platforms. The
          engagement looked fine. The voice was a mess. None of it sounded
          like me. Turns out the tools were reformatting, not rewriting.&quot;
        </Text>
      </Section>

      <Paragraph>
        Same source. Different register. Both read like someone wrote them
        for that platform, not like an AI shortened one and lengthened the
        other.
      </Paragraph>
      <Paragraph>
        You&apos;ve got 3 free generations and 2 platforms. Paste something you&apos;ve
        already written and see what comes back.
      </Paragraph>

      <Button href="https://splitpost.io/dashboard?utm_source=email&utm_medium=drip&utm_campaign=onboarding&utm_content=drip1">
        Try your first generation
      </Button>
    </Layout>
  );
}

export default Drip1Welcome;
