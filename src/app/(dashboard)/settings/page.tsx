import type { Metadata } from "next";
import { ApiKeyList } from "@/features/api-keys/api-key-list";
import { DownReminder } from "@/features/reports/down-reminder";
import { EmailReport } from "@/features/reports/email-report";

export const metadata: Metadata = {
  title: "Settings",
};

export default function SettingsPage() {
  return (
    <ApiKeyList
      beforeApiKeys={
        <>
          <EmailReport />
          <DownReminder />
        </>
      }
    />
  );
}
