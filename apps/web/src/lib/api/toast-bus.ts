export type ToastTone = "error" | "info" | "success" | "warning";

export interface ToastPayload {
  title: string;
  message: string;
  tone?: ToastTone;
}

type ToastListener = (toast: ToastPayload) => void;

const listeners = new Set<ToastListener>();

export function emitToast(toast: ToastPayload): void {
  for (const listener of listeners) {
    listener(toast);
  }
}

export function subscribeToast(listener: ToastListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
