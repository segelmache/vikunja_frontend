<script setup lang="ts">
import {computed} from 'vue'
import {useAppFilters} from '@/api/queries/filters'
import {useProjects} from '@/api/queries/projects'
import {useTaskCounts} from '@/api/queries/tasks'
import {cssColor} from '@/domain/colors'
import {favoriteProjects} from '@/domain/projectTree'
import FilterNavRow from '@/features/filters/FilterNavRow.vue'
import {openItemMenu} from '@/features/menus/itemMenus'
import NavRow from './NavRow.vue'

const {data: projects} = useProjects()
const {filters} = useAppFilters()
const counts = useTaskCounts()
const favorites = computed(() => favoriteProjects(projects.value ?? []))
const favoriteFilters = computed(() => (filters.value ?? []).filter(f => f.is_favorite))
</script>

<template>
	<section v-if="favorites.length || favoriteFilters.length">
		<h2>{{ $t('project.favorites') }}</h2>
		<NavRow
			v-for="p in favorites"
			:key="p.id"
			:to="{name: 'project', params: {id: p.id}}"
			icon="hash"
			:color="cssColor(p.hex_color)"
			:title="p.title ?? ''"
			:count="counts.projects.get(p.id!)"
			hasMenu
			@menu="openItemMenu($event, 'project', p)"
		/>
		<FilterNavRow
			v-for="f in favoriteFilters"
			:key="f.id"
			:filter="f"
		/>
	</section>
</template>

<style scoped>
h2 { margin: 1.4rem 0.6rem 0.4rem; font-size: 0.88rem; font-weight: 600; color: var(--text-muted); }
</style>
