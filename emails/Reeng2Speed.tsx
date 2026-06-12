import { Layout, Heading, Paragraph, Button } from "./components/Layout";

interface Reeng2SpeedProps {
  userId?: string;
  unsubscribeSig?: string;
}

export function Reeng2Speed({ userId, unsubscribeSig }: Reeng2SpeedProps = {}) {
  return (
    <Layout preview="30 seconds of input, output for 2 platforms." promotional userId={userId} unsubscribeSig={unsubscribeSig}>
      <Heading>What 1 generation takes</Heading>

      <Paragraph>
        I timed myself running a generation last week. Here&apos;s the full
        process:
      </Paragraph>
      <Paragraph>
        I pasted an 800-word blog post, picked LinkedIn and Instagram, and hit
        generate. Reading the output back, the whole thing took under 90
        seconds.
      </Paragraph>
      <Paragraph>
        The LinkedIn output read like a LinkedIn post. First-person hook,
        three short paragraphs, CTA at the end. No hashtag spam, no &quot;I&apos;m
        thrilled to announce&quot;.
      </Paragraph>
      <Paragraph>
        The Instagram output read like an Instagram caption. Conversational
        register, line breaks for readability, hashtags grouped at the end
        instead of scattered through the text.
      </Paragraph>
      <Paragraph>
        I didn&apos;t write a prompt or configure anything, and I didn&apos;t paste
        the output into a doc to edit it. It came back ready to post.
      </Paragraph>
      <Paragraph>
        You&apos;ve still got 3 free generations. One is enough to see whether
        the output is usable.
      </Paragraph>

      <Button href="https://splitpost.io/dashboard?utm_source=email&utm_medium=drip&utm_campaign=reengagement&utm_content=reeng2">
        Paste something and try
      </Button>
    </Layout>
  );
}

export default Reeng2Speed;
