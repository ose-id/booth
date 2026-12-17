/**
 * Hitung mundur dengan tick setiap detik: onTick(3), onTick(2), onTick(1), lalu selesai
 * setelah `seconds` detik penuh. Resolve true kalau selesai, false kalau dibatalkan.
 */
export function countdown(
  seconds: number,
  onTick: (remaining: number) => void,
  signal: AbortSignal,
  tickMs = 1000,
): Promise<boolean> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve(false)
      return
    }

    let value = seconds
    let timer: ReturnType<typeof setTimeout> | undefined

    const onAbort = () => {
      clearTimeout(timer)
      resolve(false)
    }
    signal.addEventListener('abort', onAbort, { once: true })

    const tick = () => {
      if (value === 0) {
        signal.removeEventListener('abort', onAbort)
        resolve(true)
        return
      }
      onTick(value)
      value--
      timer = setTimeout(tick, tickMs)
    }
    tick()
  })
}
