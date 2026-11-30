<script setup lang="ts">
import {computed, ref} from 'vue'
import {useProjects} from '@/api/queries/projects'
import {buildProjectTree, favoriteProjects} from '@/domain/projectTree'
import ProjectDialog from '@/features/projects/ProjectDialog.vue'
import Icon from '@/ui/Icon.vue'
import ProjectNavItem from './ProjectNavItem.vue'

const {data: projects, isPending} = useProjects()

const tree = computed(() => buildProjectTree((projects.value ?? []).filter(p => !p.is_archived)))
const creating = ref(false)
const favorites = computed(() => favoriteProjects(projects.value ?? []))
</script>

<template>
	<div>
		<template v-if="favorites.length">
			<div class="heading">
				<h2>Favoriten</h2>
			</div>
			<ul class="list">
				<ProjectNavItem
					v-for="p in favorites"
					:key="p.id"
					:node="{project: p, children: []}"
				/>
			</ul>
		</template>

		<div class="heading">
			<h2>Projekte</h2>
			<button
				class="add"
				aria-label="Projekt hinzufügen"
				title="Projekt hinzufügen"
				@click="creating = true"
			>
				<Icon name="plus" />
			</button>
		</div>
		<p
			v-if="isPending"
			class="muted"
		>
			Lädt …
		</p>
		<ul
			v-else
			class="list"
		>
			<ProjectNavItem
				v-for="node in tree"
				:key="node.project.id"
				:node="node"
			/>
		</ul>
		<ProjectDialog
			:open="creating"
			@close="creating = false"
		/>
	</div>
</template>

<style scoped>
h2 { margin: 0; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); }
.heading { display: flex; align-items: center; justify-content: space-between; margin: 1.4rem 0.6rem 0.4rem; }
.heading + .list, .heading ~ .list { margin-top: 0; }
.add { background: none; border: 0; cursor: pointer; color: var(--text-muted); padding: 0.2rem; border-radius: 6px; display: grid; }
.add:hover { background: var(--bg-hover); color: var(--text); }
.add :deep(.icon) { width: 1rem; height: 1rem; }
.list { list-style: none; margin: 0; padding: 0; }
.muted { color: var(--text-muted); padding: 0 0.6rem; }
</style>
