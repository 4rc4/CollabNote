export type DebouncedFunction<TArgs extends unknown[]> = ((...args: TArgs) => void) & {
  cancel: () => void
  flush: () => void
}

export function debounce<TArgs extends unknown[]>(
  callback: (...args: TArgs) => void,
  delay = 300
): DebouncedFunction<TArgs> {
  let timeoutId: ReturnType<typeof setTimeout> | null = null
  let lastArgs: TArgs | null = null

  const debounced = ((...args: TArgs) => {
    lastArgs = args

    if (timeoutId) {
      clearTimeout(timeoutId)
    }

    timeoutId = setTimeout(() => {
      timeoutId = null
      if (lastArgs) {
        callback(...lastArgs)
        lastArgs = null
      }
    }, delay)
  }) as DebouncedFunction<TArgs>

  debounced.cancel = () => {
    if (timeoutId) {
      clearTimeout(timeoutId)
    }
    timeoutId = null
    lastArgs = null
  }

  debounced.flush = () => {
    if (timeoutId) {
      clearTimeout(timeoutId)
      timeoutId = null
    }

    if (lastArgs) {
      callback(...lastArgs)
      lastArgs = null
    }
  }

  return debounced
}
