import { readonly, shallowReactive } from 'vue'
import { ACTION_LABELS, type AppError } from './errors'

/** Notifikasi singkat di pojok layar, untuk masalah kecil dan konfirmasi (SPEC bagian 13.1). */
export interface Notice {
  id: number
  tone: 'success' | 'error'
  text: string
  code?: string
  action?: { label: string; run: () => void }
}

const MAX_NOTICES = 3
const DEFAULT_DURATION_MS = 4000

const items = shallowReactive<Notice[]>([])
let nextId = 1

export const notices = readonly(items)

/** Menampilkan notifikasi. Notifikasi dengan tombol tetap tampil sampai ditutup. */
export function notify(input: Omit<Notice, 'id'>, durationMs?: number): number {
  const duplicate = items.find((item) => item.text === input.text && item.tone === input.tone)
  if (duplicate) return duplicate.id

  const notice: Notice = { ...input, id: nextId++ }
  items.push(notice)
  while (items.length > MAX_NOTICES) items.shift()

  const duration = durationMs ?? (input.action ? 0 : DEFAULT_DURATION_MS)
  if (duration > 0) setTimeout(() => dismissNotice(notice.id), duration)
  return notice.id
}

export function dismissNotice(id: number): void {
  const index = items.findIndex((item) => item.id === id)
  if (index !== -1) items.splice(index, 1)
}

export function notifyError(error: AppError): number {
  const { entry } = error
  return notify({
    tone: 'error',
    text: error.text,
    code: entry.code,
    action: entry.actions.includes('reload')
      ? { label: ACTION_LABELS.reload, run: () => window.location.reload() }
      : undefined,
  })
}
