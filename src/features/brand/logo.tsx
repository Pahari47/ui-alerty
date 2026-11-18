/** Intrinsic size of public/alerty-logo.png. Rendered width follows this ratio. */
const MARK_WIDTH = 886;
const MARK_HEIGHT = 231;

type LogoHeight = 28 | 32 | 36;

/**
 * Heartbeat wordmark.
 * Pass alt="" when a parent link already has aria-label="Alerty".
 * Light uses the PNG. Dark paints the same silhouette in brand text via a mask.
 */
export function Logo({
  height,
  alt = "Alerty",
  priority = false,
}: {
  height: LogoHeight;
  alt?: string;
  priority?: boolean;
}) {
  const renderedWidth = (MARK_WIDTH / MARK_HEIGHT) * height;

  return (
    <>
      {priority ? <link rel="preload" as="image" href="/alerty-logo.png" /> : null}
      <span
        className="alerty-mark inline-block max-w-none shrink-0"
        style={{ height, width: renderedWidth }}
        {...(alt
          ? { role: "img" as const, "aria-label": alt }
          : { "aria-hidden": true as const })}
      />
    </>
  );
}
