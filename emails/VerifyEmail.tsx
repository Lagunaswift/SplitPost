import { Layout, Heading, Paragraph, Button } from "./components/Layout";

interface VerifyEmailProps {
  name?: string;
  verificationLink: string;
}

export function VerifyEmail({ name, verificationLink }: VerifyEmailProps) {
  return (
    <Layout preview="Confirm your email to get started.">
      <Heading>{name ? `Hey ${name}, one quick step` : "One quick step"}</Heading>
      <Paragraph>
        Tap the button below to confirm your email address. Once verified,
        your account is fully active and you can start generating.
      </Paragraph>
      <Button href={verificationLink}>Verify my email</Button>
      <Paragraph>
        If you didn&apos;t create a SplitPost account, you can ignore this email.
      </Paragraph>
    </Layout>
  );
}
