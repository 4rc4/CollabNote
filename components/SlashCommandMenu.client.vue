<template>
  <div v-if="isOpen && safeCommands.length > 0" class="slash-menu fixed z-50 w-72 overflow-hidden" :style="menuStyle">
    <button
      v-for="(command, index) in safeCommands"
      :key="command.id"
      type="button"
      class="flex w-full flex-col px-4 py-3 text-left transition"
      :class="index === selectedIndex ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-200' : 'hover:bg-slate-50 dark:hover:bg-slate-800/80'"
      @mousedown.prevent="selectCommand(command)"
      @mousemove="selectedIndex = index"
    >
      <span class="text-sm font-bold text-slate-950 dark:text-white">{{ command.title }}</span>
      <span class="text-xs text-slate-500 dark:text-slate-400">{{ command.description }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import type { Editor } from '@tiptap/vue-3'
import type { SlashCommand } from '~/types/editor'

const props = defineProps<{ editor: Editor | null }>()
const { t } = useLocale()

const isOpen = ref(false)
const query = ref('')
const selectedIndex = ref(0)
const range = ref<{ from: number; to: number } | null>(null)
const position = ref({ top: 0, left: 0 })

const commands = computed<SlashCommand[]>(() => [
  { id: 'text', title: t('commandText'), description: t('commandTextDesc'), keywords: ['paragraph', 'text', 'metin'], action: () => props.editor?.chain().focus().setParagraph().run() },
  { id: 'heading-1', title: t('commandHeading1'), description: t('commandHeading1Desc'), keywords: ['h1', 'title', 'heading', 'baslik'], action: () => props.editor?.chain().focus().toggleHeading({ level: 1 }).run() },
  { id: 'heading-2', title: t('commandHeading2'), description: t('commandHeading2Desc'), keywords: ['h2', 'subtitle', 'heading', 'baslik'], action: () => props.editor?.chain().focus().toggleHeading({ level: 2 }).run() },
  { id: 'heading-3', title: t('commandHeading3'), description: t('commandHeading3Desc'), keywords: ['h3', 'heading', 'baslik'], action: () => props.editor?.chain().focus().toggleHeading({ level: 3 }).run() },
  { id: 'bullet-list', title: t('commandBullet'), description: t('commandBulletDesc'), keywords: ['ul', 'bullet', 'list', 'liste'], action: () => props.editor?.chain().focus().toggleBulletList().run() },
  { id: 'ordered-list', title: t('commandNumbered'), description: t('commandNumberedDesc'), keywords: ['ol', 'number', 'list', 'numara'], action: () => props.editor?.chain().focus().toggleOrderedList().run() },
  { id: 'task-list', title: t('commandTodo'), description: t('commandTodoDesc'), keywords: ['todo', 'task', 'checkbox', 'gorev'], action: () => props.editor?.chain().focus().toggleTaskList().run() },
  { id: 'quote', title: t('commandQuote'), description: t('commandQuoteDesc'), keywords: ['blockquote', 'quote', 'alinti'], action: () => props.editor?.chain().focus().toggleBlockquote().run() },
  { id: 'code', title: t('commandCode'), description: t('commandCodeDesc'), keywords: ['code', 'pre', 'kod'], action: () => props.editor?.chain().focus().toggleCodeBlock().run() },
  { id: 'divider', title: t('commandDivider'), description: t('commandDividerDesc'), keywords: ['hr', 'line', 'divider', 'ayirici'], action: () => props.editor?.chain().focus().setHorizontalRule().run() }
])

const safeCommands = computed(() => {
  const lowerQuery = query.value.toLowerCase()
  const baseCommands = Array.isArray(commands.value) ? commands.value : []
  if (!lowerQuery) return baseCommands
  return baseCommands.filter((command) => {
    return command.title.toLowerCase().includes(lowerQuery) || command.description.toLowerCase().includes(lowerQuery) || command.keywords.some((keyword) => keyword.includes(lowerQuery))
  })
})

const menuStyle = computed(() => ({ top: `${position.value.top}px`, left: `${position.value.left}px` }))

const close = () => {
  isOpen.value = false
  query.value = ''
  selectedIndex.value = 0
  range.value = null
}

const updateMenu = () => {
  const currentEditor = props.editor
  if (!currentEditor || !process.client) {
    close()
    return
  }

  const { state, view } = currentEditor
  const selection = state.selection
  if (!selection.empty) {
    close()
    return
  }

  const $from = selection.$from
  const textBefore = $from.parent.textBetween(0, $from.parentOffset, '\n', '\0')
  const slashIndex = textBefore.lastIndexOf('/')
  if (slashIndex < 0) {
    close()
    return
  }

  const beforeSlash = slashIndex > 0 ? textBefore.charAt(slashIndex - 1) : ''
  const slashQuery = textBefore.slice(slashIndex + 1)
  if ((beforeSlash && !/\s/.test(beforeSlash)) || /\s/.test(slashQuery)) {
    close()
    return
  }

  const from = $from.start() + slashIndex
  const to = selection.from
  try {
    const coords = view.coordsAtPos(from)
    position.value = { top: coords.bottom + 8, left: Math.min(coords.left, window.innerWidth - 304) }
  } catch (error) {
    console.warn('[CollabNote slash menu] Could not position menu:', error)
  }

  range.value = { from, to }
  query.value = slashQuery
  selectedIndex.value = Math.min(selectedIndex.value, Math.max(safeCommands.value.length - 1, 0))
  isOpen.value = true
}

const selectCommand = (command: SlashCommand) => {
  const currentEditor = props.editor
  const currentRange = range.value
  if (!currentEditor || !currentRange) {
    close()
    return
  }

  currentEditor.chain().focus().deleteRange(currentRange).run()
  command.action()
  close()
}

const handleKeydown = (event: KeyboardEvent) => {
  if (!isOpen.value) return
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    close()
    return
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    event.stopPropagation()
    const total = safeCommands.value.length
    selectedIndex.value = total > 0 ? (selectedIndex.value + 1) % total : 0
    return
  }
  if (event.key === 'ArrowUp') {
    event.preventDefault()
    event.stopPropagation()
    const total = safeCommands.value.length
    selectedIndex.value = total > 0 ? (selectedIndex.value - 1 + total) % total : 0
    return
  }
  if (event.key === 'Enter' || event.key === 'Tab') {
    const command = safeCommands.value[selectedIndex.value]
    if (command) {
      event.preventDefault()
      event.stopPropagation()
      selectCommand(command)
    }
  }
}

watch(() => props.editor, (currentEditor, previousEditor) => {
  previousEditor?.off('update', updateMenu)
  previousEditor?.off('selectionUpdate', updateMenu)
  currentEditor?.on('update', updateMenu)
  currentEditor?.on('selectionUpdate', updateMenu)
}, { immediate: true })

watch(query, () => {
  selectedIndex.value = 0
})

onMounted(() => document.addEventListener('keydown', handleKeydown, true))
onBeforeUnmount(() => {
  document.removeEventListener('keydown', handleKeydown, true)
  props.editor?.off('update', updateMenu)
  props.editor?.off('selectionUpdate', updateMenu)
})
</script>
