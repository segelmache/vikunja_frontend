<script setup lang="ts">
import {computed, provide, ref} from 'vue'
import {reorderKey, useReorderTask} from '@/api/queries/order'
import {useProjectSections} from '@/api/queries/sections'
import {useProjectTasks} from '@/api/queries/tasks'
import QuickAddForm from '@/features/quickadd/QuickAddForm.vue'
import {startOfDay} from '@/domain/dates'
import SectionList from '@/features/sections/SectionList.vue'
import BoardView from '@/features/sections/BoardView.vue'
import SectionedTasks from '@/features/sections/SectionedTasks.vue'
import TaskSections from '@/features/view/TaskSections.vue'
import {useViewOptions} from '@/api/queries/viewOptions'
import {useTaskView} from '@/features/view/useTaskView'
import ViewHeader from '@/features/view/ViewHeader.vue'
import DayGroupedTasks from './DayGroupedTasks.vue'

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

// Sections are the buckets of the project's Kanban view; without them lists are flat and there is no board.
const {viewId, sections: projectSections, isPending: sectionsPending} = useProjectSections(() => props.projectId)
const hasSections = computed(() => !!viewId.value && projectSections.value.length > 0)
const board = computed(() => options.value.layout === 'board' && hasSections.value)
const grouping = computed(() => options.value.groupBy === 'section' && !hasSections.value ? 'none' : options.value.groupBy)

// Dragging within a list only makes sense while the order is the one set by hand (not on the board).
const reorder = useReorderTask(() => props.projectId, () => tasks.value)
const manual = computed(() => options.value.sortBy === 'manual')
provide(reorderKey, computed(() => manual.value ? reorder : undefined))
const loading = computed(() => isPending.value || sectionsPending.value)
</script>

<template>
	<section :style="board ? {maxWidth: 'none'} : undefined">
		<ViewHeader
			:title="title"
			:viewKey="viewKey"
			:count="tasks ? openCount : undefined"
			:hasSections="hasSections"
		>
			<template #actions>
				<slot name="actions" />
			</template>
		</ViewHeader>
		<p
			v-if="loading"
			class="muted"
		>
			Lädt …
		</p>
		<BoardView
			v-else-if="board && viewId"
			:projectId="projectId"
			:viewId="viewId"
			:sections="projectSections"
			:tasks="visible"
			:showCompleted="options.showCompleted"
		/>
		<template v-else>
			<DayGroupedTasks
				v-if="grouping === 'date'"
				:tasks="visible"
				:projectId="projectId"
				:showProject="false"
				:sorter="sorter"
				showUndated
				:ensureDays="today"
			/>
			<SectionedTasks
				v-else-if="grouping === 'section' && viewId"
				:projectId="projectId"
				:viewId="viewId"
				:sections="projectSections"
				:tasks="visible"
			/>
			<template v-else>
				<SectionList
					v-if="grouping === 'none'"
					:tasks="visible"
					:sectionId="0"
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
