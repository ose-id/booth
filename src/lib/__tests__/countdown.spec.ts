import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { countdown } from '../countdown'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('countdown', () => {
  it('memberi tick 3, 2, 1 lalu selesai tepat di detik ke-3', async () => {
    const ticks: [number, number][] = []
    const controller = new AbortController()
    const done = countdown(3, (n) => ticks.push([n, Date.now()]), controller.signal)
    const start = Date.now()

    await vi.advanceTimersByTimeAsync(3000)

    expect(await done).toBe(true)
    expect(ticks.map(([n]) => n)).toEqual([3, 2, 1])
    expect(ticks.map(([, t]) => t - start)).toEqual([0, 1000, 2000])
  })

  it('pembatalan menghentikan hitungan dan mengembalikan false', async () => {
    const onTick = vi.fn<(remaining: number) => void>()
    const controller = new AbortController()
    const done = countdown(3, onTick, controller.signal)

    await vi.advanceTimersByTimeAsync(1000)
    controller.abort()

    expect(await done).toBe(false)
    await vi.advanceTimersByTimeAsync(5000)
    expect(onTick).toHaveBeenCalledTimes(2)
  })

  it('sinyal yang sudah dibatalkan langsung mengembalikan false', async () => {
    const controller = new AbortController()
    controller.abort()
    const onTick = vi.fn<(remaining: number) => void>()
    await expect(countdown(3, onTick, controller.signal)).resolves.toBe(false)
    expect(onTick).not.toHaveBeenCalled()
  })
})
