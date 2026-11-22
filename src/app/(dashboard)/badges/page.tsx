import type { Metadata } from "next";
import { BadgeList } from "@/features/badges/badge-list";
import { withAppCanonical } from "@/lib/seo";

export const metadata: Metadata = withAppCanonical("/badges", {
  title: "Badges",
});

export default function BadgesPage() {
  return <BadgeList />;
}
