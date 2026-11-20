export type DocsHeading = {
  id: string;
  title: string;
};

export function headingId(title: string): string {
  const id = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return id || "section";
}

export function heading(title: string): DocsHeading {
  return { id: headingId(title), title };
}
