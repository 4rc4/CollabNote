<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="fixed inset-0 z-[90] flex items-center justify-center bg-[#101713]/45 p-4 backdrop-blur-sm" @mousedown.self="close">
        <form class="modal-card w-full max-w-md p-5 sm:p-6" @submit.prevent="submit">
          <div class="flex items-start justify-between gap-4">
            <div>
              <p v-if="eyebrow" class="section-label mb-2">{{ eyebrow }}</p>
              <h2 class="text-xl font-semibold tracking-[-0.03em]">{{ title }}</h2>
            </div>
            <button class="icon-btn h-9 w-9" type="button" :aria-label="closeLabel" @click="close">
              <AppIcon name="close" :size="16" />
            </button>
          </div>

          <label class="mt-6 block text-sm font-semibold" for="modal-text-input">{{ label }}</label>
          <input
            id="modal-text-input"
            ref="input"
            v-model="value"
            class="input-field mt-2"
            type="text"
            maxlength="120"
            :placeholder="placeholder"
            required
            @keydown.esc.prevent="close"
          />

          <div class="mt-6 flex justify-end gap-2">
            <button class="btn-ghost" type="button" @click="close">{{ cancelLabel }}</button>
            <button class="btn-primary min-w-28" type="submit" :disabled="!value.trim()">{{ confirmLabel }}</button>
          </div>
        </form>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
const props = defineProps<{
  open: boolean
  title: string
  label: string
  confirmLabel: string
  cancelLabel: string
  closeLabel: string
  placeholder?: string
  initialValue?: string
  eyebrow?: string
}>()

const emit = defineEmits<{
  close: []
  submit: [value: string]
}>()

const value = ref('')
const input = ref<HTMLInputElement | null>(null)

watch(
  () => props.open,
  async (isOpen) => {
    if (!isOpen) return
    value.value = props.initialValue || ''
    await nextTick()
    input.value?.focus()
    input.value?.select()
  }
)

const close = () => emit('close')
const submit = () => {
  const clean = value.value.trim()
  if (clean) emit('submit', clean)
}
</script>
