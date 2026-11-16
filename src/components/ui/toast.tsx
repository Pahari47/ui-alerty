"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

type ToastItem = {
  id: number;
  message: string;
};

type ToastContextValue = (message: string) => void;

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue | null {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const timer of pending) window.clearTimeout(timer);
    };
  }, []);

  const push = useCallback((message: string) => {
    const id = nextId.current + 1;
    nextId.current = id;
    setToasts((current) => [...current.slice(-2), { id, message }]);
    const timer = window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id));
    }, 4000);
    timers.current.push(timer);
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-4 left-4 z-[70] flex flex-col gap-2 sm:left-auto sm:w-80"
      >
        {toasts.map((toast) => (
          <p
            key={toast.id}
            className="rounded-lg border border-line bg-card px-3 py-2 text-sm leading-5 text-ink"
          >
            {toast.message}
          </p>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
