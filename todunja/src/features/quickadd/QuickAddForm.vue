<script setup lang="ts">
import {computed, onMounted, ref, useTemplateRef} from 'vue'
import {useProjects} from '@/api/queries/projects'
import {useLabels} from '@/api/queries/labels'
import {useCurrentUser} from '@/api/queries/user'
import {useCreateTask} from '@/api/queries/tasks'
import {formatDue} from '@/domain/dates'
import {toUiPriority} from '@/domain/priority'
import {resolveQuickAdd} from '@/domain/quickAdd/resolve'
import {showToast} from '@/ui/toast'

const props = defineProps<{
	// New tasks land here unless the text names a project; falls back to the user's inbox.
	projectId?: number
	// Applied when the text contains no date.
	defaultDue?: Date
	autofocus?: boolean
	placeholder?: string
}>()
const emit = defineEmits<{created: [], cancel: []}>()

const {data: projects} = useProjects()
const {data: labels} = useLabels()
const {data: user} = useCurrentUser()
const create = useCreateTask()

const text = ref('')
const input = useTemplateRef<HTMLInputElement>('input')

const defaultProjectId = computed(() => props.projectId ?? user.value?.settings?.default_project_id ?? 0)
const result = computed(() => resolveQuickAdd(text.value, {
	projects: projects.value ?? [],
	defaultProjectId: defaultProjectId.value,
}))
const dueDate = computed(() => result.value.dueDate ?? props.defaultDue ?? null)
const projectTitle = computed(() => projects.value?.find(p => p.id === result.value.projectId)?.title)
const dueLabel = computed(() => dueDate.value ? formatDue(dueDate.value.toISOString()) : null)

onMounted(() => {
	if (props.autofocus) {
		input.value?.focus()
	}
})

function cancel() {
	text.value = ''
	emit('cancel')
}

function submit() {
	const r = result.value
	if (!r.title || !r.projectId) {
		return
	}
	if (r.unknownProject) {
		showToast(`Projekt „${r.unknownProject}“ nicht gefunden, Aufgabe wurde im Standardprojekt gespeichert.`)
	}
	create.mutate({result: {...r, dueDate: dueDate.value}, labels: [...(labels.value ?? [])]}, {
		onSuccess: () => emit('created'),
	})
	text.value = ''
	input.value?.focus()
}
</script>

<template>
	<form
		class="quickadd"
		@submit.prevent="submit"
		@keydown.esc="emit('cancel')"
	>
		<input
			ref="input"
			v-model="text"
			class="field"
			:placeholder="placeholder ?? 'Aufgabe, z. B. „Bericht #Arbeit morgen 9 Uhr p1 @wichtig“'"
			aria-label="Neue Aufgabe"
			autocomplete="off"
		>
		<div
			v-if="text.trim()"
			class="chips"
		>
			<span
				v-if="dueLabel"
				class="chip"
				:class="dueLabel.bucket"
			>{{ dueLabel.text }}</span>
			<span
				v-if="result.priority"
				class="chip"
			>P{{ toUiPriority(result.priority) }}</span>
			<span
				v-for="l in result.labels"
				:key="l"
				class="chip"
			>@{{ l }}</span>
			<span
				v-if="result.repeat"
				class="chip"
			>Wiederholung</span>
			<span
				v-if="projectTitle"
				class="chip project"
			>#{{ projectTitle }}</span>
		</div>
		<div class="actions">
			<button
				type="button"
				class="btn ghost"
				@click="cancel"
			>
				Abbrechen
			</button>
			<button
				class="btn"
				:disabled="!result.title"
			>
				Hinzufügen
			</button>
		</div>
	</form>
</template>

<style scoped>
.quickadd { display: grid; gap: 0.6rem; border: 1px solid var(--border); border-radius: 10px; padding: 0.7rem; background: var(--bg); }
.field { border: 0; outline: 0; background: transparent; font-size: 1rem; width: 100%; }
.chips { display: flex; flex-wrap: wrap; gap: 0.4rem; }
.chip { font-size: 0.75rem; padding: 0.1rem 0.5rem; border-radius: 999px; background: var(--bg-hover); color: var(--text-muted); }
.chip.overdue { color: #d1453b; }
.chip.today { color: #058527; }
.chip.tomorrow { color: #eb8909; }
.actions { display: flex; justify-content: flex-end; gap: 0.5rem; }
.btn.ghost { background: var(--bg-hover); color: var(--text); }
</style>
