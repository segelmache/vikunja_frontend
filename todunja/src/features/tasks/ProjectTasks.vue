<script setup lang="ts">
import {computed, ref} from 'vue'
import {useProjectTasks} from '@/api/queries/tasks'
import QuickAddForm from '@/features/quickadd/QuickAddForm.vue'
import TaskList from './TaskList.vue'

const props = defineProps<{projectId: number, title: string}>()

const {data: tasks, isPending} = useProjectTasks(() => props.projectId)
const adding = ref(false)
const open = computed(() => (tasks.value ?? []).filter(t => !t.done).length)
</script>

<template>
	<section>
		<h1>{{ title }} <small v-if="tasks">{{ open }}</small></h1>
		<p
			v-if="isPending"
			class="muted"
		>
			Lädt …
		</p>
		<TaskList
			v-else
			:tasks="tasks ?? []"
		/>
		<p
			v-if="!isPending && !tasks?.length && !adding"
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
	</section>
</template>

<style scoped>
h1 { margin: 0 0 1rem; font-size: 1.6rem; }
h1 small { font-size: 0.9rem; font-weight: 400; color: var(--text-muted); margin-left: 0.4rem; }
.muted, .empty { color: var(--text-muted); }
.empty { padding: 1.5rem 0; text-align: center; }
.add { margin-top: 0.6rem; background: none; border: 0; color: var(--text-muted); cursor: pointer; padding: 0.4rem; }
.add:hover { color: var(--accent); }
</style>
