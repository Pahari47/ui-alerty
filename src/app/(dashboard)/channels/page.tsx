import { Suspense } from "react";
import type { Metadata } from "next";
import { ChannelList, ChannelsPageFallback } from "@/features/channels/channel-list";
import { withAppCanonical } from "@/lib/seo";

export const metadata: Metadata = withAppCanonical("/channels", {
  title: "Channels",
});

export default function ChannelsPage() {
  return (
    <Suspense fallback={<ChannelsPageFallback />}>
      <ChannelList />
    </Suspense>
  );
}
