<script setup lang="ts">
import {computed} from 'vue'
import type {Task} from '@/api/generated'
import {nestTasks} from '@/domain/subtasks'
import TaskItem from './TaskItem.vue'

const props = withDefaults(defineProps<{tasks: Task[], showProject?: boolean, showDue?: boolean, readonly?: boolean}>(), {
	showProject: true,
	showDue: true,
})

const nested = computed(() => nestTasks(props.tasks))
</script>

<template>
	<ul
		v-if="tasks.length"
		class="tasks"
	>
		<TaskItem
			v-for="{task, depth} in nested"
			:key="task.id"
			:task="task"
			:depth="depth"
			:showProject="showProject"
			:showDue="showDue"
			:readonly="readonly"
		/>
	</ul>
</template>

<style scoped>
.tasks { list-style: none; margin: 0; padding: 0; }
</style>
