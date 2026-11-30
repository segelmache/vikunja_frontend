<script setup lang="ts">
import {computed} from 'vue'
import {useTodayTasks} from '@/api/queries/tasks'
import {useCurrentUser} from '@/api/queries/user'
import {quickAddOpen} from '@/features/quickadd/state'
import {useSignOut} from './useSignOut'
import ProjectNav from './ProjectNav.vue'

const {data: user} = useCurrentUser()
const {data: todayTasks} = useTodayTasks()
const {signOut} = useSignOut()
const todayCount = computed(() => (todayTasks.value ?? []).filter(t => !t.done).length)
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
				<li>
					<RouterLink
						:to="{name: 'upcoming'}"
						class="item"
						exactActiveClass="router-link-active"
					>
						Demnächst
					</RouterLink>
				</li>
			</ul>
			<ProjectNav />
		</nav>
	</aside>
</template>

<style scoped>
.sidebar { background: var(--bg-sidebar); border-right: 1px solid var(--border); padding: 1rem 0.75rem; overflow-y: auto; }
.user { display: flex; justify-content: space-between; align-items: baseline; padding: 0 0.6rem 1rem; }
.link { background: none; border: 0; color: var(--text-muted); cursor: pointer; font-size: 0.8rem; }
.link:hover { color: var(--text); }
.newtask { display: flex; justify-content: space-between; width: 100%; margin-bottom: 0.8rem; padding: 0.45rem 0.6rem; border: 0; border-radius: 6px; background: none; color: var(--accent); font-weight: 600; cursor: pointer; }
.newtask:hover { background: var(--bg-hover); }
kbd { font: inherit; font-size: 0.72rem; color: var(--text-muted); border: 1px solid var(--border); border-radius: 4px; padding: 0 0.3rem; }
.list { list-style: none; margin: 0; padding: 0; }
.item { display: block; padding: 0.35rem 0.6rem; border-radius: 6px; color: inherit; text-decoration: none; }
.item:hover { background: var(--bg-hover); }
.item.router-link-active { background: var(--bg-active); font-weight: 600; }
.today { display: flex; justify-content: space-between; }
.count { font-size: 0.78rem; color: var(--text-muted); }
@media (max-width: 800px) { .sidebar { display: none; } }
</style>
