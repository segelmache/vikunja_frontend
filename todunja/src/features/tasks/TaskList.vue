<script setup lang="ts">
import type {Task} from '@/api/generated'
import TaskItem from './TaskItem.vue'

withDefaults(defineProps<{tasks: Task[], showProject?: boolean, showDue?: boolean}>(), {
	showProject: true,
	showDue: true,
})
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
			:showProject="showProject"
			:showDue="showDue"
		/>
	</ul>
</template>

<style scoped>
.tasks { list-style: none; margin: 0; padding: 0; }
</style>
