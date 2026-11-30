<script setup lang="ts">
import type {Task} from '@/api/generated'
import TaskItem from './TaskItem.vue'

defineProps<{tasks: Task[]}>()
</script>

<template>
	<ul
		v-if="tasks.length"
		class="tasks"
	>
		<TaskItem
			v-for="task in tasks"
			:key="task.id"
			:task="task"
		/>
	</ul>
</template>

<style scoped>
.tasks { list-style: none; margin: 0; padding: 0; }
</style>
