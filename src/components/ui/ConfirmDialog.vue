<script setup lang="ts">
import { useTemplateRef, watch } from 'vue'

defineProps<{
  title: string
  message: string
  confirmLabel: string
}>()

const emit = defineEmits<{ confirm: [] }>()
const open = defineModel<boolean>('open', { required: true })
const dialog = useTemplateRef<HTMLDialogElement>('dialog')

// <dialog> bawaan browser sudah mengurus fokus, tombol Esc, dan latar gelap.
watch(
  open,
  (isOpen) => {
    const element = dialog.value
    if (!element) return
    if (isOpen && !element.open) element.showModal()
    if (!isOpen && element.open) element.close()
  },
  { flush: 'post' },
)

function confirm() {
  open.value = false
  emit('confirm')
}
</script>

<template>
  <dialog
    ref="dialog"
    class="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-white p-6 text-ink shadow-xl backdrop:bg-ink/40"
    @close="open = false"
  >
    <h2 class="text-lg font-semibold">{{ title }}</h2>
    <p class="mt-2 leading-relaxed text-ink-soft">{{ message }}</p>
    <div class="mt-6 flex justify-end gap-3">
      <button
        type="button"
        class="rounded-full px-5 py-2.5 font-semibold text-ink ring-1 ring-line transition hover:ring-accent-line"
        @click="open = false"
      >
        Batal
      </button>
      <button
        type="button"
        class="rounded-full bg-danger px-5 py-2.5 font-semibold text-white transition hover:brightness-95"
        @click="confirm"
      >
        {{ confirmLabel }}
      </button>
    </div>
  </dialog>
</template>
