<script setup lang="ts">
import {ref} from 'vue'
import type {Task} from '@/api/generated'
import QuickAddForm from '@/features/quickadd/QuickAddForm.vue'
import Icon from '@/ui/Icon.vue'
import TaskList from './TaskList.vue'

defineProps<{
	title: string
	tasks: Task[]
	// Pre-fills the due date of tasks added from this section.
	date?: Date
	projectId?: number
	showProject?: boolean
	// Hide the due label when every task in the section shares the day.
	showDue?: boolean
	canAdd?: boolean
}>()

const adding = ref(false)
</script>

<template>
	<section class="day">
		<header>
			<h2>{{ title }}</h2>
			<slot name="action" />
			<button
				v-if="canAdd"
				class="plus"
				:aria-label="`Aufgabe hinzufügen: ${title}`"
				@click="adding = !adding"
			>
				<Icon name="plus" />
			</button>
		</header>
		<TaskList
			:tasks="tasks"
			:showProject="showProject"
			:showDue="showDue"
		/>
		<QuickAddForm
			v-if="adding"
			autofocus
			:defaultDue="date"
			:projectId="projectId"
			@cancel="adding = false"
		/>
	</section>
</template>

<style scoped>
.day { margin-bottom: 1.6rem; }
header { display: flex; align-items: center; gap: 0.8rem; border-bottom: 1px solid var(--border); padding-bottom: 0.35rem; margin-bottom: 0.2rem; }
h2 { margin: 0; flex: 1; font-size: 0.95rem; }
.plus { background: none; border: 0; cursor: pointer; color: var(--text-muted); padding: 0; display: grid; }
.plus:hover { color: var(--accent); }
</style>
