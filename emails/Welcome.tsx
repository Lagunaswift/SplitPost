import { Layout, Heading, Paragraph, Button } from "./components/Layout";

interface WelcomeEmailProps {
  name?: string;
}

export function WelcomeEmail({ name }: WelcomeEmailProps) {
  return (
    <Layout preview="Your SplitPost account is ready">
      <Heading>{name ? `Welcome, ${name}` : "Welcome to SplitPost"}</Heading>
      <Paragraph>
        Your account is set up. You have 3 free generations to test the two-pass
        system with your own content and voice rules.
      </Paragraph>
      <Paragraph>
        Create a project, define your voice constraints, paste your content, and
        generate. The validation pass enforces your rules on every line.
      </Paragraph>
      <Button href="https://splitpost.io/dashboard">Go to your dashboard</Button>
    </Layout>
  );
}

export default WelcomeEmail;
