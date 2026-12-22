<script setup lang="ts">
import {computed, provide, ref} from 'vue'
import {useProjects, useUpdateProject} from '@/api/queries/projects'
import {useCurrentUser} from '@/api/queries/user'
import {planProjectMove} from '@/domain/projectMove'
import {buildProjectTree} from '@/domain/projectTree'
import ProjectDialog from '@/features/projects/ProjectDialog.vue'
import Icon from '@/ui/Icon.vue'
import {vProjectDrop, type ProjectMove} from './projectDrop'
import {projectMoveKey} from './projectMoveKey'
import ProjectNavItem from './ProjectNavItem.vue'

const {data: projects, isPending} = useProjects()

const {data: user} = useCurrentUser()
// The Inbox has its own entry at the top; it is not listed again among the projects.
const tree = computed(() => buildProjectTree((projects.value ?? []).filter(p => !p.is_archived && p.id !== user.value?.settings?.default_project_id)))
const update = useUpdateProject()

// Dragging a project reorders it and, dropped into another project's list, makes it a child.
const move: ProjectMove = (projectId, parentId, orderedIds) => {
	const list = projects.value ?? []
	const project = list.find(p => p.id === projectId)
	const plan = project && planProjectMove(list, projectId, parentId, orderedIds)
	if (project && plan) {
		update.mutate({project, changes: {parent_project_id: plan.parent, position: plan.position}})
	}
}
provide(projectMoveKey, move)

const creating = ref(false)
</script>

<template>
	<div>
		<div class="heading">
			<RouterLink
				:to="{name: 'projects'}"
				class="all"
			>
				{{ $t('project.mine') }}
			</RouterLink>
			<button
				class="add"
				:aria-label="$t('project.add')"
				:title="$t('project.add')"
				@click="creating = true"
			>
				<Icon name="plus" />
			</button>
		</div>
		<p
			v-if="isPending"
			class="muted"
		>
			{{ $t('common.loading') }}
		</p>
		<ul
			v-else
			v-project-drop="move"
			class="list"
			data-parent-id="0"
		>
			<ProjectNavItem
				v-for="node in tree"
				:key="node.project.id"
				:node="node"
				draggable
			/>
		</ul>
		<ProjectDialog
			:open="creating"
			@close="creating = false"
		/>
	</div>
</template>

<style scoped>
.heading { display: flex; align-items: center; margin: 1.2rem 0 0.2rem; border-radius: 6px; }
.heading:hover { background: var(--bg-hover); }
.heading:has(.router-link-exact-active) { background: var(--bg-active); }
.all { flex: 1; padding: 0.35rem 0.6rem; font-size: 0.88rem; font-weight: 600; color: var(--text-muted); text-decoration: none; }
.all.router-link-exact-active { color: var(--text); }
.add { background: none; border: 0; cursor: pointer; color: var(--text-muted); padding: 0.3rem; margin-right: 0.3rem; border-radius: 6px; display: grid; }
.add:hover { background: var(--bg-active); color: var(--text); }
.add :deep(.icon) { width: 1rem; height: 1rem; }
.list { list-style: none; margin: 0; padding: 0; }
.muted { color: var(--text-muted); padding: 0 0.6rem; }
</style>
