<script setup lang="ts">
import {computed, inject} from 'vue'
import Icon from '@/ui/Icon.vue'
import {useCurrentUser} from '@/api/queries/user'
import type {ProjectNode} from '@/domain/projectTree'
import {useTaskCounts} from '@/api/queries/tasks'
import {cssColor} from '@/domain/colors'
import {openItemMenu} from '@/features/menus/itemMenus'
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
		<NavRow
			class="line"
			:to="{name: 'project', params: {id: node.project.id}}"
			icon="hash"
			:color="cssColor(node.project.hex_color)"
			:title="node.project.title ?? ''"
			:count="counts.projects.get(node.project.id!)"
			hasMenu
			@menu="openItemMenu($event, 'project', node.project)"
		>
			<Icon
				v-if="node.project.is_shared"
				name="users"
				class="shared"
				:title="$t('share.sharedProject')"
			/>
			<template
				v-if="node.children.length"
				#tools
			>
				<button
					class="fold"
					:class="{closed}"
					:aria-expanded="!closed"
					:aria-label="$t('project.toggleChildren', {title: node.project.title})"
					@click="toggleProject(node.project.id!)"
				>
					<Icon name="chevron" />
				</button>
			</template>
		</NavRow>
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
.shared { width: 14px; height: 14px; color: var(--text-muted); }
.fold { display: grid; padding: 0.25rem; border: 0; border-radius: 6px; background: none; color: var(--text-muted); cursor: pointer; }
.fold:hover { background: var(--bg-active); color: var(--text); }
.fold :deep(.icon) { width: 1.1rem; height: 1.1rem; rotate: 90deg; transition: rotate 0.15s; }
.fold.closed :deep(.icon) { rotate: 0deg; }
.nested { list-style: none; margin: 0; padding-left: 1.3rem; }
:global(.dragging-projects) .nested { min-height: 1.1rem; }
.pitem.drag-ghost { opacity: 0.4; }
.pitem.drag-chosen > .line { background: var(--bg-hover); border-radius: 6px; }
</style>
