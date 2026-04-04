import type { Metadata } from "next";
import { ChangelogContent } from "./ChangelogContent";

export const metadata: Metadata = {
  title: "Changelog — SplitPost",
  description: "What's new in SplitPost. Dated updates on features, fixes, and improvements.",
};

export default function ChangelogPage() {
  return <ChangelogContent />;
}
