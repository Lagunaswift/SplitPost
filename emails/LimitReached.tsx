import { Layout, Heading, Paragraph, Button } from "./components/Layout";

interface LimitReachedEmailProps {
  name?: string;
  plan: "free" | "pro" | "agency";
  used: number;
  limit: number;
  userId?: string;
  unsubscribeSig?: string;
}

export function LimitReachedEmail({ name, plan = "free", used: _used = 3, limit = 3, userId, unsubscribeSig }: LimitReachedEmailProps) {
  const upgradeTarget = plan === "free" ? "Pro" : "Agency";
  const upgradePrice = plan === "free" ? "15" : "59";

  return (
    <Layout preview={`You've used all ${limit} generations this month`} promotional userId={userId} unsubscribeSig={unsubscribeSig}>
      <Heading>Generation limit reached</Heading>
      <Paragraph>
        {name ? `${name}, you` : "You"} used all {limit} generations this month on
        the {plan.charAt(0).toUpperCase() + plan.slice(1)} plan.
      </Paragraph>
      <Paragraph>
        Your generations reset at the start of your next billing period.
        {plan !== "agency" ? ` Or upgrade to ${upgradeTarget} for more.` : ""}
      </Paragraph>
      {plan !== "agency" && (
        <Button href="https://splitpost.io/dashboard/settings">
          Upgrade to {upgradeTarget}: £{upgradePrice}/mo
        </Button>
      )}
    </Layout>
  );
}

export default LimitReachedEmail;
