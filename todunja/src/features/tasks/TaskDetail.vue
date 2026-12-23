<script setup lang="ts">
import DOMPurify from 'dompurify'
import {computed, ref, watch} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import {useAddSubtask, useUnlinkSubtask} from '@/api/queries/subtasks'
import {parentOf, subtasksOf} from '@/domain/subtasks'
import {isShareView} from '@/api/session'
import {useLabels} from '@/api/queries/labels'
import {useProjects} from '@/api/queries/projects'
import {useProjectSections} from '@/api/queries/sections'
import {useAddLabel, useRemoveLabel, useTask} from '@/api/queries/tasks'
import {bucketIdOf} from '@/domain/sections'
import {useSectionActions} from '@/features/sections/useSectionActions'
import {htmlToPlain, isSimpleHtml, plainToHtml} from '@/domain/richtext'
import {toUiPriority, toVikunjaPriority, PRIORITY_COLORS, type UiPriority} from '@/domain/priority'
import {filterSuggestions} from '@/domain/suggest'
import LabelChip from '@/ui/LabelChip.vue'
import DatePickerDialog from '@/features/dates/DatePickerDialog.vue'
import type {DatePickerResult} from '@/features/dates/types'
import {formatDue} from '@/domain/dates'
import {describeRepeat, fromRepeatFields} from '@/domain/recurrence'
import Icon from '@/ui/Icon.vue'
import TaskComments from './TaskComments.vue'
import TaskReminders from './TaskReminders.vue'
import {useTaskActions} from './useTaskActions'

const props = defineProps<{taskId: number, readonly?: boolean}>()
const emit = defineEmits<{close: []}>()

const {data: task, isPending, isError} = useTask(() => props.taskId)
const {data: knownLabels} = useLabels()
const {data: projects} = useProjects()
const {setDone, remove, patch} = useTaskActions()
const addLabel = useAddLabel()
const removeLabel = useRemoveLabel()

// Guests of a share link get the essentials: no sections or reminders, and labels only to look at.
const guest = isShareView()

const dateOpen = ref(false)

const route = useRoute()
const router = useRouter()
const addSubtask = useAddSubtask()
const unlinkSubtask = useUnlinkSubtask()
const newSubtask = ref('')
const subtasks = computed(() => task.value ? subtasksOf(task.value) : [])
const parent = computed(() => task.value ? parentOf(task.value) : undefined)

function openTask(id: number | undefined) {
	if (id) {
		void router.push({query: {...route.query, task: String(id)}})
	}
}

function submitSubtask() {
	const title = newSubtask.value.trim()
	if (title && task.value) {
		addSubtask.mutate({parent: task.value, title})
	}
	newSubtask.value = ''
}

// Section (bucket of the project's Kanban view), if the project has any.
const {viewId, sections} = useProjectSections(() => task.value?.project_id)
const sectionActions = useSectionActions(() => ({projectId: task.value?.project_id ?? 0, viewId: viewId.value, sections: sections.value}))
const currentSection = computed(() => {
	const id = viewId.value && task.value ? bucketIdOf(task.value, viewId.value) : null
	return id ?? sections.value.find(s => s.isDefault)?.id
})
const title = ref('')
const description = ref('')
const newLabel = ref('')
const editable = computed(() => isSimpleHtml(task.value?.description))
const safeDescription = computed(() => DOMPurify.sanitize(task.value?.description ?? ''))
const projectTitle = computed(() => projects.value?.find(p => p.id === task.value?.project_id)?.title)

// Existing labels not yet on the task, narrowed by what is being typed.
const labelOptions = computed(() => filterSuggestions(
	knownLabels.value ?? [],
	newLabel.value,
	(task.value?.labels ?? []).map(l => l.title ?? ''),
	6,
))

// Re-seed the drafts only when another task is shown, so background refetches never eat typing.
watch(() => task.value?.id, () => {
	title.value = task.value?.title ?? ''
	description.value = htmlToPlain(task.value?.description)
}, {immediate: true})

const priority = computed(() => toUiPriority(task.value?.priority))
const due = computed(() => formatDue(task.value?.due_date))
const repeatText = computed(() => {
	const choice = fromRepeatFields(task.value?.repeat_after, task.value?.repeat_mode)
	return choice.kind === 'none' ? '' : describeRepeat(choice)
})

function applyDate(result: DatePickerResult) {
	if (task.value) {
		patch(task.value, {due_date: result.due, repeat_after: result.repeat_after, repeat_mode: result.repeat_mode})
	}
}
const PRIORITIES: UiPriority[] = [1, 2, 3, 4]

function saveTitle() {
	const next = title.value.trim()
	if (task.value && next && next !== task.value.title) {
		patch(task.value, {title: next})
	} else {
		title.value = task.value?.title ?? ''
	}
}

function saveDescription() {
	if (task.value && editable.value) {
		const html = plainToHtml(description.value)
		if (html !== (task.value.description ?? '')) {
			patch(task.value, {description: html})
		}
	}
}

function attachLabel(name: string) {
	const label = name.trim().replace(/^@/, '')
	if (label && task.value) {
		addLabel.mutate({taskId: task.value.id!, title: label, labels: [...(knownLabels.value ?? [])]})
	}
	newLabel.value = ''
}

function onDelete() {
	if (task.value) {
		remove(task.value)
		emit('close')
	}
}
</script>

<template>
	<aside
		class="detail"
		:aria-label="$t('detail.aria')"
	>
		<div class="grab" />
		<header>
			<span
				v-if="projectTitle"
				class="project"
			># {{ projectTitle }}</span>
			<button
				class="closer"
				:aria-label="$t('common.close')"
				@click="emit('close')"
			>
				✕
			</button>
		</header>

		<p
			v-if="isPending"
			class="muted"
		>
			{{ $t('common.loading') }}
		</p>
		<p
			v-else-if="isError || !task"
			class="muted"
		>
			{{ $t('detail.notFound') }}
		</p>
		<div
			v-else
			class="content"
			:inert="readonly"
		>
			<div class="row">
				<button
					class="check"
					role="checkbox"
					:aria-checked="!!task.done"
					:aria-label="$t('task.completed')"
					:style="{'--prio': PRIORITY_COLORS[priority]}"
					:class="{on: task.done}"
					@click="setDone(task, !task.done)"
				/>
				<input
					v-model="title"
					class="title"
					:aria-label="$t('detail.title')"
					@blur="saveTitle"
					@keydown.enter="($event.target as HTMLInputElement).blur()"
				>
			</div>

			<button
				v-if="parent"
				class="parent"
				@click="openTask(parent.id)"
			>
				<Icon name="subtasks" /> {{ $t('detail.parentOf', {title: parent.title}) }}
			</button>

			<section v-if="sections.length && !guest">
				<h3>{{ $t('detail.section') }}</h3>
				<select
					:value="currentSection"
					:aria-label="$t('detail.section')"
					@change="sectionActions.moveTask(task, Number(($event.target as HTMLSelectElement).value))"
				>
					<option
						v-for="s in sections"
						:key="s.id"
						:value="s.id"
					>
						{{ s.isDone ? $t('detail.sectionDone', {title: s.title}) : s.title }}
					</option>
				</select>
			</section>

			<section>
				<h3>{{ $t('detail.description') }}</h3>
				<textarea
					v-if="editable"
					v-model="description"
					rows="5"
					:placeholder="$t('detail.notes')"
					:aria-label="$t('detail.description')"
					@blur="saveDescription"
				/>
				<div
					v-else
					class="rich"
					v-html="safeDescription"
				/>
				<p
					v-if="!editable"
					class="muted"
				>
					{{ $t('detail.richNote') }}
				</p>
			</section>

			<section>
				<h3>
					{{ $t('detail.subtasks') }}<template v-if="subtasks.length">
						· {{ subtasks.filter(t => t.done).length }}/{{ subtasks.length }}
					</template>
				</h3>
				<ul
					v-if="subtasks.length"
					class="subs"
				>
					<li
						v-for="sub in subtasks"
						:key="sub.id"
						:class="{done: sub.done}"
					>
						<button
							class="check small"
							role="checkbox"
							:aria-checked="!!sub.done"
							:aria-label="sub.done ? $t('task.reopen') : $t('task.complete')"
							:style="{'--prio': PRIORITY_COLORS[toUiPriority(sub.priority)]}"
							:class="{on: sub.done}"
							@click="setDone(sub, !sub.done)"
						/>
						<button
							class="sub-title"
							@click="openTask(sub.id)"
						>
							{{ sub.title }}
						</button>
						<button
							class="unlink"
							:aria-label="$t('detail.unlink')"
							:title="$t('detail.unlink')"
							@click="unlinkSubtask.mutate({parentId: task.id!, childId: sub.id!})"
						>
							✕
						</button>
					</li>
				</ul>
				<form @submit.prevent="submitSubtask">
					<input
						v-model="newSubtask"
						:placeholder="$t('detail.addSubtask')"
						:aria-label="$t('detail.addSubtask')"
					>
				</form>
			</section>

			<section>
				<h3>{{ $t('detail.due') }}</h3>
				<button
					class="datebtn"
					:class="due?.bucket"
					@click="dateOpen = true"
				>
					<Icon name="today" />
					<span>{{ due?.text ?? $t('detail.noDate') }}</span>
					<span
						v-if="repeatText"
						class="repeat"
					><Icon name="repeat" /> {{ repeatText }}</span>
				</button>
			</section>

			<TaskReminders
				v-if="!guest"
				:task="task"
				@change="patch(task, {reminders: $event})"
			/>

			<section>
				<h3>{{ $t('detail.priority') }}</h3>
				<div class="prios">
					<button
						v-for="p in PRIORITIES"
						:key="p"
						class="prio"
						:class="{active: priority === p}"
						:style="{'--prio': PRIORITY_COLORS[p]}"
						@click="patch(task, {priority: toVikunjaPriority(p)})"
					>
						P{{ p }}
					</button>
				</div>
			</section>

			<section v-if="!guest || task.labels?.length">
				<h3>{{ $t('detail.labels') }}</h3>
				<div
					v-if="task.labels?.length"
					class="labels"
				>
					<LabelChip
						v-for="l in task.labels"
						:key="l.id"
						:label="l"
						:removable="!guest"
						@remove="removeLabel.mutate({taskId: task.id!, labelId: l.id!})"
					/>
				</div>
				<form
					v-if="!guest"
					@submit.prevent="attachLabel(newLabel)"
				>
					<input
						v-model="newLabel"
						:placeholder="$t('label.add')"
						:aria-label="$t('label.add')"
					>
				</form>
				<div
					v-if="!guest"
					class="options"
				>
					<button
						v-for="l in labelOptions"
						:key="l.id"
						type="button"
						class="option"
						@click="attachLabel(l.title!)"
					>
						<LabelChip :label="l" />
					</button>
				</div>
			</section>

			<TaskComments :taskId="task.id!" />

			<button
				class="danger"
				@click="onDelete"
			>
				{{ $t('detail.deleteTask') }}
			</button>
		</div>
		<DatePickerDialog
			:open="dateOpen"
			:due="task?.due_date"
			:repeatAfter="task?.repeat_after"
			:repeatMode="task?.repeat_mode"
			@close="dateOpen = false"
			@apply="applyDate"
		/>
	</aside>
</template>

<style scoped>
.detail { width: 380px; border-left: 1px solid var(--border); padding: 0.8rem 1.2rem 2rem; overflow-y: auto; background: var(--bg); }
.grab { display: none; }
header { display: flex; justify-content: space-between; align-items: center; min-height: 2rem; }
.project { color: var(--text-muted); font-size: 0.85rem; }
.closer { margin-left: auto; background: none; border: 0; cursor: pointer; color: var(--text-muted); font-size: 1rem; padding: 0.3rem; }
.content { display: grid; gap: 1.2rem; }
.row { display: flex; gap: 0.7rem; align-items: center; }
.title { flex: 1; font-size: 1.15rem; font-weight: 600; border: 1px solid transparent; border-radius: 6px; padding: 0.25rem 0.4rem; background: transparent; }
.title:hover, .title:focus { border-color: var(--border); }
.check { flex: none; width: 24px; height: 24px; border-radius: 50%; border: 2px solid var(--prio); background: color-mix(in srgb, var(--prio) 10%, transparent); cursor: pointer; padding: 0; }
.check.on { background: var(--prio); }
.check.small { width: 18px; height: 18px; }
.parent { justify-self: start; display: inline-flex; align-items: center; gap: 0.3rem; background: none; border: 0; padding: 0; color: var(--text-muted); font: inherit; font-size: 0.85rem; cursor: pointer; }
.parent:hover { color: var(--accent); }
.parent :deep(.icon) { width: 0.95rem; height: 0.95rem; }
.subs { list-style: none; margin: 0 0 0.5rem; padding: 0; }
.subs li { display: flex; align-items: center; gap: 0.6rem; padding: 0.3rem 0; border-bottom: 1px solid var(--border); }
.subs li.done .sub-title { text-decoration: line-through; color: var(--text-muted); }
.sub-title { flex: 1; min-width: 0; text-align: left; background: none; border: 0; padding: 0; font: inherit; color: var(--text); cursor: pointer; overflow-wrap: anywhere; }
.unlink { background: none; border: 0; cursor: pointer; color: var(--text-muted); padding: 0.3rem; font-size: 0.8rem; opacity: 0.6; }
h3 { margin: 0 0 0.4rem; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); }
.prios { display: flex; gap: 0.4rem; }
.prio { border: 2px solid var(--prio); background: transparent; border-radius: 6px; padding: 0.15rem 0.6rem; cursor: pointer; font-weight: 600; color: var(--prio); }
.prio.active { background: var(--prio); color: #fff; }
.labels, .options { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-bottom: 0.4rem; }
.options { margin: 0.4rem 0 0; }
.option { background: none; border: 0; padding: 0; cursor: pointer; }
select { border: 1px solid var(--border); border-radius: 6px; padding: 0.4rem 0.5rem; background: var(--bg); width: 100%; font: inherit; color: var(--text); }
input, textarea { border: 1px solid var(--border); border-radius: 6px; padding: 0.4rem 0.5rem; background: var(--bg); width: 100%; resize: vertical; }
.datebtn { display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; width: 100%; text-align: left; background: var(--bg); border: 1px solid var(--border); border-radius: 8px; padding: 0.5rem 0.7rem; cursor: pointer; color: var(--text); font: inherit; }
.datebtn:hover { background: var(--bg-hover); }
.datebtn.overdue { color: #d1453b; }
.datebtn.today { color: #058527; }
.datebtn.tomorrow { color: #eb8909; }
.datebtn :deep(.icon) { width: 1.1rem; height: 1.1rem; }
.repeat { margin-left: auto; color: var(--text-muted); font-size: 0.85rem; display: inline-flex; align-items: center; gap: 0.3rem; }
.muted { color: var(--text-muted); font-size: 0.85rem; }
.danger { justify-self: start; background: none; border: 0; color: var(--danger); cursor: pointer; padding: 0; }

/* Tablet: an overlay from the right instead of a third column. */
@media (max-width: 1099px) {
	.detail { position: fixed; top: 0; right: 0; bottom: 0; width: min(420px, 100%); z-index: 50; box-shadow: -8px 0 30px rgb(0 0 0 / 0.18); }
}

/* Phone: a bottom sheet. */
@media (max-width: 700px) {
	.detail {
		top: auto; left: 0; width: auto; max-height: 92dvh; border-left: 0; border-radius: 18px 18px 0 0;
		box-shadow: 0 -8px 30px rgb(0 0 0 / 0.22); padding-bottom: calc(2rem + env(safe-area-inset-bottom));
	}
	.grab { display: block; width: 2.6rem; height: 4px; border-radius: 2px; background: var(--border); margin: 0 auto 0.4rem; }
}
</style>
