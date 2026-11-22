import { Suspense } from "react";
import type { Metadata } from "next";
import {
  TelegramConnect,
  TelegramConnectFallback,
} from "@/features/channels/telegram-connect";
import { withAppCanonical } from "@/lib/seo";

export const metadata: Metadata = withAppCanonical("/channels/telegram", {
  title: "Connect Telegram",
});

export default function TelegramConnectPage() {
  return (
    <Suspense fallback={<TelegramConnectFallback />}>
      <TelegramConnect />
    </Suspense>
  );
}
