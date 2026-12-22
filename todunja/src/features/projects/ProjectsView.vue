<script setup lang="ts">
import {computed, ref} from 'vue'
import type {Project} from '@/api/generated'
import {useArchivedProjects, useProjects, useUpdateProject} from '@/api/queries/projects'
import {useCurrentUser} from '@/api/queries/user'
import {cssColor} from '@/domain/colors'
import {buildProjectTree, flattenTree} from '@/domain/projectTree'
import Icon from '@/ui/Icon.vue'
import ToggleSwitch from '@/ui/ToggleSwitch.vue'
import ProjectDialog from './ProjectDialog.vue'

const {data: projects, isPending} = useProjects()
const {data: archivedProjects} = useArchivedProjects()
const {data: user} = useCurrentUser()
const update = useUpdateProject()

const text = ref('')
const onlyArchived = ref(false)
const creating = ref(false)
const editing = ref<Project | null>(null)

// While searching the hits are a flat list: their parents may not match.
const rows = computed(() => {
	const all = onlyArchived.value
		? archivedProjects.value ?? []
		: (projects.value ?? []).filter(p => !p.is_archived && p.id !== user.value?.settings?.default_project_id)
	const list = flattenTree(buildProjectTree(all))
	const query = text.value.trim().toLowerCase()
	return query
		? list.filter(r => r.project.title?.toLowerCase().includes(query)).map(r => ({...r, depth: 0}))
		: list
})
</script>

<template>
	<section>
		<h1>{{ $t('project.mine') }}</h1>
		<label class="search">
			<Icon name="search" />
			<input
				v-model="text"
				type="search"
				:placeholder="$t('project.searchPlaceholder')"
				:aria-label="$t('project.searchPlaceholder')"
			>
		</label>
		<div class="tools">
			<ToggleSwitch
				v-model="onlyArchived"
				:label="$t('project.onlyArchived')"
			/>
			<button
				class="add"
				@click="creating = true"
			>
				<Icon name="plus" />{{ $t('common.add') }}
			</button>
		</div>
		<h2>{{ $t('project.count', {count: rows.length}, rows.length) }}</h2>
		<p
			v-if="isPending"
			class="muted"
		>
			{{ $t('common.loading') }}
		</p>
		<ul>
			<li
				v-for="{project, depth} in rows"
				:key="project.id"
				:style="{'--depth': depth}"
			>
				<component
					:is="onlyArchived ? 'span' : 'RouterLink'"
					v-bind="onlyArchived ? {} : {to: {name: 'project', params: {id: project.id}}}"
					class="link"
				>
					<Icon
						name="hash"
						:style="{color: cssColor(project.hex_color) ?? undefined}"
					/>
					<span class="title">{{ project.title }}</span>
					<Icon
						v-if="project.is_shared"
						name="users"
						class="shared"
						:title="$t('share.sharedProject')"
					/>
				</component>
				<button
					v-if="onlyArchived"
					class="restore"
					@click="update.mutate({project, changes: {is_archived: false}})"
				>
					{{ $t('project.restore') }}
				</button>
				<button
					v-else
					class="edit"
					:aria-label="`${$t('project.edit')}: ${project.title}`"
					:title="$t('project.edit')"
					@click="editing = project"
				>
					<Icon name="edit" />
				</button>
			</li>
		</ul>
		<p
			v-if="!isPending && !rows.length"
			class="muted"
		>
			{{ text.trim() ? $t('search.none') : onlyArchived ? $t('project.noArchived') : $t('project.none') }}
		</p>
		<ProjectDialog
			:open="creating"
			@close="creating = false"
		/>
		<ProjectDialog
			:open="editing !== null"
			:project="editing ?? undefined"
			@close="editing = null"
		/>
	</section>
</template>

<style scoped>
h1 { margin: 0 0 1.4rem; font-size: 1.7rem; }
.search { display: flex; align-items: center; gap: 0.6rem; padding: 0.45rem 0.7rem; border: 1px solid var(--border); border-radius: 8px; color: var(--text-muted); }
.search:focus-within { border-color: var(--text-muted); }
.search :deep(.icon) { width: 1.2rem; height: 1.2rem; }
.search input { flex: 1; min-width: 0; border: 0; outline: 0; background: none; color: var(--text); font: inherit; }
.tools { display: flex; align-items: center; justify-content: space-between; margin: 0.8rem 0 1.6rem; color: var(--text-muted); }
.add { display: flex; align-items: center; gap: 0.4rem; padding: 0.4rem 0.8rem; border: 0; border-radius: 6px; background: var(--bg-hover); color: var(--text); font-weight: 600; cursor: pointer; }
.add:hover { background: var(--bg-active); }
.add :deep(.icon) { width: 1.1rem; height: 1.1rem; }
h2 { margin: 0 0 0.5rem; padding-bottom: 0.5rem; border-bottom: 1px solid var(--border); font-size: 0.95rem; }
ul { list-style: none; margin: 0; padding: 0; }
li { display: flex; align-items: center; gap: 0.5rem; padding: 0 0.4rem 0 calc(0.4rem + var(--depth) * 1.6rem); border-radius: 6px; }
.link { flex: 1; display: flex; align-items: center; gap: 0.8rem; min-width: 0; padding: 0.7rem 0; color: inherit; text-decoration: none; }
.link > :deep(.icon) { width: 1.3rem; height: 1.3rem; color: var(--text-muted); }
.link > :deep(.icon.shared) { width: 1rem; height: 1rem; }
.title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.restore { border: 0; background: none; color: var(--accent); font-weight: 600; cursor: pointer; }
.edit { display: grid; padding: 0.3rem; border: 0; border-radius: 6px; background: none; color: var(--text-muted); cursor: pointer; }
.edit:hover { background: var(--bg-active); color: var(--text); }
.edit :deep(.icon) { width: 1.1rem; height: 1.1rem; }
.muted { color: var(--text-muted); }
@media (hover: hover) {
	li:hover { background: var(--bg-hover); }
	.edit { opacity: 0; }
	li:hover .edit, .edit:focus-visible { opacity: 1; }
}
</style>
