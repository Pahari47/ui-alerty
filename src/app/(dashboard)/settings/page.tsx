import type { Metadata } from "next";
import { ApiKeyList } from "@/features/api-keys/api-key-list";
import { withAppCanonical } from "@/lib/seo";

export const metadata: Metadata = withAppCanonical("/settings", {
  title: "Settings",
});

export default function SettingsPage() {
  return <ApiKeyList />;
}
