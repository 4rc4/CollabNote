<template>
  <BubbleMenu v-if="editor" :editor="editor" :tippy-options="{ duration: 120 }" class="bubble-menu flex items-center gap-1">
    <button class="menu-btn" :class="active('bold')" type="button" @click="editor.chain().focus().toggleBold().run()">B</button>
    <button class="menu-btn italic" :class="active('italic')" type="button" @click="editor.chain().focus().toggleItalic().run()">I</button>
    <button class="menu-btn line-through" :class="active('strike')" type="button" @click="editor.chain().focus().toggleStrike().run()">S</button>
    <button class="menu-btn font-mono" :class="active('code')" type="button" @click="editor.chain().focus().toggleCode().run()">{ }</button>
    <button class="menu-btn" :class="active('link')" type="button" @click="setLink">Link</button>
  </BubbleMenu>
</template>

<script setup lang="ts">
import type { Editor } from '@tiptap/vue-3'
import { BubbleMenu } from '@tiptap/vue-3/menus'

const props = defineProps<{ editor: Editor | null }>()

const active = (name: string) => props.editor?.isActive(name) ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950' : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'

const setLink = () => {
  const currentEditor = props.editor
  if (!currentEditor || !process.client) return
  const previousUrl = currentEditor.getAttributes('link').href as string | undefined
  const url = window.prompt('URL', previousUrl || '')
  if (url === null) return
  const cleanUrl = url.trim()
  if (!cleanUrl) {
    currentEditor.chain().focus().extendMarkRange('link').unsetLink().run()
    return
  }
  currentEditor.chain().focus().extendMarkRange('link').setLink({ href: cleanUrl }).run()
}
</script>

<style scoped>
.menu-btn {
  border-radius: 0.65rem;
  min-width: 2rem;
  padding: 0.35rem 0.55rem;
  font-size: 0.75rem;
  font-weight: 800;
  transition: all 0.16s ease;
}
</style>
