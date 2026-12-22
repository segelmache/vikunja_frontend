<script setup lang="ts">
import {useTodayTasks} from '@/api/queries/tasks'
import {startOfDay} from '@/domain/dates'
import DayGroupedTasks from '@/features/tasks/DayGroupedTasks.vue'
import TaskList from '@/features/tasks/TaskList.vue'
import TaskSections from '@/features/view/TaskSections.vue'
import {useViewOptions} from '@/api/queries/viewOptions'
import {useTaskView} from '@/features/view/useTaskView'
import ViewHeader from '@/features/view/ViewHeader.vue'

const VIEW_KEY = 'today'
const today = [startOfDay(new Date())]

const {options} = useViewOptions(() => VIEW_KEY)
const {data: tasks, isPending} = useTodayTasks(() => options.value.showCompleted)
const {visible, sections, openCount, sorter} = useTaskView(() => tasks.value, options)
</script>

<template>
	<section>
		<ViewHeader
			:title="$t('nav.today')"
			:viewKey="VIEW_KEY"
			:count="tasks ? openCount : undefined"
		/>
		<p
			v-if="isPending"
			class="muted"
		>
			{{ $t('common.loading') }}
		</p>
		<DayGroupedTasks
			v-else-if="options.groupBy === 'date'"
			:tasks="visible"
			:sorter="sorter"
			:ensureDays="today"
			showProject
		/>
		<template v-else>
			<TaskList
				v-if="options.groupBy === 'none'"
				:tasks="visible"
			/>
			<TaskSections
				v-else
				:sections="sections"
				:showProject="options.groupBy !== 'project'"
			/>
			<p
				v-if="!visible.length"
				class="muted empty"
			>
				{{ $t('today.empty') }}
			</p>
		</template>
	</section>
</template>

<style scoped>
.muted { color: var(--text-muted); }
.empty { text-align: center; padding: 1.5rem 0; }
</style>
