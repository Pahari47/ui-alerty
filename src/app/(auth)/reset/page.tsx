import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthFrame } from "@/features/auth/auth-layout";
import { ResetPassword } from "@/features/auth/reset-password";
import { withAppCanonical } from "@/lib/seo";

export const metadata: Metadata = withAppCanonical("/reset", {
  title: "Set a new password",
});

export default function ResetPage(props: PageProps<"/reset">) {
  return (
    <AuthFrame nav>
      <Suspense fallback={<ResetPassword token={null} />}>
        <ResetPasswordQuery searchParams={props.searchParams} />
      </Suspense>
    </AuthFrame>
  );
}

async function ResetPasswordQuery({
  searchParams,
}: Pick<PageProps<"/reset">, "searchParams">) {
  const params = await searchParams;
  const value = params.token;
  const token = typeof value === "string" ? value.trim() : "";
  return <ResetPassword token={token} />;
}
