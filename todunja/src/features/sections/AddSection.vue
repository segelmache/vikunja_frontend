<script setup lang="ts">
import {nextTick, ref, useTemplateRef} from 'vue'

const emit = defineEmits<{add: [title: string]}>()

const open = ref(false)
const title = ref('')
const field = useTemplateRef<HTMLInputElement>('field')

async function show() {
	open.value = true
	await nextTick()
	field.value?.focus()
}

function submit() {
	if (title.value.trim()) {
		emit('add', title.value)
	}
	title.value = ''
	open.value = false
}
</script>

<template>
	<form
		v-if="open"
		class="add"
		@submit.prevent="submit"
	>
		<input
			ref="field"
			v-model="title"
			:placeholder="$t('section.name')"
			:aria-label="$t('section.name')"
			@keydown.esc.stop="open = false; title = ''"
			@blur="submit"
		>
	</form>
	<button
		v-else
		class="trigger"
		@click="show"
	>
		{{ $t('section.add') }}
	</button>
</template>

<style scoped>
.trigger { display: block; width: 100%; text-align: left; background: none; border: 0; cursor: pointer; color: var(--text-muted); padding: 0.6rem 0.2rem; font: inherit; }
.trigger:hover { color: var(--accent); }
.add { padding: 0.4rem 0; }
.add input { width: 100%; font: inherit; font-weight: 600; border: 1px solid var(--accent); border-radius: 8px; padding: 0.4rem 0.6rem; background: var(--bg); color: var(--text); }
</style>
