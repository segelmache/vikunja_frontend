<script setup lang="ts">
import {computed} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import type {Task} from '@/api/generated'
import {formatDue} from '@/domain/dates'
import {PRIORITY_COLORS, toUiPriority} from '@/domain/priority'
import {useTaskActions} from './useTaskActions'

const props = defineProps<{task: Task}>()

const route = useRoute()
const router = useRouter()
const {setDone} = useTaskActions()

const due = computed(() => formatDue(props.task.due_date))
const color = computed(() => PRIORITY_COLORS[toUiPriority(props.task.priority)])

function open() {
	void router.push({query: {...route.query, task: String(props.task.id)}})
}
</script>

<template>
	<li
		class="task"
		:class="{done: task.done, selected: String(task.id) === route.query.task}"
	>
		<button
			class="check"
			role="checkbox"
			:aria-checked="!!task.done"
			:aria-label="task.done ? 'Wieder öffnen' : 'Erledigen'"
			:style="{'--prio': color}"
			@click="setDone(task, !task.done)"
		/>
		<div
			class="body"
			role="button"
			tabindex="0"
			@click="open"
			@keydown.enter="open"
		>
			<span class="title">{{ task.title }}</span>
			<span
				v-if="due || task.labels?.length"
				class="meta"
			>
				<span
					v-if="due"
					class="due"
					:class="due.bucket"
				>{{ due.text }}</span>
				<span
					v-for="label in task.labels"
					:key="label.id"
					class="label"
				>{{ label.title }}</span>
			</span>
		</div>
	</li>
</template>

<style scoped>
.task { display: flex; gap: 0.7rem; padding: 0.55rem 0.4rem; border-bottom: 1px solid var(--border); align-items: flex-start; }
.task.selected { background: var(--bg-hover); }
.check {
	flex: none; width: 20px; height: 20px; margin-top: 2px; border-radius: 50%; cursor: pointer;
	border: 2px solid var(--prio); background: color-mix(in srgb, var(--prio) 10%, transparent); padding: 0; position: relative;
}
.check:hover { background: color-mix(in srgb, var(--prio) 30%, transparent); }
.task.done .check { background: var(--prio); }
.task.done .check::after { content: '✓'; position: absolute; inset: 0; color: #fff; font-size: 12px; line-height: 16px; text-align: center; }
.body { flex: 1; min-width: 0; cursor: pointer; display: grid; gap: 0.15rem; }
.title { overflow-wrap: anywhere; }
.task.done .title { text-decoration: line-through; color: var(--text-muted); }
.meta { display: flex; flex-wrap: wrap; gap: 0.5rem; font-size: 0.78rem; color: var(--text-muted); }
.due.overdue { color: #d1453b; }
.due.today { color: #058527; }
.due.tomorrow { color: #eb8909; }
.label::before { content: '@'; opacity: 0.6; }
</style>
