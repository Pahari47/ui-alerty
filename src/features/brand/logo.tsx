import Image from "next/image";

/** Intrinsic size of public/alerty-logo.png. Rendered width follows this ratio. */
const MARK_WIDTH = 886;
const MARK_HEIGHT = 231;

type LogoHeight = 28 | 32 | 36;

/**
 * Heartbeat wordmark.
 * Pass alt="" when a parent link already has aria-label="Alerty".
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
  const renderedWidth = Math.round((MARK_WIDTH / MARK_HEIGHT) * height);

  return (
    <Image
      src="/alerty-logo.png"
      alt={alt}
      width={MARK_WIDTH}
      height={MARK_HEIGHT}
      sizes={`${renderedWidth}px`}
      priority={priority}
      className="max-w-none"
      style={{ height, width: "auto" }}
    />
  );
}
