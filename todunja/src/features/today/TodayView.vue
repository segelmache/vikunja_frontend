<script setup lang="ts">
import {computed} from 'vue'
import {useTodayTasks} from '@/api/queries/tasks'
import {startOfDay} from '@/domain/dates'
import DayGroupedTasks from '@/features/tasks/DayGroupedTasks.vue'

const {data: tasks, isPending} = useTodayTasks()
const open = computed(() => (tasks.value ?? []).filter(t => !t.done).length)
const today = [startOfDay(new Date())]
</script>

<template>
	<section>
		<h1>Heute</h1>
		<p
			v-if="tasks"
			class="count"
		>
			{{ open }} {{ open === 1 ? 'Aufgabe' : 'Aufgaben' }}
		</p>
		<p
			v-if="isPending"
			class="muted"
		>
			Lädt …
		</p>
		<DayGroupedTasks
			v-else
			:tasks="tasks ?? []"
			:ensureDays="today"
		/>
	</section>
</template>

<style scoped>
h1 { margin: 0; font-size: 1.9rem; }
.count { margin: 0 0 1.2rem; color: var(--text-muted); font-size: 0.85rem; }
.muted { color: var(--text-muted); }
</style>
