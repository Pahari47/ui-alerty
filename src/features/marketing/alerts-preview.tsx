import { CircleAlert, CircleCheck } from "lucide-react";
import { BentoGrid } from "@/components/ui/bento-grid";
import { ComicText } from "@/components/ui/comic-text";
import { AlertBeams } from "@/features/marketing/alert-beams";

const DOWN_SUBJECT = "data-backup is down.";
const DOWN_TEXT = "data-backup is down. 2026-11-17 15:32:04 UTC";
const RECOVERY_SUBJECT = "data-backup has recovered.";
const RECOVERY_TEXT = "data-backup has recovered. 2026-11-17 15:34:18 UTC";

export function AlertsPreview() {
  return (
    <section id="alerts" aria-labelledby="alerts-title" className="scroll-mt-24">
      <div className="mx-auto w-full max-w-6xl px-4 pt-1 pb-16 sm:px-6 lg:pt-2 lg:pb-20">
        <div id="alerts-title" className="flex justify-center">
          <ComicText
            fontSize={2.25}
            color="var(--brand)"
            style={{
              backgroundColor: "transparent",
              backgroundImage: "none",
              backgroundClip: "border-box",
              WebkitBackgroundClip: "border-box",
              WebkitTextFillColor: "var(--brand)",
              WebkitTextStroke: "0px transparent",
              filter: "none",
            }}
          >
            Alert!!
          </ComicText>
        </div>
        <BentoGrid className="mt-8 items-center">
          <div className="lg:col-span-2">
            <AlertBeams />
          </div>
          <div className="flex flex-col justify-center gap-6">
            <div className="flex gap-3">
              <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-down" strokeWidth={1.75} />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-text">{DOWN_SUBJECT}</p>
                <p className="mt-1 text-sm leading-6 text-text-muted tabular-nums">{DOWN_TEXT}</p>
              </div>
            </div>
            <div className="flex gap-3">
              <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-up" strokeWidth={1.75} />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-text">{RECOVERY_SUBJECT}</p>
                <p className="mt-1 text-sm leading-6 text-text-muted tabular-nums">{RECOVERY_TEXT}</p>
              </div>
            </div>
          </div>
        </BentoGrid>
      </div>
    </section>
  );
}
