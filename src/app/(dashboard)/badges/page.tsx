import type { Metadata } from "next";
import { BadgeList } from "@/features/badges/badge-list";

export const metadata: Metadata = {
  title: "Badges",
};

export default function BadgesPage() {
  return <BadgeList />;
}
