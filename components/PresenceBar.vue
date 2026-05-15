<template>
  <div v-if="safeUsers.length > 0" class="flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
    <div class="flex -space-x-2">
      <span
        v-for="user in safeUsers.slice(0, 6)"
        :key="user.id"
        class="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-xs font-bold text-white shadow-sm dark:border-slate-950"
        :style="{ backgroundColor: user.color }"
        :title="user.name"
      >
        {{ user.name.slice(0, 1).toUpperCase() }}
      </span>
    </div>
    <span>
      <strong class="font-semibold text-slate-700 dark:text-slate-200">{{ names }}</strong>
      {{ safeUsers.length === 1 ? t('editingSingle') : t('editing') }}
    </span>
  </div>
</template>

<script setup lang="ts">
import type { EditorUser } from '~/types/editor'

const props = defineProps<{ users: EditorUser[] }>()
const { t } = useLocale()
const safeUsers = computed(() => (Array.isArray(props.users) ? props.users : []))
const names = computed(() => safeUsers.value.map((user) => user.name).join(', '))
</script>
