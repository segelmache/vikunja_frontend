<script setup lang="ts">
import {ref} from 'vue'
import {useRouter} from 'vue-router'
import {useSearch} from '@/features/search/useSearch'
import Icon from '@/ui/Icon.vue'

const router = useRouter()
const text = ref('')
const {searching, empty, projects: foundProjects, labels: foundLabels, filters: foundFilters, tasks: foundTasks, projectTitle} = useSearch(text)

function openTask(projectId: number | undefined, id: number | undefined) {
	void router.push({name: 'project', params: {id: projectId}, query: {task: String(id)}})
}
</script>

<template>
	<div class="search">
		<label class="field">
			<Icon name="search" />
			<input
				v-model="text"
				type="search"
				:placeholder="$t('search.placeholder')"
				:aria-label="$t('search.aria')"
			>
		</label>
		<div
			v-if="searching"
			class="results"
		>
			<template v-if="foundProjects.length">
				<h2>{{ $t('project.heading') }}</h2>
				<RouterLink
					v-for="p in foundProjects"
					:key="p.id"
					class="hit"
					:to="{name: 'project', params: {id: p.id}}"
				>
					{{ p.title }}
				</RouterLink>
			</template>
			<template v-if="foundFilters.length">
				<h2>{{ $t('filter.heading') }}</h2>
				<RouterLink
					v-for="f in foundFilters"
					:key="f.id"
					class="hit"
					:to="{name: 'filter', params: {id: f.id}}"
				>
					{{ f.title }}
				</RouterLink>
			</template>
			<template v-if="foundLabels.length">
				<h2>{{ $t('label.heading') }}</h2>
				<RouterLink
					v-for="l in foundLabels"
					:key="l.id"
					class="hit"
					:to="{name: 'label', params: {id: l.id}}"
				>
					@{{ l.title }}
				</RouterLink>
			</template>
			<template v-if="foundTasks.length">
				<h2>{{ $t('search.tasks') }}</h2>
				<button
					v-for="t in foundTasks"
					:key="t.id"
					class="hit task"
					:class="{done: t.done}"
					@click="openTask(t.project_id, t.id)"
				>
					<span>{{ t.title }}</span>
					<span class="where">{{ projectTitle(t.project_id) }}</span>
				</button>
			</template>
			<p
				v-if="empty"
				class="muted"
			>
				{{ $t('search.none') }}
			</p>
		</div>
	</div>
</template>

<style scoped>
.field { display: flex; align-items: center; gap: 0.6rem; border: 1px solid var(--border); border-radius: 10px; padding: 0.5rem 0.7rem; background: var(--bg); }
.field :deep(.icon) { width: 1.1rem; height: 1.1rem; color: var(--text-muted); flex: none; }
input { flex: 1; border: 0; outline: 0; background: transparent; font: inherit; color: var(--text); min-width: 0; }
.results { margin-top: 0.6rem; }
h2 { margin: 1rem 0.6rem 0.3rem; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); }
.hit { display: flex; justify-content: space-between; gap: 1rem; width: 100%; text-align: left; padding: 0.45rem 0.6rem; border: 0; border-radius: 6px; background: none; color: inherit; text-decoration: none; font: inherit; cursor: pointer; }
.hit:hover { background: var(--bg-hover); }
.hit.done span:first-child { text-decoration: line-through; color: var(--text-muted); }
.where { color: var(--text-muted); font-size: 0.8rem; flex: none; }
.muted { color: var(--text-muted); padding: 0.6rem; }
</style>
