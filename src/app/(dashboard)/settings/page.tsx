import type { Metadata } from "next";
import { ApiKeyList } from "@/features/api-keys/api-key-list";

export const metadata: Metadata = {
  title: "Settings",
};

export default function SettingsPage() {
  return <ApiKeyList />;
}
