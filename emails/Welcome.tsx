import { Layout, Heading, Paragraph, Button } from "./components/Layout";

interface WelcomeEmailProps {
  name?: string;
}

export function WelcomeEmail({ name }: WelcomeEmailProps) {
  return (
    <Layout preview="Your SplitPost account is ready">
      <Heading>{name ? `Welcome, ${name}` : "Welcome to SplitPost"}</Heading>
      <Paragraph>
        Your account is set up. You have 3 free generations to try SplitPost
        with your own content and voice rules.
      </Paragraph>
      <Paragraph>
        Create a project, define your voice constraints, paste your content, and
        generate. Your rules are enforced on every line of every output.
      </Paragraph>
      <Button href="https://splitpost.io/dashboard?utm_source=email&utm_medium=drip&utm_campaign=welcome&utm_content=welcome">Go to your dashboard</Button>
    </Layout>
  );
}

export default WelcomeEmail;
