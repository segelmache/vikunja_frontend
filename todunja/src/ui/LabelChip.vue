<script setup lang="ts">
import {computed} from 'vue'
import type {Label} from '@/api/generated'
import {labelColor} from '@/domain/labels'

const props = defineProps<{
	label: Label
	// Links to the label's task list.
	link?: boolean
	removable?: boolean
	selected?: boolean
}>()
const emit = defineEmits<{remove: []}>()

const color = computed(() => labelColor(props.label) ?? 'var(--text-muted)')
</script>

<template>
	<RouterLink
		v-if="link && label.id"
		:to="{name: 'label', params: {id: label.id}}"
		class="chip"
		:style="{'--label': color}"
		@click.stop
	>
		<span class="dot" />{{ label.title }}
	</RouterLink>
	<span
		v-else
		class="chip"
		:class="{selected}"
		:style="{'--label': color}"
	>
		<span class="dot" />{{ label.title }}
		<button
			v-if="removable"
			type="button"
			class="remove"
			:aria-label="$t('common.remove', {title: label.title})"
			@click.stop="emit('remove')"
		>×</button>
	</span>
</template>

<style scoped>
.chip { display: inline-flex; align-items: center; gap: 0.3rem; font-size: 0.78rem; padding: 0.05rem 0.5rem; border-radius: 999px; background: color-mix(in srgb, var(--label) 14%, transparent); color: var(--text); text-decoration: none; white-space: nowrap; }
a.chip:hover { background: color-mix(in srgb, var(--label) 26%, transparent); }
.chip.selected { outline: 2px solid var(--label); }
.dot { width: 0.55rem; height: 0.55rem; border-radius: 50%; background: var(--label); }
.remove { border: 0; background: none; cursor: pointer; color: var(--text-muted); padding: 0 0 0 0.1rem; line-height: 1; }
</style>
