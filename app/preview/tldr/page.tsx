// Variant of the homepage at /preview/tldr, not linked anywhere. The story opens on what I do
// (Product designer, Engineer, 0 to 1, Design systems); what ended sits behind a TL;DR.
import type { Metadata } from "next";
import HomeClientTldr from "./HomeClientTldr";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function TldrPreview() {
  return <HomeClientTldr />;
}
