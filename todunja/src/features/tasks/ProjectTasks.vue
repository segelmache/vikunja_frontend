<script setup lang="ts">
import {computed, ref} from 'vue'
import {useProjectTasks} from '@/api/queries/tasks'
import QuickAddForm from '@/features/quickadd/QuickAddForm.vue'
import {startOfDay} from '@/domain/dates'
import DayGroupedTasks from './DayGroupedTasks.vue'
import TaskList from './TaskList.vue'

const props = defineProps<{projectId: number, title: string, groupByDay?: boolean}>()

const {data: tasks, isPending} = useProjectTasks(() => props.projectId)
const adding = ref(false)
const open = computed(() => (tasks.value ?? []).filter(t => !t.done).length)
const today = [startOfDay(new Date())]
</script>

<template>
	<section>
		<h1>{{ title }}</h1>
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
		<template v-else-if="groupByDay">
			<DayGroupedTasks
				:tasks="tasks ?? []"
				:projectId="projectId"
				:showProject="false"
				showUndated
				:ensureDays="today"
			/>
		</template>
		<template v-else>
			<TaskList
				:tasks="tasks ?? []"
				:showProject="false"
			/>
			<p
				v-if="!tasks?.length && !adding"
				class="empty"
			>
				Alles erledigt. Zeit für einen Kaffee ☕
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
	</section>
</template>

<style scoped>
h1 { margin: 0; font-size: 1.9rem; }
.count { margin: 0 0 1.2rem; color: var(--text-muted); font-size: 0.85rem; }
.muted, .empty { color: var(--text-muted); }
.empty { padding: 1.5rem 0; text-align: center; }
.add { margin-top: 0.6rem; background: none; border: 0; color: var(--text-muted); cursor: pointer; padding: 0.4rem; }
.add:hover { color: var(--accent); }
</style>
