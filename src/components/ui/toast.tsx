"use client";

import { useCallback, useContext, createContext, type ReactNode } from "react";
import { toast as pushToast } from "sonner";
import { Toaster } from "@/components/ui/sonner";

type ToastContextValue = (message: string) => void;

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue | null {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const push = useCallback((message: string) => {
    pushToast(message);
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      <Toaster />
    </ToastContext.Provider>
  );
}
