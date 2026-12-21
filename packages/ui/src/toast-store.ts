import { create } from "zustand";

export type ToastTone = "success" | "error" | "info" | "warning";

export interface ToastItem {
  id: number;
  tone: ToastTone;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
  duration: number;
}

interface ToastOptions {
  description?: string;
  action?: ToastItem["action"];
  duration?: number;
}

export const useToastStore = create<{ toasts: ToastItem[] }>(() => ({ toasts: [] }));
let nextId = 0;

function push(tone: ToastTone, title: string, options: ToastOptions = {}) {
  const id = ++nextId;
  const duration = options.duration ?? (tone === "error" ? 7000 : options.action ? 6000 : 4000);
  useToastStore.setState((state) => ({
    toasts: [...state.toasts.slice(-3), { id, tone, title, duration, ...options }],
  }));
  return id;
}

/** Transient feedback messages, announced politely to screen readers (render <Toaster/> once). */
export const toast = {
  success: (title: string, options?: ToastOptions) => push("success", title, options),
  error: (title: string, options?: ToastOptions) => push("error", title, options),
  info: (title: string, options?: ToastOptions) => push("info", title, options),
  warning: (title: string, options?: ToastOptions) => push("warning", title, options),
  dismiss: (id: number) =>
    useToastStore.setState((state) => ({ toasts: state.toasts.filter((item) => item.id !== id) })),
};
