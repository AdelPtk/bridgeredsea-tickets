import { useState, useCallback } from "react";

type ToastType = "default" | "destructive";

export interface Toast {
  title: string;
  description?: string;
  variant?: ToastType;
}

const toastListeners: Array<(toast: Toast) => void> = [];

export function toast(props: Toast) {
  toastListeners.forEach((listener) => listener(props));
}

export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((toast: Toast) => {
    setToasts((prev) => [...prev, toast]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t !== toast));
    }, 5000);
  }, []);

  // Register listener on mount
  useState(() => {
    toastListeners.push(addToast);
    return () => {
      const index = toastListeners.indexOf(addToast);
      if (index > -1) toastListeners.splice(index, 1);
    };
  });

  return { toast, toasts };
}
