<script setup lang="ts">
import { computed, type Component } from 'vue'
import { useRouter } from 'vue-router'
import {
  CameraOff,
  FileWarning,
  ImageOff,
  Link2,
  LogOut,
  MicOff,
  MonitorX,
  Power,
  SearchX,
  TriangleAlert,
  Unplug,
  Users,
  UserX,
  VideoOff,
  WifiOff,
} from '@lucide/vue'
import { ACTION_LABELS, AppError, type ErrorAction, type ErrorKind } from '@/lib/errors'
import { cameraPermissionHelp } from '@/lib/browser'
import { createSession } from '@/collab/session'

const props = withDefaults(
  defineProps<{
    error: AppError | ErrorKind
    /** Mengganti tombol bawaan dari katalog. */
    actions?: readonly ErrorAction[]
    /** card: menghentikan langkah, di tengah layar. inline: pemberitahuan kecil. */
    variant?: 'card' | 'inline'
  }>(),
  { actions: undefined, variant: 'card' },
)

const emit = defineEmits<{ action: [action: ErrorAction] }>()
const router = useRouter()

const ICONS: Record<ErrorKind, Component> = {
  'camera-denied': CameraOff,
  'mic-denied': MicOff,
  'camera-not-found': VideoOff,
  'camera-in-use': CameraOff,
  'camera-ended': Unplug,
  'unsupported-browser': MonitorX,
  'session-not-found': SearchX,
  'session-full': Users,
  reconnecting: WifiOff,
  'peer-connect-failed': WifiOff,
  'peer-left': LogOut,
  'session-ended': Power,
  'join-rejected': UserX,
  'signal-unavailable': WifiOff,
  'file-type': FileWarning,
  'file-too-large': FileWarning,
  'frame-size': FileWarning,
  'file-send-failed': ImageOff,
  'export-failed': ImageOff,
  unexpected: TriangleAlert,
  'copy-failed': Link2,
  'capture-failed': ImageOff,
}

const appError = computed(() =>
  props.error instanceof AppError ? props.error : new AppError(props.error),
)
const entry = computed(() => appError.value.entry)
const buttons = computed(() => props.actions ?? entry.value.actions)
const help = computed(() =>
  appError.value.kind === 'camera-denied' ? cameraPermissionHelp() : undefined,
)

function run(action: ErrorAction) {
  if (action === 'home') {
    router.push({ name: 'landing' })
  } else if (action === 'reload') {
    window.location.reload()
  } else if (action === 'new-session') {
    const { kode, kunci } = createSession()
    router.replace({ name: 'room', params: { kode, kunci } })
  } else {
    emit('action', action)
  }
}
</script>

<template>
  <div
    v-if="variant === 'card'"
    role="alert"
    class="mx-auto flex max-w-md flex-col items-center px-2 py-4 text-center"
  >
    <span class="grid size-14 place-items-center rounded-2xl bg-accent-soft text-accent">
      <component :is="ICONS[appError.kind]" class="size-7" aria-hidden="true" />
    </span>
    <h2 class="mt-5 text-xl font-semibold text-balance text-ink">{{ entry.title }}</h2>
    <p class="mt-2 leading-relaxed text-pretty text-ink-soft">{{ appError.text }}</p>
    <p v-if="help" class="mt-3 text-sm leading-relaxed text-pretty text-ink-soft">{{ help }}</p>

    <div v-if="buttons.length" class="mt-6 flex flex-wrap justify-center gap-3">
      <button
        v-for="(action, index) in buttons"
        :key="action"
        type="button"
        class="rounded-full px-6 py-3 font-semibold transition"
        :class="
          index === 0
            ? 'bg-accent text-white hover:bg-accent-hover'
            : 'bg-white text-ink ring-1 ring-line hover:ring-accent-line'
        "
        @click="run(action)"
      >
        {{ ACTION_LABELS[action] }}
      </button>
    </div>

    <p class="mt-5 text-xs text-ink-soft">Kode: {{ entry.code }}</p>
  </div>

  <div v-else role="status" class="flex gap-3 rounded-2xl bg-white p-4 ring-1 ring-line">
    <span
      class="grid size-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent"
      aria-hidden="true"
    >
      <component :is="ICONS[appError.kind]" class="size-5" />
    </span>
    <div class="min-w-0 flex-1">
      <p class="font-semibold text-ink">{{ entry.title }}</p>
      <p class="mt-0.5 text-sm leading-relaxed text-ink-soft">{{ appError.text }}</p>
      <div v-if="buttons.length" class="mt-3 flex flex-wrap gap-2">
        <button
          v-for="(action, index) in buttons"
          :key="action"
          type="button"
          class="rounded-full px-4 py-1.5 text-sm font-semibold transition"
          :class="
            index === 0
              ? 'bg-accent text-white hover:bg-accent-hover'
              : 'bg-white text-ink ring-1 ring-line hover:ring-accent-line'
          "
          @click="run(action)"
        >
          {{ ACTION_LABELS[action] }}
        </button>
      </div>
    </div>
  </div>
</template>
