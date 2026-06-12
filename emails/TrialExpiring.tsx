import { Layout, Heading, Paragraph, Button, Badge } from "./components/Layout";
import { ROSE } from "./components/Layout";

interface TrialExpiringEmailProps {
  name?: string;
  generationsUsed: number;
  generationsCap: number;
  userId?: string;
  unsubscribeSig?: string;
}

export function TrialExpiringEmail({ name, generationsUsed = 3, generationsCap = 5, userId, unsubscribeSig }: TrialExpiringEmailProps) {
  return (
    <Layout preview="Your Pro trial ends tomorrow" promotional userId={userId} unsubscribeSig={unsubscribeSig}>
      <Badge color={ROSE}>Trial ends tomorrow</Badge>
      <Heading>Your Pro trial expires in 24 hours</Heading>
      <Paragraph>
        {name ? `${name}, you` : "You"} used {generationsUsed} of {generationsCap} trial
        generations. After tomorrow, your account reverts to the free plan (3 generations,
        2 platforms, 3 pillars).
      </Paragraph>
      <Paragraph>
        Upgrade to Pro to keep all platforms, carousel rendering, and 15 generations
        per month.
      </Paragraph>
      <Button href="https://splitpost.io/dashboard/settings">Upgrade to Pro</Button>
    </Layout>
  );
}

export default TrialExpiringEmail;
