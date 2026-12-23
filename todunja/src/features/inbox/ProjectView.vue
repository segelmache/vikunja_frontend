<script setup lang="ts">
import {computed} from 'vue'
import {useRoute} from 'vue-router'
import {useProjects} from '@/api/queries/projects'
import {canAdmin, canWrite} from '@/domain/permissions'
import {itemDialog, openItemMenu} from '@/features/menus/itemMenus'
import {useProjectActions} from '@/features/projects/useProjectActions'
import {useCurrentUser} from '@/api/queries/user'
import ProjectTasks from '@/features/tasks/ProjectTasks.vue'
import MenuButton from '@/ui/MenuButton.vue'
import Icon from '@/ui/Icon.vue'

const route = useRoute()
const {data: projects} = useProjects()
const {setFavorite} = useProjectActions()
const {data: user} = useCurrentUser()
const isInbox = computed(() => id.value === user.value?.settings?.default_project_id)
const id = computed(() => Number(route.params.id))
const project = computed(() => projects.value?.find(p => p.id === id.value))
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
				v-if="canAdmin(project) && !isInbox"
				class="act"
				:aria-label="$t('share.heading')"
				:title="$t('share.heading')"
				@click="itemDialog = {kind: 'share', project}"
			>
				<Icon name="share" />
			</button>
			<button
				v-if="canWrite(project)"
				class="act"
				:class="{on: project.is_favorite}"
				:aria-pressed="!!project.is_favorite"
				:aria-label="project.is_favorite ? $t('project.unfavorite') : $t('project.favoriteAdd')"
				@click="setFavorite(project, !project.is_favorite)"
			>
				<Icon name="star" />
			</button>
			<MenuButton
				class="act"
				:label="$t('menu.open', {title: project.title})"
				@click="openItemMenu($event, 'project', project)"
			/>
		</template>
	</ProjectTasks>
</template>

<style scoped>
.act { background: none; border: 0; cursor: pointer; color: var(--text-muted); padding: 0.4rem; border-radius: 8px; margin-top: 0.3rem; display: grid; }
.act :deep(.icon) { width: 1.5rem; height: 1.5rem; }
.act:hover { background: var(--bg-hover); color: var(--text); }
.act.on { color: #e7b416; }
.act.on :deep(.icon) { fill: currentcolor; }
</style>
