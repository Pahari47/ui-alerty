import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ApiError } from "@/lib/api";
import { getMe } from "@/features/auth/api";
import { Landing } from "@/features/marketing/landing";
import { SessionRedirect } from "@/features/marketing/session-redirect";
import { JsonLd } from "@/lib/json-ld";
import { HOME_DESCRIPTION, HOME_TITLE, loadProductJsonLd, withMarketingCanonical } from "@/lib/seo";

export const metadata: Metadata = withMarketingCanonical("/", {
  title: {
    absolute: HOME_TITLE,
  },
  description: HOME_DESCRIPTION,
});

export default function MarketingPage() {
  return (
    <>
      <ProductStructuredData />
      <Suspense fallback={<Landing />}>
        <SignedInRedirect />
      </Suspense>
    </>
  );
}

async function ProductStructuredData() {
  return <JsonLd data={await loadProductJsonLd()} />;
}

async function SignedInRedirect() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get("alertify_session");

  if (sessionCookie?.value) {
    let signedIn = false;
    try {
      await getMe({
        cookie: `alertify_session=${sessionCookie.value}`,
      });
      signedIn = true;
    } catch (error) {
      // A 401 is logged out. Any other failure also stays here. `/` never goes to `/login`.
      if (error instanceof ApiError && error.status === 401) {
        signedIn = false;
      }
    }
    if (signedIn) {
      redirect("/monitors");
    }
  }

  return (
    <SessionRedirect>
      <Landing />
    </SessionRedirect>
  );
}
