<script setup lang="ts">
import {computed} from 'vue'
import type {Task} from '@/api/generated'
import {quickDate} from '@/domain/dates'
import {dayKey, dayTitle, groupByDay} from '@/domain/grouping'
import DaySection from './DaySection.vue'
import TaskList from './TaskList.vue'
import {useTaskActions} from './useTaskActions'

const props = defineProps<{
	tasks: Task[]
	// New tasks go here unless the text names a project.
	projectId?: number
	showProject?: boolean
	showUndated?: boolean
	// Days that are always shown, even without tasks (so they offer a "+").
	ensureDays?: Date[]
	// Orders tasks inside each section (defaults to date, priority, creation).
	sorter?: (tasks: Task[]) => Task[]
}>()

const {patch} = useTaskActions()

const groups = computed(() => groupByDay(props.tasks, new Date(), props.sorter))
const days = computed(() => {
	const byKey = new Map(groups.value.days.map(d => [d.key, d]))
	for (const date of props.ensureDays ?? []) {
		if (!byKey.has(dayKey(date))) {
			byKey.set(dayKey(date), {date, key: dayKey(date), tasks: []})
		}
	}
	return [...byKey.values()].sort((a, b) => a.date.getTime() - b.date.getTime())
})

function rescheduleOverdue() {
	const target = quickDate('today').toISOString()
	groups.value.overdue.forEach(t => patch(t, {due_date: target}))
}
</script>

<template>
	<div>
		<TaskList
			v-if="showUndated && groups.undated.length"
			class="undated"
			:tasks="groups.undated"
			:showProject="showProject"
		/>

		<DaySection
			v-if="groups.overdue.length"
			:title="$t('day.overdue')"
			:tasks="groups.overdue"
			:projectId="projectId"
			:showProject="showProject"
		>
			<template #action>
				<button
					class="reschedule"
					@click="rescheduleOverdue"
				>
					{{ $t('day.reschedule') }}
				</button>
			</template>
		</DaySection>

		<DaySection
			v-for="day in days"
			:key="day.key"
			:title="dayTitle(day.date)"
			:tasks="day.tasks"
			:date="day.date"
			:projectId="projectId"
			:showProject="showProject"
			:showDue="false"
			canAdd
		/>
	</div>
</template>

<style scoped>
.undated { margin-bottom: 1.6rem; }
.reschedule { background: none; border: 0; color: var(--accent); cursor: pointer; font-size: 0.85rem; }
</style>
