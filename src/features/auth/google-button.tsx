"use client";

import Script from "next/script";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
  GOOGLE_IDENTITY_SCRIPT,
  GOOGLE_IDENTITY_SCRIPT_ID,
} from "@/features/auth/google-script";

type GoogleText = "signin_with" | "signup_with" | "continue_with";

type GoogleCredentialResponse = {
  credential?: string;
};

type GoogleIdApi = {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    auto_select?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      type: "standard";
      theme: "outline";
      size: "large";
      text: GoogleText;
      shape: "rectangular";
      width: number;
      logo_alignment: "left";
    },
  ) => void;
};

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleIdApi;
      };
    };
  }
}

const listeners = new Set<(credential: string) => void>();
let initializedClientId: string | null = null;

function publishCredential(response: GoogleCredentialResponse) {
  if (!response.credential) return;
  const active = [...listeners].at(-1);
  active?.(response.credential);
}

function googleId(): GoogleIdApi | null {
  return window.google?.accounts?.id ?? null;
}

function renderGoogleButton(
  parent: HTMLElement,
  clientId: string,
  text: GoogleText,
): boolean {
  const id = googleId();
  if (!id) return false;
  const width = Math.floor(parent.getBoundingClientRect().width);
  if (width < 200) return false;
  if (initializedClientId !== clientId) {
    id.initialize({
      client_id: clientId,
      callback: publishCredential,
      auto_select: false,
    });
    initializedClientId = clientId;
  }
  parent.replaceChildren();
  id.renderButton(parent, {
    type: "standard",
    theme: "outline",
    size: "large",
    text,
    shape: "rectangular",
    width,
    logo_alignment: "left",
  });
  return true;
}

export function GoogleButton({
  clientId,
  text,
  onCredential,
  loadingLabel = "Loading Google sign-in",
  unavailableMessage = "Google sign-in could not load. Use your email instead.",
}: {
  clientId: string;
  text: GoogleText;
  onCredential: (credential: string) => void;
  loadingLabel?: string;
  unavailableMessage?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onCredentialRef = useRef(onCredential);
  const phaseRef = useRef<"loading" | "ready" | "error">("loading");
  const statusId = useId();
  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading");

  const setPhaseBoth = useCallback((next: "loading" | "ready" | "error") => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  useEffect(() => {
    onCredentialRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    const listener = (credential: string) => {
      onCredentialRef.current(credential);
    };
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  const paint = useCallback(() => {
    if (phaseRef.current === "error" || phaseRef.current === "ready") {
      return phaseRef.current === "ready";
    }
    const parent = containerRef.current;
    if (!parent || !googleId()) return false;
    const width = Math.floor(parent.getBoundingClientRect().width);
    if (width < 200) return false;
    if (!renderGoogleButton(parent, clientId, text)) return false;
    setPhaseBoth("ready");
    return true;
  }, [clientId, text, setPhaseBoth]);

  useLayoutEffect(() => {
    const parent = containerRef.current;
    if (!parent) return;

    if (paint()) return;

    const observer = new ResizeObserver(() => {
      if (paint()) observer.disconnect();
    });
    observer.observe(parent);
    return () => observer.disconnect();
  }, [paint]);

  return (
    <div className="flex flex-col gap-2">
      <Script
        id={GOOGLE_IDENTITY_SCRIPT_ID}
        src={GOOGLE_IDENTITY_SCRIPT}
        strategy="afterInteractive"
        onReady={() => {
          paint();
        }}
        onError={() => setPhaseBoth("error")}
      />
      {phase === "error" ? (
        <p id={statusId} role="alert" className="text-sm font-medium text-text">
          {unavailableMessage}
        </p>
      ) : (
        <>
          {phase === "loading" ? (
            <p id={statusId} role="status" className="sr-only">
              {loadingLabel}
            </p>
          ) : null}
          <div ref={containerRef} className="flex min-h-11 w-full justify-center" />
        </>
      )}
    </div>
  );
}
