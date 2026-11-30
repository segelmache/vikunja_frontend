<script setup lang="ts">
import {computed} from 'vue'
import {useProjects} from '@/api/queries/projects'
import {buildProjectTree, favoriteProjects} from '@/domain/projectTree'
import ProjectNavItem from './ProjectNavItem.vue'

const {data: projects, isPending} = useProjects()

const tree = computed(() => buildProjectTree((projects.value ?? []).filter(p => !p.is_archived)))
const favorites = computed(() => favoriteProjects(projects.value ?? []))
</script>

<template>
	<div>
		<template v-if="favorites.length">
			<h2>Favoriten</h2>
			<ul class="list">
				<ProjectNavItem
					v-for="p in favorites"
					:key="p.id"
					:node="{project: p, children: []}"
				/>
			</ul>
		</template>

		<h2>Projekte</h2>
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
	</div>
</template>

<style scoped>
h2 { margin: 1.4rem 0.6rem 0.4rem; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); }
.list { list-style: none; margin: 0; padding: 0; }
.muted { color: var(--text-muted); padding: 0 0.6rem; }
</style>
