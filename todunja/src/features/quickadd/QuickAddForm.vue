<script setup lang="ts">
import {t} from '@/i18n'
import {computed, onMounted, reactive, ref, useTemplateRef} from 'vue'
import type {Label} from '@/api/generated'
import {useProjects} from '@/api/queries/projects'
import {useLabels} from '@/api/queries/labels'
import {useCurrentUser} from '@/api/queries/user'
import {useCreateTask} from '@/api/queries/tasks'
import {formatDue, parseDue} from '@/domain/dates'
import {PRIORITY_COLORS, toUiPriority, toVikunjaPriority, type UiPriority} from '@/domain/priority'
import {resolveQuickAdd} from '@/domain/quickAdd/resolve'
import {activeToken, applySuggestion, filterSuggestions, removeToken} from '@/domain/suggest'
import DatePickerDialog from '@/features/dates/DatePickerDialog.vue'
import type {DatePickerResult} from '@/features/dates/types'
import LabelChip from '@/ui/LabelChip.vue'
import {showToast} from '@/ui/toast'

const props = defineProps<{
	// New tasks land here unless the text names a project; falls back to the user's inbox.
	projectId?: number
	// Create the task directly in this section of `projectId`.
	bucketId?: number
	// Applied when nothing else sets a date.
	defaultDue?: Date
	autofocus?: boolean
	placeholder?: string
}>()
const emit = defineEmits<{created: [], cancel: []}>()

type Panel = 'priority' | 'labels' | 'project'

const {data: projects} = useProjects()
const {data: labels} = useLabels()
const {data: user} = useCurrentUser()
const create = useCreateTask()

const text = ref('')
const panel = ref<Panel | null>(null)
const dateOpen = ref(false)
const newLabel = ref('')
const input = useTemplateRef<HTMLInputElement>('input')

// Choices made with the chips win over what the text says.
const picked = reactive<{
	due?: Date | null
	repeat?: {repeat_after: number, repeat_mode: number} | null
	priority?: number
	labels: string[]
	projectId?: number
}>({labels: []})

const defaultProjectId = computed(() => props.projectId ?? user.value?.settings?.default_project_id ?? 0)
const parsed = computed(() => resolveQuickAdd(text.value, {
	projects: projects.value ?? [],
	defaultProjectId: defaultProjectId.value,
}))

const targetProjectId = computed(() => picked.projectId ?? parsed.value.projectId)
const dueDate = computed(() => picked.due !== undefined ? picked.due : parsed.value.dueDate ?? props.defaultDue ?? null)
const priority = computed(() => picked.priority ?? parsed.value.priority)
const repeat = computed(() => picked.repeat !== undefined ? picked.repeat : parsed.value.repeat)
const labelNames = computed(() => [...new Set([...parsed.value.labels, ...picked.labels])])

const projectTitle = computed(() => projects.value?.find(p => p.id === targetProjectId.value)?.title)
const dueLabel = computed(() => dueDate.value ? formatDue(dueDate.value.toISOString()) : null)
const uiPriority = computed<UiPriority | null>(() => priority.value ? toUiPriority(priority.value) : null)
const selectableProjects = computed(() => (projects.value ?? []).filter(p => (p.id ?? 0) > 0 && !p.is_archived))

// --- "@label" and "#project" suggestions while typing -----------------------------------------
const token = computed(() => activeToken(text.value))
const suggestions = computed(() => {
	if (!token.value) {
		return []
	}
	return token.value.prefix === '@'
		? filterSuggestions(labels.value ?? [], token.value.query, labelNames.value)
		: filterSuggestions(selectableProjects.value, token.value.query)
})

function accept(title: string) {
	if (token.value) {
		text.value = applySuggestion(text.value, token.value, title)
		input.value?.focus()
	}
}

function onTab(e: KeyboardEvent) {
	if (suggestions.value[0]?.title) {
		e.preventDefault()
		accept(suggestions.value[0].title)
	}
}

// --- chips ----------------------------------------------------------------------------------------
function toggle(next: Panel) {
	panel.value = panel.value === next ? null : next
}

function applyDate(result: DatePickerResult) {
	picked.due = parseDue(result.due)
	// 0/0 means "no repeat"; null (not undefined) keeps a repeat in the text from coming back.
	picked.repeat = result.repeat_after > 0 || result.repeat_mode === 1
		? {repeat_after: result.repeat_after, repeat_mode: result.repeat_mode}
		: null
	focusInput()
}

function focusInput() {
	input.value?.focus()
}

function setPriority(level: UiPriority) {
	picked.priority = toVikunjaPriority(level)
	focusInput()
}

function toggleLabel(label: Label) {
	const title = label.title!
	if (parsed.value.labels.some(l => l.toLowerCase() === title.toLowerCase())) {
		text.value = removeToken(text.value, '@', title)
	} else if (picked.labels.includes(title)) {
		picked.labels = picked.labels.filter(l => l !== title)
	} else {
		picked.labels.push(title)
	}
	focusInput()
}

function addNewLabel() {
	const title = newLabel.value.trim().replace(/^@/, '')
	if (title && !labelNames.value.some(l => l.toLowerCase() === title.toLowerCase())) {
		picked.labels.push(title)
	}
	newLabel.value = ''
}

const isSelected = (label: Label) => labelNames.value.some(l => l.toLowerCase() === label.title?.toLowerCase())

onMounted(() => {
	if (props.autofocus) {
		input.value?.focus()
	}
})

function reset() {
	text.value = ''
	panel.value = null
	picked.due = undefined
	picked.repeat = undefined
	picked.priority = undefined
	picked.labels = []
	picked.projectId = undefined
}

function cancel() {
	reset()
	emit('cancel')
}

function submit() {
	const r = parsed.value
	if (!r.title || !targetProjectId.value) {
		return
	}
	if (r.unknownProject && picked.projectId === undefined) {
		showToast(t('quick.unknownProject', {name: r.unknownProject}))
	}
	create.mutate({
		result: {...r, projectId: targetProjectId.value, dueDate: dueDate.value, priority: priority.value, labels: labelNames.value, repeat: repeat.value},
		labels: [...(labels.value ?? [])],
		// A section only makes sense in its own project.
		bucketId: targetProjectId.value === props.projectId ? props.bucketId : undefined,
	}, {onSuccess: () => emit('created')})
	reset()
	input.value?.focus()
}
</script>

<template>
	<form
		class="quickadd"
		@submit.prevent="submit"
		@keydown.esc="cancel"
	>
		<input
			ref="input"
			v-model="text"
			class="field"
			:placeholder="placeholder ?? $t('quick.placeholder')"
			:aria-label="$t('quick.new')"
			autocomplete="off"
			enterkeyhint="done"
			@keydown.tab="onTab"
		>

		<div
			v-if="suggestions.length"
			class="suggest"
			role="listbox"
		>
			<button
				v-for="s in suggestions"
				:key="s.id"
				type="button"
				role="option"
				class="option"
				@mousedown.prevent
				@click="accept(s.title!)"
			>
				{{ token?.prefix }}{{ s.title }}
			</button>
		</div>

		<div
			class="chips"
			role="toolbar"
			:aria-label="$t('quick.properties')"
		>
			<button
				type="button"
				class="chip"
				:class="[dueLabel?.bucket, {on: dueLabel || repeat, open: dateOpen}]"
				@click="panel = null; dateOpen = true"
			>
				{{ dueLabel?.text ?? $t('quick.date') }}{{ repeat ? ' ↻' : '' }}
			</button>
			<button
				type="button"
				class="chip"
				:class="{on: uiPriority, open: panel === 'priority'}"
				:style="uiPriority ? {'--prio': PRIORITY_COLORS[uiPriority]} : undefined"
				@click="toggle('priority')"
			>
				{{ uiPriority ? $t('priority.n', {n: uiPriority}) : $t('quick.priority') }}
			</button>
			<button
				type="button"
				class="chip"
				:class="{on: labelNames.length, open: panel === 'labels'}"
				@click="toggle('labels')"
			>
				{{ labelNames.length ? labelNames.map(l => `@${l}`).join(' ') : $t('quick.labels') }}
			</button>
			<button
				type="button"
				class="chip"
				:class="{on: picked.projectId !== undefined || parsed.unknownProject === null && targetProjectId !== defaultProjectId, open: panel === 'project'}"
				@click="toggle('project')"
			>
				# {{ projectTitle ?? $t('quick.project') }}
			</button>
		</div>

		<div
			v-if="panel"
			class="panel"
		>
			<div
				v-if="panel === 'priority'"
				class="prios"
			>
				<button
					v-for="p in ([1, 2, 3, 4] as UiPriority[])"
					:key="p"
					type="button"
					class="prio"
					:class="{active: uiPriority === p || (!uiPriority && p === 4)}"
					:style="{'--prio': PRIORITY_COLORS[p]}"
					@click="setPriority(p)"
				>
					P{{ p }}
				</button>
			</div>

			<div
				v-else-if="panel === 'labels'"
				class="labels"
			>
				<button
					v-for="l in labels"
					:key="l.id"
					type="button"
					class="label-btn"
					@click="toggleLabel(l)"
				>
					<LabelChip
						:label="l"
						:selected="isSelected(l)"
					/>
				</button>
				<form
					class="new-label"
					@submit.prevent.stop="addNewLabel"
				>
					<input
						v-model="newLabel"
						:placeholder="$t('quick.newLabel')"
						:aria-label="$t('quick.newLabel')"
					>
				</form>
			</div>

			<ul
				v-else-if="panel === 'project'"
				class="projects"
			>
				<li
					v-for="p in selectableProjects"
					:key="p.id"
				>
					<button
						type="button"
						class="project"
						:class="{active: p.id === targetProjectId}"
						@click="picked.projectId = p.id; panel = null; focusInput()"
					>
						{{ p.title }}
					</button>
				</li>
			</ul>
		</div>

		<div class="actions">
			<button
				type="button"
				class="btn ghost"
				@click="cancel"
			>
				{{ $t('common.cancel') }}
			</button>
			<button
				class="btn"
				:disabled="!parsed.title"
			>
				{{ $t('common.add') }}
			</button>
		</div>
	</form>

	<DatePickerDialog
		:open="dateOpen"
		:due="dueDate?.toISOString()"
		:repeatAfter="repeat?.repeat_after"
		:repeatMode="repeat?.repeat_mode"
		@close="dateOpen = false; focusInput()"
		@apply="applyDate"
	/>
</template>

<style scoped>
.quickadd { display: grid; gap: 0.6rem; border: 1px solid var(--border); border-radius: 12px; padding: 0.8rem; background: var(--bg); }
.field { border: 0; outline: 0; background: transparent; font-size: 1.05rem; width: 100%; }
.suggest { display: flex; flex-wrap: wrap; gap: 0.4rem; }
.option { border: 1px solid var(--border); background: var(--bg); border-radius: 999px; padding: 0.15rem 0.7rem; cursor: pointer; font-size: 0.85rem; }
.option:hover { background: var(--bg-hover); }
.chips { display: flex; gap: 0.4rem; overflow-x: auto; scrollbar-width: none; padding-bottom: 2px; }
.chip { flex: none; border: 1px solid var(--border); background: var(--bg); border-radius: 999px; padding: 0.25rem 0.75rem; cursor: pointer; font-size: 0.82rem; color: var(--text-muted); }
.chip.on { color: var(--text); border-color: var(--text-muted); }
.chip.open { background: var(--bg-hover); }
.chip.overdue { color: #d1453b; }
.chip.today { color: #058527; }
.chip.tomorrow { color: #eb8909; }
.panel { border: 1px solid var(--border); border-radius: 10px; padding: 0.6rem; background: var(--bg-sidebar); max-height: 40vh; overflow-y: auto; }
.prios { display: flex; gap: 0.5rem; }
.prio { border: 2px solid var(--prio); background: transparent; border-radius: 8px; padding: 0.3rem 0.9rem; cursor: pointer; font-weight: 600; color: var(--prio); }
.prio.active { background: var(--prio); color: #fff; }
.labels { display: flex; flex-wrap: wrap; gap: 0.4rem; align-items: center; }
.label-btn { background: none; border: 0; padding: 0; cursor: pointer; }
.new-label input { border: 1px solid var(--border); border-radius: 999px; padding: 0.15rem 0.7rem; background: var(--bg); font-size: 0.82rem; width: 9rem; }
.projects { list-style: none; margin: 0; padding: 0; display: grid; }
.project { width: 100%; text-align: left; background: none; border: 0; padding: 0.4rem 0.5rem; border-radius: 6px; cursor: pointer; }
.project:hover, .project.active { background: var(--bg-hover); }
.project.active { font-weight: 600; }
.actions { display: flex; justify-content: flex-end; gap: 0.5rem; }
.btn.ghost { background: var(--bg-hover); color: var(--text); }
</style>
