import { Suspense } from "react";
import type { Metadata } from "next";
import { ChannelList, ChannelsPageFallback } from "@/features/channels/channel-list";

export const metadata: Metadata = {
  title: "Channels",
};

export default function ChannelsPage() {
  return (
    <Suspense fallback={<ChannelsPageFallback />}>
      <ChannelList />
    </Suspense>
  );
}
