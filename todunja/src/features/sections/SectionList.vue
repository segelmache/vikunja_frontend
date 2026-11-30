<script setup lang="ts">
import type {Task} from '@/api/generated'
import TaskItem from '@/features/tasks/TaskItem.vue'
import {vTaskDrop} from './taskDrop'

withDefaults(defineProps<{tasks: Task[], sectionId: number, showProject?: boolean}>(), {showProject: false})
const emit = defineEmits<{drop: [taskId: number, sectionId: number]}>()
</script>

<template>
	<!-- Always rendered, even when empty, so an empty section is still a place to drop a task. -->
	<ul
		v-task-drop="(taskId: number, sectionId: number) => emit('drop', taskId, sectionId)"
		class="list"
		:data-section-id="sectionId"
	>
		<TaskItem
			v-for="task in tasks"
			:key="task.id"
			:task="task"
			:showProject="showProject"
		/>
	</ul>
</template>

<style scoped>
.list { list-style: none; margin: 0; padding: 0; min-height: 2.2rem; }
.list :deep(.drag-ghost) { opacity: 0.4; }
.list :deep(.drag-chosen) { background: var(--bg-hover); }
</style>
