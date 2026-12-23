<script setup lang="ts">
import {computed, ref, useTemplateRef} from 'vue'
import {useCreateTask} from '@/api/queries/tasks'

// One line, one task. The text is taken as it is: a guest has no projects or labels to refer to, so
// "#2" or "@home" stay part of the title.
const props = defineProps<{projectId: number}>()

const create = useCreateTask()
const text = ref('')
const title = computed(() => text.value.trim())
const input = useTemplateRef<HTMLInputElement>('input')

function submit() {
	const added = title.value
	if (!added) {
		return
	}
	create.mutate({
		result: {title: added, projectId: props.projectId, unknownProject: null, dueDate: null, priority: null, labels: [], repeat: null},
		labels: [],
	}, {
		// Give the text back rather than lose it, unless the next one is already being typed.
		onError: () => text.value ||= added,
	})
	text.value = ''
	input.value?.focus()
}
</script>

<template>
	<form
		class="add"
		@submit.prevent="submit"
	>
		<input
			ref="input"
			v-model="text"
			:placeholder="$t('nav.addTaskAria')"
			:aria-label="$t('nav.addTaskAria')"
			maxlength="250"
			autocomplete="off"
			enterkeyhint="done"
		>
		<button :disabled="!title">
			{{ $t('common.add') }}
		</button>
	</form>
</template>

<style scoped>
.add { display: flex; gap: 0.5rem; padding: 0.5rem; border-bottom: 1px solid var(--border); }
input { flex: 1; min-width: 0; padding: 0.7rem 0.6rem; border: 0; border-radius: 8px; background: none; font-size: 1.05rem; }
input::placeholder { color: var(--text-muted); opacity: 1; }
button { padding: 0 1.1rem; border: 0; border-radius: 8px; background: var(--tone); color: var(--on-tone); font-weight: 600; cursor: pointer; }
button:disabled { background: var(--bg-hover); color: var(--text-muted); cursor: default; }
</style>
