import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DocsFallback, DocsShell } from "@/features/docs/docs-shell";
import { loadDoc } from "@/features/docs/load-doc";
import { docsHref, docsStaticParams, pageFromParams } from "@/features/docs/manifest";
import { JsonLd } from "@/lib/json-ld";
import { docsBreadcrumbJsonLd } from "@/lib/seo";

export function generateStaticParams() {
  return docsStaticParams();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  const page = pageFromParams((await params).slug);
  if (!page) {
    return { title: { absolute: "Page not found · Alerty docs" } };
  }
  return {
    title: { absolute: `${page.title} · Alerty docs` },
    description: page.description,
    alternates: { canonical: docsHref(page.slug) },
  };
}

export default function DocsPage({ params }: { params: Promise<{ slug?: string[] }> }) {
  return (
    <Suspense fallback={<DocsFallback />}>
      <DocsContent params={params} />
    </Suspense>
  );
}

async function DocsContent({ params }: { params: Promise<{ slug?: string[] }> }) {
  const page = pageFromParams((await params).slug);
  if (!page) notFound();
  const loaded = await loadDoc(page.slug);
  const Content = loaded.default;
  return (
    <>
      <JsonLd data={docsBreadcrumbJsonLd(page)} />
      <DocsShell page={page}>
        <Content />
      </DocsShell>
    </>
  );
}
