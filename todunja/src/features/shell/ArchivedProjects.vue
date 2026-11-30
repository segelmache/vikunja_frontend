<script setup lang="ts">
import {useArchivedProjects, useUpdateProject} from '@/api/queries/projects'

const {data: archived} = useArchivedProjects()
const update = useUpdateProject()
</script>

<template>
	<details v-if="archived?.length">
		<summary>{{ $t('project.archive') }} ({{ archived.length }})</summary>
		<ul>
			<li
				v-for="p in archived"
				:key="p.id"
			>
				<span class="title">{{ p.title }}</span>
				<button @click="update.mutate({project: p, changes: {is_archived: false}})">
					{{ $t('project.restore') }}
				</button>
			</li>
		</ul>
	</details>
</template>

<style scoped>
details { margin: 1.4rem 0.6rem 0; }
summary { cursor: pointer; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); }
ul { list-style: none; margin: 0.4rem 0 0; padding: 0; }
li { display: flex; justify-content: space-between; gap: 1rem; padding: 0.35rem 0; color: var(--text-muted); }
button { background: none; border: 0; color: var(--accent); cursor: pointer; font: inherit; }
</style>
