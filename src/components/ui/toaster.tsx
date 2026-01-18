import { useToast } from "@/hooks/use-toast"

export function Toaster() {
  const { toasts } = useToast()

  return (
    <div className="fixed top-0 right-0 z-[100] flex flex-col gap-2 p-4 max-w-md">
      {toasts.map((toast, i) => (
        <div
          key={i}
          className={`rounded-lg p-4 shadow-lg ${
            toast.variant === "destructive"
              ? "bg-red-600 text-white"
              : "bg-white border border-gray-200"
          }`}
        >
          <div className="font-semibold">{toast.title}</div>
          {toast.description && (
            <div className="text-sm mt-1 opacity-90">{toast.description}</div>
          )}
        </div>
      ))}
    </div>
  )
}
