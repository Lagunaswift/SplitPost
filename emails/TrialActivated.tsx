import { Layout, Heading, Paragraph, Button, Subtle, Divider } from "./components/Layout";

interface TrialActivatedEmailProps {
  name?: string;
  expiresAt: string;
}

export function TrialActivatedEmail({ name, expiresAt = "11 April 2026" }: TrialActivatedEmailProps) {
  return (
    <Layout preview="Your 7-day Pro trial is active">
      <Heading>Pro trial activated</Heading>
      <Paragraph>
        {name ? `${name}, you` : "You"} now have full Pro access for 7 days. That
        includes all platforms, carousel rendering, emotional triggers, and ad copy
        generation for Meta and Google Search.
      </Paragraph>
      <Paragraph>
        You have 5 generations during the trial. Your trial ends on {expiresAt}.
      </Paragraph>
      <Button href="https://splitpost.io/dashboard">Start generating</Button>
      <Divider />
      <Subtle>
        After the trial, your account reverts to the free plan. Upgrade any time
        from your dashboard to keep Pro features.
      </Subtle>
    </Layout>
  );
}

export default TrialActivatedEmail;
