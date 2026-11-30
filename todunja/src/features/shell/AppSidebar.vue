<script setup lang="ts">
import {computed} from 'vue'
import {useRouter} from 'vue-router'
import {useQueryClient} from '@tanstack/vue-query'
import {useProjects} from '@/api/queries/projects'
import {useTodayTasks} from '@/api/queries/tasks'
import {quickAddOpen} from '@/features/quickadd/state'
import {useCurrentUser} from '@/api/queries/user'
import {logout} from '@/api/auth'
import {buildProjectTree, favoriteProjects} from '@/domain/projectTree'
import ProjectNavItem from './ProjectNavItem.vue'

const router = useRouter()
const queryClient = useQueryClient()
const {data: projects, isPending} = useProjects()
const {data: user} = useCurrentUser()
const {data: todayTasks} = useTodayTasks()
const todayCount = computed(() => (todayTasks.value ?? []).filter(t => !t.done).length)

const tree = computed(() => buildProjectTree((projects.value ?? []).filter(p => !p.is_archived)))
const favorites = computed(() => favoriteProjects(projects.value ?? []))

async function signOut() {
	await logout()
	queryClient.clear()
	await router.push({name: 'login'})
}
</script>

<template>
	<aside class="sidebar">
		<header class="user">
			<strong>{{ user?.name || user?.username }}</strong>
			<button
				class="link"
				@click="signOut"
			>
				Abmelden
			</button>
		</header>

		<nav aria-label="Navigation">
			<button
				class="newtask"
				@click="quickAddOpen = true"
			>
				+ Aufgabe hinzufügen <kbd>Q</kbd>
			</button>
			<ul class="list">
				<li>
					<RouterLink
						:to="{name: 'inbox'}"
						class="item"
						exactActiveClass="router-link-active"
					>
						Eingang
					</RouterLink>
				</li>
				<li>
					<RouterLink
						:to="{name: 'today'}"
						class="item today"
						exactActiveClass="router-link-active"
					>
						Heute <span
							v-if="todayCount"
							class="count"
						>{{ todayCount }}</span>
					</RouterLink>
				</li>
			</ul>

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
		</nav>
	</aside>
</template>

<style scoped>
.sidebar { background: var(--bg-sidebar); border-right: 1px solid var(--border); padding: 1rem 0.75rem; overflow-y: auto; }
.user { display: flex; justify-content: space-between; align-items: baseline; padding: 0 0.6rem 1rem; }
.link { background: none; border: 0; color: var(--text-muted); cursor: pointer; font-size: 0.8rem; }
.link:hover { color: var(--text); }
h2 { margin: 1.4rem 0.6rem 0.4rem; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); }
.list { list-style: none; margin: 0; padding: 0; }
.item { display: block; padding: 0.35rem 0.6rem; border-radius: 6px; color: inherit; text-decoration: none; }
.item:hover { background: var(--bg-hover); }
.item.router-link-active { background: var(--bg-active); font-weight: 600; }
.newtask { display: flex; justify-content: space-between; width: 100%; margin-bottom: 0.8rem; padding: 0.45rem 0.6rem; border: 0; border-radius: 6px; background: none; color: var(--accent); font-weight: 600; cursor: pointer; }
.newtask:hover { background: var(--bg-hover); }
kbd { font: inherit; font-size: 0.72rem; color: var(--text-muted); border: 1px solid var(--border); border-radius: 4px; padding: 0 0.3rem; }
.today { display: flex; justify-content: space-between; }
.count { font-size: 0.78rem; color: var(--text-muted); }
.muted { color: var(--text-muted); padding: 0 0.6rem; }
@media (max-width: 800px) { .sidebar { display: none; } }
</style>
