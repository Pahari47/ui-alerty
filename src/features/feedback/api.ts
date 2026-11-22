import { api } from "@/lib/api";
import { isRecord, missing, requireString } from "@/lib/parse";

export type FeedbackReceipt = {
  id: string;
  created_at: string;
};

function parseFeedbackReceipt(value: unknown): FeedbackReceipt {
  if (!isRecord(value)) missing("feedback");
  return {
    id: requireString(value, "id"),
    created_at: requireString(value, "created_at"),
  };
}

export async function sendFeedback(message: string): Promise<FeedbackReceipt> {
  return parseFeedbackReceipt(
    await api("/v1/feedback", {
      method: "POST",
      json: { message },
    }),
  );
}
