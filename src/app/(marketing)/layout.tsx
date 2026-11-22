import Script from "next/script";
import type { ReactNode } from "react";

const GA_MEASUREMENT_ID = "G-2CMWLRJ6NJ";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {process.env.NODE_ENV === "production" ? (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
            strategy="afterInteractive"
          />
          <Script id="ga4" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${GA_MEASUREMENT_ID}');
            `}
          </Script>
        </>
      ) : null}
      {children}
    </>
  );
}
