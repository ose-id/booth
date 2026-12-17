<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { Check, Share2, UserPlus, WifiOff } from '@lucide/vue'
import { ERROR_CATALOG } from '@/lib/errors'
import { shareInvite } from '@/lib/invite'
import { notify } from '@/lib/notices'

const props = defineProps<{
  /** false kalau server perantara tidak bisa dipakai (SPEC bagian 5.1). */
  available: boolean
  link: string
}>()

const copied = ref(false)
const copyFailed = ref(false)
const busy = ref(false)
let resetTimer: ReturnType<typeof setTimeout> | undefined

async function invite() {
  if (busy.value) return
  busy.value = true
  const result = await shareInvite(props.link)
  busy.value = false

  if (result === 'copied') {
    copied.value = true
    copyFailed.value = false
    notify({ tone: 'success', text: 'Link disalin' })
    clearTimeout(resetTimer)
    resetTimer = setTimeout(() => (copied.value = false), 2500)
  } else if (result === 'failed') {
    copyFailed.value = true
  }
}

function selectAll(event: FocusEvent) {
  ;(event.target as HTMLInputElement).select()
}

onBeforeUnmount(() => clearTimeout(resetTimer))
</script>

<template>
  <section class="rounded-3xl bg-white p-6 ring-1 ring-line">
    <div class="flex items-start gap-4">
      <span
        class="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent"
        aria-hidden="true"
      >
        <UserPlus class="size-5" />
      </span>
      <div>
        <h2 class="font-semibold text-ink">Undang teman</h2>
        <p class="mt-1 text-sm leading-relaxed text-ink-soft">
          Kirim link ke satu teman untuk video call dan foto bareng. Tidak wajib, foto sendiri juga
          bisa.
        </p>
      </div>
    </div>

    <button
      type="button"
      class="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-accent-soft px-5 py-3 font-semibold text-accent transition hover:bg-accent-line/50 disabled:cursor-not-allowed disabled:bg-surface disabled:text-ink-soft disabled:opacity-70"
      :disabled="!available || busy"
      @click="invite"
    >
      <Check v-if="copied" class="size-5" aria-hidden="true" />
      <Share2 v-else class="size-5" aria-hidden="true" />
      {{ copied ? 'Link disalin' : 'Undang Teman' }}
    </button>

    <template v-if="available">
      <div v-if="copyFailed" class="mt-4">
        <p class="text-sm text-ink-soft">{{ ERROR_CATALOG['copy-failed'].message }}</p>
        <input
          type="text"
          readonly
          :value="link"
          aria-label="Link undangan"
          class="mt-2 w-full rounded-xl bg-surface px-3 py-2 text-sm text-ink ring-1 ring-line"
          @focus="selectAll"
        />
      </div>
      <p class="mt-4 flex items-center gap-2 text-sm text-ink-soft">
        <span class="relative flex size-2.5" aria-hidden="true">
          <span class="absolute inset-0 animate-ping rounded-full bg-accent-line" />
          <span class="relative size-2.5 rounded-full bg-accent" />
        </span>
        Menunggu teman...
      </p>
    </template>

    <p v-else class="mt-4 flex items-start gap-2 text-sm leading-relaxed text-ink-soft">
      <WifiOff class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {{ ERROR_CATALOG['signal-unavailable'].message }}
    </p>
  </section>
</template>
