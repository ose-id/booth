<script setup lang="ts">
import { CircleAlert, CircleCheck, X } from '@lucide/vue'
import { dismissNotice, notices } from '@/lib/notices'
</script>

<template>
  <div
    aria-live="polite"
    class="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 p-4 sm:items-end"
  >
    <TransitionGroup
      enter-from-class="translate-y-2 opacity-0"
      enter-active-class="transition duration-200"
      leave-to-class="opacity-0"
      leave-active-class="transition duration-150"
    >
      <div
        v-for="notice in notices"
        :key="notice.id"
        class="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl bg-ink py-3 pr-2 pl-4 text-sm text-white shadow-lg"
      >
        <CircleCheck
          v-if="notice.tone === 'success'"
          class="mt-0.5 size-5 shrink-0 text-accent-line"
          aria-hidden="true"
        />
        <CircleAlert v-else class="mt-0.5 size-5 shrink-0 text-red-300" aria-hidden="true" />
        <div class="min-w-0 flex-1 py-0.5">
          <p class="leading-relaxed">{{ notice.text }}</p>
          <p v-if="notice.code" class="mt-0.5 text-xs text-white/60">Kode: {{ notice.code }}</p>
          <button
            v-if="notice.action"
            type="button"
            class="mt-2 font-semibold text-accent-line underline-offset-4 hover:underline"
            @click="notice.action.run()"
          >
            {{ notice.action.label }}
          </button>
        </div>
        <button
          type="button"
          class="grid size-8 shrink-0 place-items-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white"
          aria-label="Tutup"
          @click="dismissNotice(notice.id)"
        >
          <X class="size-4" aria-hidden="true" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>
