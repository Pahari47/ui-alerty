"use client";

import Script from "next/script";
import { useEffect, useId, useRef, useState } from "react";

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
  const statusId = useId();
  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading");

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

  function paintButton() {
    const parent = containerRef.current;
    if (!parent) return false;
    return renderGoogleButton(parent, clientId, text);
  }

  function handleReady() {
    if (paintButton()) {
      setPhase("ready");
      return;
    }
    requestAnimationFrame(() => {
      if (paintButton()) setPhase("ready");
      else setPhase("error");
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <Script
        id="google-identity-services"
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onReady={handleReady}
        onError={() => setPhase("error")}
      />
      {phase === "error" ? (
        <p id={statusId} role="alert" className="text-sm font-medium text-text">
          {unavailableMessage}
        </p>
      ) : (
        <>
          {phase === "loading" ? (
            <p id={statusId} role="status" className="text-sm text-text-muted">
              {loadingLabel}
            </p>
          ) : null}
          <div
            ref={containerRef}
            className="flex min-h-11 w-full justify-center"
          />
        </>
      )}
    </div>
  );
}
