<script setup lang="ts">
import {computed, useTemplateRef} from 'vue'
import {activeMenu} from './contextMenu'
import Icon from './Icon.vue'

// The "…" that opens the same menu as a right click, for touch screens and the keyboard.
defineProps<{label: string}>()
const button = useTemplateRef<HTMLButtonElement>('button')
const expanded = computed(() => !!button.value && activeMenu.value?.anchor === button.value)
</script>

<template>
	<button
		ref="button"
		type="button"
		class="more"
		aria-haspopup="menu"
		:aria-expanded="expanded"
		:aria-label="label"
		:title="label"
	>
		<Icon name="more" />
	</button>
</template>

<style scoped>
.more { display: grid; padding: 0.25rem; border: 0; border-radius: 6px; background: none; color: var(--text-muted); cursor: pointer; }
.more:hover, .more[aria-expanded=true] { background: var(--bg-active); color: var(--text); }
.more :deep(.icon) { width: 1.1rem; height: 1.1rem; }
</style>
