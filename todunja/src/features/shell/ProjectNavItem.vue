<script setup lang="ts">
import {inject} from 'vue'
import Icon from '@/ui/Icon.vue'
import {useCurrentUser} from '@/api/queries/user'
import type {ProjectNode} from '@/domain/projectTree'
import {projectMoveKey} from './projectMoveKey'
import {vProjectDrop} from './projectDrop'

defineProps<{node: ProjectNode, draggable?: boolean}>()
const {data: user} = useCurrentUser()
const move = inject(projectMoveKey, undefined)
</script>

<template>
	<li
		class="pitem"
		:data-project-id="node.project.id"
		:data-locked="node.project.id === user?.settings?.default_project_id ? '' : undefined"
	>
		<RouterLink
			:to="{name: 'project', params: {id: node.project.id}}"
			class="item"
		>
			<span
				class="dot"
				:style="{background: node.project.hex_color ? `#${node.project.hex_color}` : 'var(--text-muted)'}"
			/>
			<span class="title">{{ node.project.title }}</span>
			<Icon
				v-if="node.project.is_shared"
				name="users"
				class="shared"
				:title="$t('share.sharedProject')"
			/>
		</RouterLink>
		<!-- Always there when draggable, so a project without children can still receive one. -->
		<ul
			v-if="draggable && move"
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
			v-else-if="node.children.length"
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
.item { display: flex; align-items: center; gap: 0.6rem; padding: 0.35rem 0.6rem; border-radius: 6px; color: inherit; text-decoration: none; }
.item:hover { background: var(--bg-hover); }
.item.router-link-active { background: var(--bg-active); font-weight: 600; }
.shared { width: 14px; height: 14px; margin-inline-start: auto; flex: none; color: var(--text-muted); }
.dot { width: 10px; height: 10px; border-radius: 50%; flex: none; }
.title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nested { list-style: none; margin: 0; padding-left: 1rem; }
:global(.dragging-projects) .nested { min-height: 1.1rem; }
.pitem.drag-ghost { opacity: 0.4; }
.pitem.drag-chosen > .item { background: var(--bg-hover); }
</style>
