import { Layout, Heading, Paragraph, Button, Badge } from "./components/Layout";

interface BonusGrantedEmailProps {
  name?: string;
  userId: string;
  count: number;
  reason: string;
  expiryDate?: string;
  unsubscribeSig?: string;
}

export function BonusGrantedEmail({ name, userId = "preview", count = 5, reason = "holiday_christmas", expiryDate, unsubscribeSig }: BonusGrantedEmailProps) {
  const reasonText: Record<string, string> = {
    holiday_christmas: "Happy holidays from SplitPost.",
    blackfriday: "Black Friday bonus.",
    launch_promo: "Thank you for being an early subscriber.",
    power_user: "You hit your generation cap three months in a row.",
    referral: "Someone signed up with your referral link.",
  };

  return (
    <Layout preview={`+${count} bonus generations added`} promotional={true} userId={userId} unsubscribeSig={unsubscribeSig}>
      <Badge>+{count} generations</Badge>
      <Heading>{count} bonus generations added</Heading>
      <Paragraph>
        {reasonText[reason] || "I added bonus generations to your account."}
      </Paragraph>
      <Paragraph>
        {name ? `${name}, you` : "You"} now have {count} extra generations on top of
        your plan limit this month.
        {expiryDate ? ` They expire on ${expiryDate}.` : ""}
      </Paragraph>
      <Button href="https://splitpost.io/dashboard">Generate now</Button>
    </Layout>
  );
}

export default BonusGrantedEmail;
