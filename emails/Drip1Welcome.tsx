import { Layout, Heading, Paragraph, Button } from "./components/Layout";

interface Drip1WelcomeProps {
  name?: string;
  userId?: string;
  unsubscribeSig?: string;
}

export function Drip1Welcome({ name, userId, unsubscribeSig }: Drip1WelcomeProps) {
  return (
    <Layout preview="First output in 60 seconds." promotional userId={userId} unsubscribeSig={unsubscribeSig}>
      <Heading>{name ? `${name}, you just signed up` : "You just signed up"}</Heading>

      <Paragraph>
        Here&apos;s how to get your first output in 60 seconds: paste any blog
        post or social caption, pick your platforms, hit generate.
      </Paragraph>

      <Button href="https://splitpost.io/dashboard?utm_source=email&utm_medium=drip&utm_campaign=onboarding&utm_content=drip1">
        Go to your dashboard
      </Button>

      <Paragraph>
        Reply to this email if you get stuck.
      </Paragraph>
    </Layout>
  );
}

export default Drip1Welcome;
