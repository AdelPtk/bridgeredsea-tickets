import * as React from "react"
import { toast as sonnerToast, Toaster as SonnerToaster } from "sonner"

// Export sonner's toast and Toaster
export const Toaster = SonnerToaster

export function toast(props: { title: string; description?: string; variant?: "default" | "destructive" }) {
  if (props.variant === "destructive") {
    sonnerToast.error(props.title, {
      description: props.description,
    })
  } else {
    sonnerToast.success(props.title, {
      description: props.description,
    })
  }
}
