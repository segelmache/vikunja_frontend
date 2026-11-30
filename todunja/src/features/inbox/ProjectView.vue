<script setup lang="ts">
import {computed, ref} from 'vue'
import {useRoute} from 'vue-router'
import {useProjects, useUpdateProject} from '@/api/queries/projects'
import ProjectDialog from '@/features/projects/ProjectDialog.vue'
import ProjectTasks from '@/features/tasks/ProjectTasks.vue'
import Icon from '@/ui/Icon.vue'

const route = useRoute()
const {data: projects} = useProjects()
const update = useUpdateProject()
const id = computed(() => Number(route.params.id))
const project = computed(() => projects.value?.find(p => p.id === id.value))
const editing = ref(false)
</script>

<template>
	<ProjectTasks
		:key="id"
		:projectId="id"
		:title="project?.title ?? '…'"
		:viewKey="`project:${id}`"
	>
		<template
			v-if="project"
			#actions
		>
			<button
				class="act"
				:class="{on: project.is_favorite}"
				:aria-pressed="!!project.is_favorite"
				:aria-label="project.is_favorite ? $t('project.unfavorite') : $t('project.favoriteAdd')"
				@click="update.mutate({project, changes: {is_favorite: !project.is_favorite}})"
			>
				<Icon name="star" />
			</button>
			<button
				class="act"
				:aria-label="$t('project.edit')"
				:title="$t('project.edit')"
				@click="editing = true"
			>
				<Icon name="edit" />
			</button>
			<ProjectDialog
				:open="editing"
				:project="project"
				@close="editing = false"
			/>
		</template>
	</ProjectTasks>
</template>

<style scoped>
.act { background: none; border: 0; cursor: pointer; color: var(--text-muted); padding: 0.4rem; border-radius: 8px; margin-top: 0.3rem; display: grid; }
.act:hover { background: var(--bg-hover); color: var(--text); }
.act.on { color: #e7b416; }
.act.on :deep(.icon) { fill: currentcolor; }
</style>
