"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { subscribeToast, type ToastPayload, type ToastTone } from "@/lib/api/toast-bus";

interface ToastItem extends ToastPayload {
  id: string;
  tone: ToastTone;
}

interface ToastContextValue {
  showToast: (toast: ToastPayload) => void;
}

const ToastContext = createContext<ToastContextValue>({ showToast: () => {} });

const TONE_CLASSES: Record<ToastTone, string> = {
  error:
    "border-red-300 bg-red-50 text-red-900 dark:border-red-900/70 dark:bg-red-950/90 dark:text-red-100",
  warning:
    "border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800/80 dark:bg-amber-950/90 dark:text-amber-100",
  info: "border-blue-300 bg-blue-50 text-blue-950 dark:border-blue-900/70 dark:bg-blue-950/90 dark:text-blue-100",
  success:
    "border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-900/70 dark:bg-emerald-950/90 dark:text-emerald-100",
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback((toast: ToastPayload) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setToasts((prev) => {
      // Avoid stacking duplicate consecutive rate-limit/wake-up messages
      const filtered = prev.filter((item) => item.message !== toast.message);
      return [...filtered.slice(-2), { ...toast, id, tone: toast.tone ?? "info" }];
    });
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 6000);
  }, []);

  useEffect(() => {
    return subscribeToast(showToast);
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toasts.length > 0 ? (
        <div
          aria-live="polite"
          className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              role="alert"
              className={`pointer-events-auto flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm shadow-lg ${TONE_CLASSES[toast.tone]}`}
            >
              <div className="min-w-0 space-y-0.5">
                <p className="font-semibold">{toast.title}</p>
                <p className="text-xs opacity-90">{toast.message}</p>
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="shrink-0 rounded px-1.5 py-0.5 text-xs font-medium opacity-70 hover:opacity-100"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
