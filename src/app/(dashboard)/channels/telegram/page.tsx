import { Suspense } from "react";
import type { Metadata } from "next";
import {
  TelegramConnect,
  TelegramConnectFallback,
} from "@/features/channels/telegram-connect";

export const metadata: Metadata = {
  title: "Connect Telegram",
};

export default function TelegramConnectPage() {
  return (
    <Suspense fallback={<TelegramConnectFallback />}>
      <TelegramConnect />
    </Suspense>
  );
}
