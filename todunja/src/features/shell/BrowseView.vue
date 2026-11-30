<script setup lang="ts">
import {useCurrentUser} from '@/api/queries/user'
import {useSignOut} from './useSignOut'
import SearchBox from './SearchBox.vue'
import ArchivedProjects from './ArchivedProjects.vue'
import LabelNav from './LabelNav.vue'
import ProjectNav from './ProjectNav.vue'

const {data: user} = useCurrentUser()
const {signOut} = useSignOut()
</script>

<template>
	<section>
		<h1>Durchsuchen</h1>
		<SearchBox />
		<ProjectNav />
		<LabelNav />
		<ArchivedProjects />
		<footer>
			<span>{{ user?.name || user?.username }}</span>
			<button
				class="link"
				@click="signOut"
			>
				Abmelden
			</button>
		</footer>
	</section>
</template>

<style scoped>
h1 { margin: 0 0 0.5rem; font-size: 1.9rem; }
footer { display: flex; justify-content: space-between; margin-top: 2rem; padding: 1rem 0.6rem; border-top: 1px solid var(--border); color: var(--text-muted); }
.link { background: none; border: 0; color: var(--accent); cursor: pointer; }
</style>
