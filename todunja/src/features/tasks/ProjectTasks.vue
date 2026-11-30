<script setup lang="ts">
import {ref} from 'vue'
import {useProjectTasks} from '@/api/queries/tasks'
import QuickAddForm from '@/features/quickadd/QuickAddForm.vue'
import {startOfDay} from '@/domain/dates'
import TaskSections from '@/features/view/TaskSections.vue'
import {useViewOptions} from '@/api/queries/viewOptions'
import {useTaskView} from '@/features/view/useTaskView'
import ViewHeader from '@/features/view/ViewHeader.vue'
import DayGroupedTasks from './DayGroupedTasks.vue'
import TaskList from './TaskList.vue'

const props = defineProps<{
	projectId: number
	title: string
	// Where this view's display options are stored: "inbox" or "project:<id>".
	viewKey: string
}>()

const adding = ref(false)
const today = [startOfDay(new Date())]

const {options} = useViewOptions(() => props.viewKey)
const {data: tasks, isPending} = useProjectTasks(() => props.projectId, () => options.value.showCompleted)
const {visible, sections, openCount, sorter} = useTaskView(() => tasks.value, options)
</script>

<template>
	<section>
		<ViewHeader
			:title="title"
			:viewKey="viewKey"
			:count="tasks ? openCount : undefined"
		/>
		<p
			v-if="isPending"
			class="muted"
		>
			Lädt …
		</p>
		<template v-else>
			<DayGroupedTasks
				v-if="options.groupBy === 'date'"
				:tasks="visible"
				:projectId="projectId"
				:showProject="false"
				:sorter="sorter"
				showUndated
				:ensureDays="today"
			/>
			<template v-else>
				<TaskList
					v-if="options.groupBy === 'none'"
					:tasks="visible"
					:showProject="false"
				/>
				<TaskSections
					v-else
					:sections="sections"
					:showProject="options.groupBy !== 'project'"
				/>
				<p
					v-if="!visible.length && !adding"
					class="empty"
				>
					{{ tasks?.length ? 'Keine Aufgaben passen zu den Filtern.' : 'Alles erledigt. Zeit für einen Kaffee ☕' }}
				</p>
				<QuickAddForm
					v-if="adding"
					autofocus
					:projectId="projectId"
					@cancel="adding = false"
				/>
				<button
					v-else
					class="add"
					@click="adding = true"
				>
					+ Aufgabe hinzufügen
				</button>
			</template>
		</template>
	</section>
</template>

<style scoped>
.muted, .empty { color: var(--text-muted); }
.empty { padding: 1.5rem 0; text-align: center; }
.add { margin-top: 0.6rem; background: none; border: 0; color: var(--text-muted); cursor: pointer; padding: 0.4rem; }
.add:hover { color: var(--accent); }
</style>
