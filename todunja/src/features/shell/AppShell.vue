<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import QuickAddDialog from '@/features/quickadd/QuickAddDialog.vue'
import {quickAddOpen} from '@/features/quickadd/state'
import TaskDetail from '@/features/tasks/TaskDetail.vue'
import AppSidebar from './AppSidebar.vue'
import BottomNav from './BottomNav.vue'

const route = useRoute()
const router = useRouter()

const taskId = computed(() => Number(route.query.task) || null)

function closeDetail() {
	const query = {...route.query}
	delete query.task
	void router.push({query})
}

const isTyping = (el: EventTarget | null) =>
	el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))

// Shortcuts: Q quick add, G then I / T to go to Inbox / Today, Esc closes the detail panel.
let pendingGo = false
let goTimer: ReturnType<typeof setTimeout> | undefined

function onKey(e: KeyboardEvent) {
	if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target) || quickAddOpen.value) {
		return
	}
	const key = e.key.toLowerCase()
	if (pendingGo) {
		pendingGo = false
		clearTimeout(goTimer)
		if (key === 'u') {
			void router.push({name: 'upcoming'})
		} else if (key === 'i') {
			void router.push({name: 'inbox'})
		} else if (key === 't') {
			void router.push({name: 'today'})
		}
		return
	}
	if (key === 'q') {
		e.preventDefault()
		quickAddOpen.value = true
	} else if (key === 'g') {
		pendingGo = true
		goTimer = setTimeout(() => pendingGo = false, 1200)
	} else if (key === 'escape' && taskId.value) {
		closeDetail()
	}
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
	<div
		class="shell"
		:class="{withDetail: taskId}"
	>
		<AppSidebar />
		<main class="content">
			<RouterView />
		</main>
		<TaskDetail
			v-if="taskId"
			:key="taskId"
			:taskId="taskId"
			@close="closeDetail"
		/>
		<BottomNav />
		<QuickAddDialog />
	</div>
</template>

<style scoped>
.shell { display: grid; grid-template-columns: var(--sidebar-width) 1fr; height: 100%; }
.shell.withDetail { grid-template-columns: var(--sidebar-width) 1fr auto; }
.content { overflow-y: auto; padding: 2rem 1.5rem; }
.content > :deep(*) { max-width: 720px; margin-inline: auto; }
@media (max-width: 800px) {
	.shell, .shell.withDetail { grid-template-columns: 1fr; }
	.content { padding: 1.2rem 1rem 9rem; }
}
</style>
