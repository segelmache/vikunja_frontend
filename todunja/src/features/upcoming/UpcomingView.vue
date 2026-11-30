<script setup lang="ts">
import {computed, ref} from 'vue'
import {useUpcomingTasks} from '@/api/queries/tasks'
import {addDays, parseDue, startOfDay} from '@/domain/dates'
import {countByDay, dayKey} from '@/domain/grouping'
import DayGroupedTasks from '@/features/tasks/DayGroupedTasks.vue'
import WeekStrip from './WeekStrip.vue'

const DAYS_SHOWN = 14

const {data: tasks, isPending} = useUpcomingTasks()
const today = startOfDay(new Date())
const selected = ref(today)

const counts = computed(() => countByDay(tasks.value ?? []))
const days = computed(() => Array.from({length: DAYS_SHOWN}, (_, i) => addDays(selected.value, i)))

// Overdue tasks only belong to the view that starts today.
const visible = computed(() => (tasks.value ?? []).filter(task => {
	const due = parseDue(task.due_date)
	if (!due) {
		return false
	}
	if (due < today) {
		return dayKey(selected.value) === dayKey(today)
	}
	return due >= selected.value && due < addDays(selected.value, DAYS_SHOWN)
}))
</script>

<template>
	<section>
		<h1>{{ $t('nav.upcoming') }}</h1>
		<WeekStrip
			:selected="selected"
			:counts="counts"
			@select="selected = $event"
		/>
		<p
			v-if="isPending"
			class="muted"
		>
			{{ $t('common.loading') }}
		</p>
		<DayGroupedTasks
			v-else
			:tasks="visible"
			:ensureDays="days"
		/>
	</section>
</template>

<style scoped>
h1 { margin: 0 0 1rem; font-size: 1.9rem; }
.muted { color: var(--text-muted); }
</style>
