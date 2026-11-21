import type { Metadata } from "next";
import { Suspense } from "react";
import { VerifyEmail } from "@/features/auth/verify-email";

export const metadata: Metadata = {
  title: "Confirm your email",
};

export default function VerifyPage(props: PageProps<"/verify">) {
  return (
    <Suspense fallback={<VerifyEmail token={null} />}>
      <VerifyEmailQuery searchParams={props.searchParams} />
    </Suspense>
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
