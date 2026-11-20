import type { MDXComponents } from "mdx/types";
import { docsMdxComponents } from "@/features/docs/mdx-components";

export function useMDXComponents(): MDXComponents {
  return docsMdxComponents;
}
