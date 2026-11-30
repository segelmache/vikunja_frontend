<script setup lang="ts">
import {computed} from 'vue'
import {useTodayTasks} from '@/api/queries/tasks'
import {dueBucket, quickDate} from '@/domain/dates'
import QuickAddForm from '@/features/quickadd/QuickAddForm.vue'
import TaskList from '@/features/tasks/TaskList.vue'
import {useTaskActions} from '@/features/tasks/useTaskActions'

const {data: tasks, isPending} = useTodayTasks()
const {patch} = useTaskActions()

const overdue = computed(() => (tasks.value ?? []).filter(t => dueBucket(t.due_date) === 'overdue'))
const today = computed(() => (tasks.value ?? []).filter(t => dueBucket(t.due_date) !== 'overdue'))

function rescheduleOverdue() {
	const target = quickDate('today').toISOString()
	overdue.value.forEach(t => patch(t, {due_date: target}))
}
</script>

<template>
	<section>
		<h1>Heute</h1>
		<p
			v-if="isPending"
			class="muted"
		>
			Lädt …
		</p>
		<template v-else>
			<div
				v-if="overdue.length"
				class="group"
			>
				<div class="head">
					<h2>Überfällig</h2>
					<button
						class="link"
						@click="rescheduleOverdue"
					>
						Auf heute verschieben
					</button>
				</div>
				<TaskList :tasks="overdue" />
			</div>
			<div class="group">
				<h2 v-if="overdue.length">
					Heute
				</h2>
				<TaskList :tasks="today" />
			</div>
			<p
				v-if="!tasks?.length"
				class="empty"
			>
				Nichts fällig. Genieß den Tag ☀️
			</p>
		</template>
		<QuickAddForm
			:defaultDue="quickDate('today')"
			placeholder="Aufgabe für heute hinzufügen"
		/>
	</section>
</template>

<style scoped>
h1 { margin: 0 0 1rem; font-size: 1.6rem; }
h2 { margin: 0; font-size: 0.95rem; }
.head { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1px solid var(--border); padding-bottom: 0.3rem; }
.group { margin-bottom: 1.4rem; }
.link { background: none; border: 0; color: var(--accent); cursor: pointer; font-size: 0.82rem; }
.muted, .empty { color: var(--text-muted); }
.empty { padding: 1.5rem 0; text-align: center; }
</style>
