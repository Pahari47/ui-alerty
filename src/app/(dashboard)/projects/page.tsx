import type { Metadata } from "next";
import { ProjectList } from "@/features/projects/project-list";
import { withAppCanonical } from "@/lib/seo";

export const metadata: Metadata = withAppCanonical("/projects", {
  title: "Projects",
});

export default function ProjectsPage() {
  return <ProjectList />;
}
