<script setup lang="ts">
import DOMPurify from 'dompurify'
import {computed, ref, watch} from 'vue'
import {useLabels} from '@/api/queries/labels'
import {useAddLabel, useRemoveLabel, useTask} from '@/api/queries/tasks'
import {htmlToPlain, isSimpleHtml, plainToHtml} from '@/domain/richtext'
import {toUiPriority, toVikunjaPriority, PRIORITY_COLORS, type UiPriority} from '@/domain/priority'
import DueEditor from './DueEditor.vue'
import {useTaskActions} from './useTaskActions'

const props = defineProps<{taskId: number}>()
const emit = defineEmits<{close: []}>()

const {data: task, isPending, isError} = useTask(() => props.taskId)
const {data: knownLabels} = useLabels()
const {setDone, remove, patch} = useTaskActions()
const addLabel = useAddLabel()
const removeLabel = useRemoveLabel()

const title = ref('')
const description = ref('')
const newLabel = ref('')
const editable = computed(() => isSimpleHtml(task.value?.description))
const safeDescription = computed(() => DOMPurify.sanitize(task.value?.description ?? ''))

// Re-seed the drafts only when another task is shown, so background refetches never eat typing.
watch(() => task.value?.id, () => {
	title.value = task.value?.title ?? ''
	description.value = htmlToPlain(task.value?.description)
}, {immediate: true})

const priority = computed(() => toUiPriority(task.value?.priority))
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

function submitLabel() {
	const label = newLabel.value.trim().replace(/^@/, '')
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
		aria-label="Aufgabendetails"
	>
		<header>
			<button
				class="icon"
				aria-label="Schließen"
				@click="emit('close')"
			>
				✕
			</button>
		</header>

		<p
			v-if="isPending"
			class="muted"
		>
			Lädt …
		</p>
		<p
			v-else-if="isError || !task"
			class="muted"
		>
			Aufgabe nicht gefunden.
		</p>
		<div
			v-else
			class="content"
		>
			<div class="row">
				<button
					class="check"
					role="checkbox"
					:aria-checked="!!task.done"
					aria-label="Erledigt"
					:style="{'--prio': PRIORITY_COLORS[priority]}"
					:class="{on: task.done}"
					@click="setDone(task, !task.done)"
				/>
				<input
					v-model="title"
					class="title"
					aria-label="Titel"
					@blur="saveTitle"
					@keydown.enter="($event.target as HTMLInputElement).blur()"
				>
			</div>

			<section>
				<h3>Fälligkeit</h3>
				<DueEditor
					:modelValue="task.due_date"
					@update:modelValue="patch(task, {due_date: $event})"
				/>
			</section>

			<section>
				<h3>Priorität</h3>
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

			<section>
				<h3>Labels</h3>
				<div class="labels">
					<span
						v-for="l in task.labels"
						:key="l.id"
						class="label"
					>
						@{{ l.title }}
						<button
							:aria-label="`${l.title} entfernen`"
							@click="removeLabel.mutate({taskId: task.id!, labelId: l.id!})"
						>×</button>
					</span>
				</div>
				<form @submit.prevent="submitLabel">
					<input
						v-model="newLabel"
						list="known-labels"
						placeholder="Label hinzufügen"
						aria-label="Label hinzufügen"
					>
					<datalist id="known-labels">
						<option
							v-for="l in knownLabels"
							:key="l.id"
							:value="l.title"
						/>
					</datalist>
				</form>
			</section>

			<section>
				<h3>Beschreibung</h3>
				<textarea
					v-if="editable"
					v-model="description"
					rows="6"
					placeholder="Notizen …"
					aria-label="Beschreibung"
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
					Formatierter Text wird in dieser Version nur angezeigt.
				</p>
			</section>

			<button
				class="danger"
				@click="onDelete"
			>
				Aufgabe löschen
			</button>
		</div>
	</aside>
</template>

<style scoped>
.detail { width: 380px; border-left: 1px solid var(--border); padding: 0.8rem 1.2rem 2rem; overflow-y: auto; background: var(--bg); }
header { display: flex; justify-content: flex-end; }
.icon { background: none; border: 0; cursor: pointer; color: var(--text-muted); font-size: 1rem; }
.content { display: grid; gap: 1.2rem; }
.row { display: flex; gap: 0.7rem; align-items: center; }
.title { flex: 1; font-size: 1.15rem; font-weight: 600; border: 1px solid transparent; border-radius: 6px; padding: 0.25rem 0.4rem; background: transparent; }
.title:hover, .title:focus { border-color: var(--border); }
.check { flex: none; width: 22px; height: 22px; border-radius: 50%; border: 2px solid var(--prio); background: color-mix(in srgb, var(--prio) 10%, transparent); cursor: pointer; padding: 0; }
.check.on { background: var(--prio); }
h3 { margin: 0 0 0.4rem; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); }
.prios { display: flex; gap: 0.4rem; }
.prio { border: 2px solid var(--prio); background: transparent; border-radius: 6px; padding: 0.15rem 0.6rem; cursor: pointer; font-weight: 600; color: var(--prio); }
.prio.active { background: var(--prio); color: #fff; }
.labels { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-bottom: 0.4rem; }
.label { background: var(--bg-hover); border-radius: 999px; padding: 0.1rem 0.2rem 0.1rem 0.6rem; font-size: 0.82rem; }
.label button { border: 0; background: none; cursor: pointer; color: var(--text-muted); }
input, textarea { border: 1px solid var(--border); border-radius: 6px; padding: 0.4rem 0.5rem; background: var(--bg); width: 100%; resize: vertical; }
.muted { color: var(--text-muted); font-size: 0.85rem; }
.danger { justify-self: start; background: none; border: 0; color: var(--danger); cursor: pointer; padding: 0; }
@media (max-width: 800px) {
	.detail { position: fixed; inset: 0; width: auto; z-index: 50; }
}
</style>
