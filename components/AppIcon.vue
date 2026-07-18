<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <template v-if="name === 'arrow-right'">
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </template>
    <template v-else-if="name === 'arrow-left'">
      <path d="M19 12H5" />
      <path d="m11 18-6-6 6-6" />
    </template>
    <template v-else-if="name === 'sparkles'">
      <path d="m12 3-1.1 3.2a6.7 6.7 0 0 1-4.2 4.2L3.5 11.5l3.2 1.1a6.7 6.7 0 0 1 4.2 4.2L12 20l1.1-3.2a6.7 6.7 0 0 1 4.2-4.2l3.2-1.1-3.2-1.1a6.7 6.7 0 0 1-4.2-4.2Z" />
      <path d="m19 3-.4 1.1a2.5 2.5 0 0 1-1.5 1.5L16 6l1.1.4a2.5 2.5 0 0 1 1.5 1.5L19 9l.4-1.1a2.5 2.5 0 0 1 1.5-1.5L22 6l-1.1-.4a2.5 2.5 0 0 1-1.5-1.5Z" />
    </template>
    <template v-else-if="name === 'sun'">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </template>
    <template v-else-if="name === 'moon'">
      <path d="M21 12.8A8.5 8.5 0 1 1 11.2 3 6.6 6.6 0 0 0 21 12.8Z" />
    </template>
    <template v-else-if="name === 'globe'">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </template>
    <template v-else-if="name === 'guest'">
      <circle cx="12" cy="8" r="3" />
      <path d="M5.5 20a6.5 6.5 0 0 1 13 0" />
      <path d="M18.5 5.5h3M20 4v3" />
    </template>
    <template v-else-if="name === 'folder'">
      <path d="M3 7.5a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
    </template>
    <template v-else-if="name === 'document'">
      <path d="M6 2.5h8l4 4v15H6Z" />
      <path d="M14 2.5v4h4M9 12h6M9 16h6" />
    </template>
    <template v-else-if="name === 'upload'">
      <path d="M12 16V4M7.5 8.5 12 4l4.5 4.5" />
      <path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
    </template>
    <template v-else-if="name === 'download'">
      <path d="M12 4v12M7.5 11.5 12 16l4.5-4.5" />
      <path d="M4 19.5h16" />
    </template>
    <template v-else-if="name === 'trash'">
      <path d="M4 7h16M9 7V4h6v3M7 7l1 14h8l1-14M10 11v6M14 11v6" />
    </template>
    <template v-else-if="name === 'edit'">
      <path d="M4 20h4l11-11a2.8 2.8 0 0 0-4-4L4 16Z" />
      <path d="m13.5 6.5 4 4" />
    </template>
    <template v-else-if="name === 'plus'">
      <path d="M12 5v14M5 12h14" />
    </template>
    <template v-else-if="name === 'more'">
      <circle cx="5" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1" fill="currentColor" stroke="none" />
    </template>
    <template v-else-if="name === 'menu'">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </template>
    <template v-else-if="name === 'close'">
      <path d="m6 6 12 12M18 6 6 18" />
    </template>
    <template v-else-if="name === 'check'">
      <path d="m5 12 4 4L19 6" />
    </template>
    <template v-else-if="name === 'cloud'">
      <path d="M6.5 18.5h11a4 4 0 0 0 .5-8A6.5 6.5 0 0 0 5.5 9a4.8 4.8 0 0 0 1 9.5Z" />
    </template>
    <template v-else-if="name === 'local'">
      <rect x="3" y="5" width="18" height="13" rx="2" />
      <path d="M8 22h8M12 18v4M8.5 10.5l2 2 4-4" />
    </template>
    <template v-else-if="name === 'users'">
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20a6 6 0 0 1 12 0M16 5.5a3 3 0 0 1 0 5.8M16.5 15a5 5 0 0 1 4.5 5" />
    </template>
    <template v-else-if="name === 'search'">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </template>
    <template v-else-if="name === 'logout'">
      <path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9" />
    </template>
    <template v-else-if="name === 'shield'">
      <path d="M12 3 5 6v5c0 4.7 2.8 8 7 10 4.2-2 7-5.3 7-10V6Z" />
      <path d="m9 12 2 2 4-4" />
    </template>
    <template v-else-if="name === 'bolt'">
      <path d="m13 2-8 12h6l-1 8 9-13h-6Z" />
    </template>
    <template v-else-if="name === 'layers'">
      <path d="m12 3-9 5 9 5 9-5Z" />
      <path d="m3 12 9 5 9-5M3 16l9 5 9-5" />
    </template>
  </svg>
</template>

<script setup lang="ts">
withDefaults(defineProps<{
  name: string
  size?: number
}>(), {
  size: 20
})
</script>
