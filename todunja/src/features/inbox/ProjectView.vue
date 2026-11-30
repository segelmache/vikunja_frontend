<script setup lang="ts">
import {computed} from 'vue'
import {useRoute} from 'vue-router'
import {useProjects} from '@/api/queries/projects'
import ProjectTasks from '@/features/tasks/ProjectTasks.vue'

const route = useRoute()
const {data: projects} = useProjects()
const id = computed(() => Number(route.params.id))
const project = computed(() => projects.value?.find(p => p.id === id.value))
</script>

<template>
	<ProjectTasks
		:key="id"
		:projectId="id"
		:title="project?.title ?? '…'"
		:viewKey="`project:${id}`"
	/>
</template>
