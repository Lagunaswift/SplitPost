import {
  Body,
  Container,
  Head,
  Html,
  Preview,
  Section,
  Text,
  Link,
  Hr,
} from "@react-email/components";

// ── Brand tokens (inline, not CSS vars — email clients don't support them) ──
const NAVY = "#1E2A3A";
const NAVY_FAINT = "#5E6D82";
const NAVY_HINT = "#8E9BAE";
const ROSE = "#C47A8A";
const SAGE = "#6B8F71";
const CREAM = "#FAF7F5";
const BORDER = "#E0D8CE";

// ── Font stack (web fonts unreliable in email, fallback to system) ──
const FONT_DISPLAY = "'Georgia', serif";
const FONT_BODY = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
const FONT_MONO = "'Courier New', monospace";

interface LayoutProps {
  preview: string;
  children: React.ReactNode;
  promotional?: boolean;
  userId?: string;
  unsubscribeSig?: string;
}

export function Layout({ preview, children, promotional, userId, unsubscribeSig }: LayoutProps) {
  return (
    <Html>
      <Head>
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=Outfit:wght@300;400;500&display=swap"
          rel="stylesheet"
        />
      </Head>
      <Preview>{preview}</Preview>
      <Body style={{
        backgroundColor: CREAM,
        fontFamily: "'Outfit', " + FONT_BODY,
        margin: 0,
        padding: 0,
      }}>
        <Container style={{
          maxWidth: "560px",
          margin: "0 auto",
          padding: "40px 24px",
        }}>
          {/* ── Header: Logo text ── */}
          <Text style={{
            fontFamily: "'DM Serif Display', " + FONT_DISPLAY,
            fontSize: "22px",
            color: NAVY,
            margin: "0 0 32px 0",
            padding: 0,
          }}>
            SplitPost
          </Text>

          {/* ── Content ── */}
          <Section style={{
            backgroundColor: "#FFFFFF",
            borderRadius: "12px",
            border: `1px solid ${BORDER}`,
            padding: "32px 28px",
          }}>
            {children}
          </Section>

          {/* ── Footer ── */}
          <Section style={{ marginTop: "32px", textAlign: "center" as const }}>
            <Text style={{
              fontFamily: FONT_MONO,
              fontSize: "10px",
              letterSpacing: "1.5px",
              textTransform: "uppercase" as const,
              color: NAVY_HINT,
              margin: "0 0 8px 0",
            }}>
              splitpost.io
            </Text>
            <Text style={{
              fontSize: "12px",
              color: NAVY_HINT,
              margin: 0,
              lineHeight: "18px",
            }}>
              You received this because you have a SplitPost account.
              <br />
              <Link href="https://splitpost.io/dashboard/settings" style={{ color: ROSE, textDecoration: "underline" }}>
                Manage your account
              </Link>
              {promotional && userId && (
                <>
                  {" · "}
                  <Link href={`https://splitpost.io/api/email/unsubscribe?uid=${userId}&type=promotions${unsubscribeSig ? `&sig=${unsubscribeSig}` : ""}`} style={{ color: NAVY_HINT, textDecoration: "underline" }}>
                    Unsubscribe from promotional emails
                  </Link>
                </>
              )}
            </Text>
            {promotional && (
              <Text style={{
                fontSize: "11px",
                color: NAVY_HINT,
                margin: "8px 0 0 0",
                lineHeight: "16px",
              }}>
                SplitPost · 27 Old Gloucester Street · London WC1N 3AX · United Kingdom
              </Text>
            )}
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

// ── Reusable styled components ──

export function Heading({ children }: { children: React.ReactNode }) {
  return (
    <Text style={{
      fontFamily: "'DM Serif Display', " + FONT_DISPLAY,
      fontSize: "24px",
      color: NAVY,
      margin: "0 0 16px 0",
      lineHeight: "30px",
    }}>
      {children}
    </Text>
  );
}

export function Paragraph({ children }: { children: React.ReactNode }) {
  return (
    <Text style={{
      fontSize: "15px",
      color: NAVY,
      lineHeight: "24px",
      margin: "0 0 16px 0",
      fontWeight: 300,
    }}>
      {children}
    </Text>
  );
}

export function Subtle({ children }: { children: React.ReactNode }) {
  return (
    <Text style={{
      fontSize: "13px",
      color: NAVY_FAINT,
      lineHeight: "20px",
      margin: "0 0 16px 0",
    }}>
      {children}
    </Text>
  );
}

export function Button({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} style={{
      display: "inline-block",
      backgroundColor: NAVY,
      color: "#FFFFFF",
      padding: "12px 28px",
      borderRadius: "24px",
      fontSize: "14px",
      fontWeight: 500,
      textDecoration: "none",
      textAlign: "center" as const,
      marginTop: "8px",
      marginBottom: "8px",
    }}>
      {children}
    </Link>
  );
}

export function Badge({ children, color = SAGE }: { children: React.ReactNode; color?: string }) {
  const bgMap: Record<string, string> = {
    [SAGE]: "#E3EFE5",
    [ROSE]: "#F5E4E8",
  };
  return (
    <Text style={{
      display: "inline-block",
      backgroundColor: bgMap[color] || "#E3EFE5",
      color: color,
      fontFamily: FONT_MONO,
      fontSize: "11px",
      fontWeight: 500,
      letterSpacing: "0.5px",
      padding: "4px 12px",
      borderRadius: "12px",
      margin: "0 0 16px 0",
    }}>
      {children}
    </Text>
  );
}

export function Divider() {
  return <Hr style={{ borderColor: BORDER, margin: "24px 0" }} />;
}

export { NAVY, NAVY_FAINT, NAVY_HINT, ROSE, SAGE, CREAM, BORDER, FONT_DISPLAY, FONT_BODY, FONT_MONO };
