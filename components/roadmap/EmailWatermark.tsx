interface EmailWatermarkProps {
  email: string;
}

export function EmailWatermark({ email }: EmailWatermarkProps) {
  return (
    <div
      className="fixed bottom-4 right-4 pointer-events-none select-none"
      style={{ opacity: 0.05, fontSize: "10px", color: "var(--navy)" }}
      aria-hidden="true"
    >
      {email}
    </div>
  );
}
