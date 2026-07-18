export type ToastType = 'success' | 'error' | 'info'

export interface ToastMessage {
  id: string
  type: ToastType
  title: string
  message?: string
}

export function useToast() {
  const toasts = useState<ToastMessage[]>('collabnote-toasts', () => [])

  const removeToast = (id: string) => {
    toasts.value = toasts.value.filter((toast) => toast.id !== id)
  }

  const showToast = (toast: Omit<ToastMessage, 'id'>, timeout = 4500) => {
    const id = globalThis.crypto?.randomUUID?.() || `toast-${Date.now()}-${Math.random().toString(16).slice(2)}`
    const nextToast: ToastMessage = { id, ...toast }
    toasts.value = [...toasts.value, nextToast]

    if (process.client && timeout > 0) {
      window.setTimeout(() => removeToast(id), timeout)
    }

    return id
  }

  return {
    toasts,
    showToast,
    removeToast
  }
}
