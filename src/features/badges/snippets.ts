export type BadgeFormat = "svg" | "json" | "shields";

const ATTRIBUTE_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

export function badgeSvgUrl(url: string): string {
  const hash = url.indexOf("#");
  const withoutHash = hash === -1 ? url : url.slice(0, hash);
  const query = withoutHash.indexOf("?");
  return query === -1 ? withoutHash : withoutHash.slice(0, query);
}

export function badgeFormatUrl(url: string, format: BadgeFormat): string {
  const base = badgeSvgUrl(url);
  if (format === "svg") return base;
  return `${base}?format=${format}`;
}

/** Last path segment of the public badge URL. Callers must not log the result. */
export function badgeToken(url: string): string {
  const path = badgeSvgUrl(url).replace(/\/+$/, "");
  const slash = path.lastIndexOf("/");
  const segment = slash === -1 ? path : path.slice(slash + 1);
  if (!segment) return "";
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export function badgeHtml(name: string, url: string): string {
  const src = escapeAttribute(badgeSvgUrl(url));
  const alt = escapeAttribute(`${name} status`);
  return `<img src="${src}" alt="${alt}">`;
}

export function badgeMarkdown(name: string, url: string): string {
  const singleLine = name.replaceAll("\r\n", " ").replaceAll("\n", " ").replaceAll("\r", " ");
  const label = singleLine.replaceAll("\\", "\\\\").replaceAll("]", "\\]").replaceAll(")", "\\)");
  return `![${label}](${badgeSvgUrl(url)})`;
}

function escapeAttribute(value: string): string {
  return value.replace(/[&<>"]/g, (character) => ATTRIBUTE_ESCAPES[character] ?? character);
}
