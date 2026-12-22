<script setup lang="ts">
import {computed, inject} from 'vue'
import Icon from '@/ui/Icon.vue'
import {useCurrentUser} from '@/api/queries/user'
import type {ProjectNode} from '@/domain/projectTree'
import {useTaskCounts} from '@/api/queries/tasks'
import {cssColor} from '@/domain/colors'
import NavRow from './NavRow.vue'
import {collapsedProjects, toggleProject} from './state'
import {projectMoveKey} from './projectMoveKey'
import {vProjectDrop} from './projectDrop'

const props = defineProps<{node: ProjectNode, draggable?: boolean}>()
const {data: user} = useCurrentUser()
const counts = useTaskCounts()
const closed = computed(() => props.node.children.length > 0 && collapsedProjects.value.includes(props.node.project.id ?? 0))
const move = inject(projectMoveKey, undefined)
</script>

<template>
	<li
		class="pitem"
		:data-project-id="node.project.id"
		:data-locked="node.project.id === user?.settings?.default_project_id ? '' : undefined"
	>
		<div class="line">
			<NavRow
				:to="{name: 'project', params: {id: node.project.id}}"
				icon="hash"
				:color="cssColor(node.project.hex_color)"
				:title="node.project.title ?? ''"
				:count="counts.projects.get(node.project.id!)"
			>
				<Icon
					v-if="node.project.is_shared"
					name="users"
					class="shared"
					:title="$t('share.sharedProject')"
				/>
			</NavRow>
			<button
				v-if="node.children.length"
				class="fold"
				:class="{closed}"
				:aria-expanded="!closed"
				:aria-label="$t('project.toggleChildren', {title: node.project.title})"
				@click="toggleProject(node.project.id!)"
			>
				<Icon name="chevron" />
			</button>
		</div>
		<!-- Always there when draggable, so a project without children can still receive one. -->
		<ul
			v-if="draggable && move"
			v-show="!closed"
			v-project-drop="move"
			class="nested"
			:data-parent-id="node.project.id"
		>
			<ProjectNavItem
				v-for="child in node.children"
				:key="child.project.id"
				:node="child"
				draggable
			/>
		</ul>
		<ul
			v-else-if="node.children.length && !closed"
			class="nested"
		>
			<ProjectNavItem
				v-for="child in node.children"
				:key="child.project.id"
				:node="child"
			/>
		</ul>
	</li>
</template>

<style scoped>
.line { position: relative; }
.shared { width: 14px; height: 14px; color: var(--text-muted); }
/* On devices with a pointer the arrow takes the place of the count while hovering. */
.fold { position: absolute; top: 50%; right: 0.25rem; translate: 0 -50%; display: grid; padding: 0.25rem; border: 0; border-radius: 6px; background: var(--bg-hover); color: var(--text-muted); cursor: pointer; opacity: 0; }
.fold :deep(.icon) { width: 1rem; height: 1rem; rotate: 90deg; transition: rotate 0.15s; }
.fold.closed :deep(.icon) { rotate: 0deg; }
.line:hover .fold, .fold:focus-visible { opacity: 1; }
@media (hover: none) {
	.line:has(.fold) :deep(.row) { padding-right: 2.2rem; }
	.fold { opacity: 1; background: none; }
}
.nested { list-style: none; margin: 0; padding-left: 1.3rem; }
:global(.dragging-projects) .nested { min-height: 1.1rem; }
.pitem.drag-ghost { opacity: 0.4; }
.pitem.drag-chosen > .line { background: var(--bg-hover); border-radius: 6px; }
</style>
