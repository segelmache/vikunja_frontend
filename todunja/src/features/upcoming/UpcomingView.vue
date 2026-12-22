<script setup lang="ts">
import {computed, ref} from 'vue'
import {useUndatedTasks, useUpcomingTasks} from '@/api/queries/tasks'
import {addDays, parseDue, startOfDay} from '@/domain/dates'
import {countByDay, dayKey} from '@/domain/grouping'
import DayGroupedTasks from '@/features/tasks/DayGroupedTasks.vue'
import DaySection from '@/features/tasks/DaySection.vue'
import WeekStrip from './WeekStrip.vue'

const DAYS_SHOWN = 14

const {data: tasks, isPending} = useUpcomingTasks()
const {data: undated} = useUndatedTasks()
const today = startOfDay(new Date())
const selected = ref(today)
// Days without tasks are not listed, except one the user picked in the week strip.
const picked = ref(false)

function select(day: Date) {
	selected.value = day
	picked.value = true
}

const counts = computed(() => countByDay(tasks.value ?? []))
const ensured = computed(() => picked.value ? [selected.value] : [])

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
			@select="select"
		/>
		<p
			v-if="isPending"
			class="muted"
		>
			{{ $t('common.loading') }}
		</p>
		<template v-else>
			<DayGroupedTasks
				:tasks="visible"
				:ensureDays="ensured"
				showProject
			/>
			<DaySection
				v-if="undated?.length"
				:title="$t('upcoming.undated')"
				:tasks="undated"
				showProject
			/>
			<p
				v-if="!visible.length && !undated?.length && !picked"
				class="muted empty"
			>
				{{ $t('upcoming.empty') }}
			</p>
		</template>
	</section>
</template>

<style scoped>
h1 { margin: 0 0 1rem; font-size: 1.9rem; }
.muted { color: var(--text-muted); }
.empty { text-align: center; padding: 1.5rem 0; }
</style>
