<script setup lang="ts">
import {computed} from 'vue'
import {useTaskCounts, useTodayTasks} from '@/api/queries/tasks'
import {useCurrentUser} from '@/api/queries/user'
import {useProjects} from '@/api/queries/projects'
import {openItemMenu} from '@/features/menus/itemMenus'
import {quickAddOpen} from '@/features/quickadd/state'
import {paletteOpen} from '@/features/search/state'
import Icon from '@/ui/Icon.vue'
import {sidebarCollapsed} from './state'
import FavoritesNav from './FavoritesNav.vue'
import NavRow from './NavRow.vue'
import ProjectNav from './ProjectNav.vue'
import UserMenu from './UserMenu.vue'

const {data: user} = useCurrentUser()
const {data: projects} = useProjects()
const inbox = computed(() => projects.value?.find(p => p.id === user.value?.settings?.default_project_id))
const {data: todayTasks} = useTodayTasks()
const counts = useTaskCounts()
const today = String(new Date().getDate())
const todayCount = computed(() => (todayTasks.value ?? []).filter(t => !t.done).length)
const inboxCount = computed(() => counts.value.projects.get(user.value?.settings?.default_project_id ?? 0))
</script>

<template>
	<aside class="sidebar">
		<header class="user">
			<UserMenu />
			<button
				class="collapse"
				:aria-label="$t('nav.collapse')"
				:title="$t('nav.collapseTitle')"
				@click="sidebarCollapsed = true"
			>
				<Icon name="sidebar" />
			</button>
		</header>

		<nav :aria-label="$t('nav.navigation')">
			<button
				class="newtask"
				:title="`${$t('nav.addTaskAria')} (Q)`"
				@click="quickAddOpen = true"
			>
				<Icon name="addCircle" />{{ $t('nav.addTaskAria') }}
			</button>
			<button
				class="search"
				:title="`${$t('palette.open')} (⌘K / Ctrl K)`"
				@click="paletteOpen = true"
			>
				<Icon name="search" />{{ $t('palette.open') }}
			</button>
			<NavRow
				:to="{name: 'inbox'}"
				icon="inbox"
				:title="$t('nav.inbox')"
				:count="inboxCount"
				:hasMenu="!!inbox"
				@menu="inbox && openItemMenu($event, 'project', inbox)"
			/>
			<NavRow
				:to="{name: 'today'}"
				icon="today"
				:iconText="today"
				:title="$t('nav.today')"
				:count="todayCount"
			/>
			<NavRow
				:to="{name: 'upcoming'}"
				icon="upcoming"
				:title="$t('nav.upcoming')"
			/>
			<NavRow
				:to="{name: 'filters-labels'}"
				icon="grid"
				fillActive
				:title="$t('nav.filtersLabels')"
			/>
			<FavoritesNav />
			<ProjectNav />
		</nav>
	</aside>
</template>

<style scoped>
.sidebar { background: var(--bg-sidebar); border-right: 1px solid var(--border); padding: 0.8rem 0.6rem; overflow-y: auto; }
.user { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.8rem; }
.collapse { display: grid; padding: 0.3rem; border: 0; border-radius: 6px; background: none; color: var(--text-muted); cursor: pointer; }
.collapse:hover { background: var(--bg-hover); color: var(--text); }
.collapse :deep(.icon) { width: 1.3rem; height: 1.3rem; }
.newtask, .search { display: flex; align-items: center; gap: 0.55rem; width: 100%; min-height: 2.1rem; padding: 0.25rem 0.6rem; border: 0; border-radius: 6px; background: none; cursor: pointer; text-align: left; }
.newtask { margin-bottom: 0.4rem; color: var(--accent); font-weight: 600; }
.newtask:hover, .search:hover { background: var(--bg-hover); }
.newtask :deep(.icon), .search :deep(.icon) { width: 1.3rem; height: 1.3rem; }
.search :deep(.icon) { color: var(--text-muted); }
@media (max-width: 700px) { .sidebar { display: none; } }
</style>
