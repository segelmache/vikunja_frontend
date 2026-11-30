<script setup lang="ts">
import {computed, inject} from 'vue'
import type {Task} from '@/api/generated'
import {reorderKey} from '@/api/queries/order'
import {nestTasks} from '@/domain/subtasks'
import TaskItem from '@/features/tasks/TaskItem.vue'
import {vTaskDrop} from './taskDrop'

const props = withDefaults(defineProps<{tasks: Task[], sectionId: number, showProject?: boolean, flat?: boolean}>(), {showProject: false})
const emit = defineEmits<{drop: [taskId: number, sectionId: number]}>()

// Present while the view is sorted by hand; then tasks can be dragged within the list too.
const injected = inject(reorderKey, undefined)
const reorder = computed(() => props.flat ? undefined : injected?.value)

// Board cards are not indented; they only show the progress.
const items = computed(() => props.flat ? props.tasks.map(task => ({task, depth: 0})) : nestTasks(props.tasks))
</script>

<template>
	<!-- Always rendered, even when empty, so an empty section is still a place to drop a task. -->
	<ul
		v-task-drop="{drop: (taskId: number, sectionId: number) => emit('drop', taskId, sectionId), reorder: reorder}"
		class="list"
		:data-section-id="sectionId"
	>
		<TaskItem
			v-for="{task, depth} in items"
			:key="task.id"
			:task="task"
			:depth="depth"
			:showProject="showProject"
		/>
	</ul>
</template>

<style scoped>
.list { list-style: none; margin: 0; padding: 0; min-height: 2.2rem; }
.list :deep(.drag-ghost) { opacity: 0.4; }
.list :deep(.drag-chosen) { background: var(--bg-hover); }
</style>
