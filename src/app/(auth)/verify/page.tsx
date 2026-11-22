import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthFrame } from "@/features/auth/auth-layout";
import { VerifyEmail } from "@/features/auth/verify-email";
import { withAppCanonical } from "@/lib/seo";

export const metadata: Metadata = withAppCanonical("/verify", {
  title: "Confirm your email",
});

export default function VerifyPage(props: PageProps<"/verify">) {
  return (
    <AuthFrame>
      <Suspense fallback={<VerifyEmail token={null} />}>
        <VerifyEmailQuery searchParams={props.searchParams} />
      </Suspense>
    </AuthFrame>
  );
}

async function VerifyEmailQuery({
  searchParams,
}: Pick<PageProps<"/verify">, "searchParams">) {
  const params = await searchParams;
  const value = params.token;
  const token = typeof value === "string" ? value.trim() : "";
  return <VerifyEmail token={token} />;
}
