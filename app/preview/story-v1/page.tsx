// The homepage with its earlier opening, on the setbacks, at /preview/story-v1. Not linked anywhere.
import type { Metadata } from "next";
import HomeClient from "../../HomeClient";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function StoryV1Preview() {
  return <HomeClient story="setbacks" />;
}
