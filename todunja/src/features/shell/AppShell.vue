<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import QuickAddDialog from '@/features/quickadd/QuickAddDialog.vue'
import {quickAddOpen} from '@/features/quickadd/state'
import TaskDetail from '@/features/tasks/TaskDetail.vue'
import AppSidebar from './AppSidebar.vue'
import BottomNav from './BottomNav.vue'
import {sidebarCollapsed} from './state'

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
	// A modal (date picker, quick add) owns the keyboard while it is open.
	if (document.querySelector('dialog[open]')) {
		return
	}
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
	if (key === 'm') {
		sidebarCollapsed.value = !sidebarCollapsed.value
	} else if (key === 'q') {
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
		:class="{withDetail: taskId, collapsed: sidebarCollapsed}"
	>
		<AppSidebar v-if="!sidebarCollapsed" />
		<main class="content">
			<button
				v-if="sidebarCollapsed"
				class="reopen"
				aria-label="Seitenleiste öffnen"
				@click="sidebarCollapsed = false"
			>
				☰
			</button>
			<RouterView />
		</main>
		<div
			v-if="taskId"
			class="backdrop"
			@click="closeDetail"
		/>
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
.shell.collapsed { grid-template-columns: 1fr; }
.shell.withDetail { grid-template-columns: var(--sidebar-width) 1fr auto; }
.shell.withDetail.collapsed { grid-template-columns: 1fr auto; }
.content { overflow-y: auto; padding: 2rem 1.5rem; position: relative; }
.content > :deep(section), .content > :deep(div) { max-width: 720px; margin-inline: auto; }
.reopen { position: sticky; top: 0; float: left; margin: -1rem 0 0 -0.6rem; background: none; border: 0; font-size: 1.3rem; cursor: pointer; color: var(--text-muted); }
.backdrop { display: none; }

/* Tablet: narrower sidebar; the detail panel becomes an overlay (see TaskDetail). */
@media (max-width: 1099px) {
	.shell { --sidebar-width: 240px; }
	.shell.withDetail { grid-template-columns: var(--sidebar-width) 1fr; }
	.shell.withDetail.collapsed { grid-template-columns: 1fr; }
	.backdrop { display: block; position: fixed; inset: 0; background: rgb(0 0 0 / 0.25); z-index: 40; }
}

/* Phone: bottom navigation instead of the sidebar. */
@media (max-width: 700px) {
	.shell, .shell.withDetail, .shell.collapsed, .shell.withDetail.collapsed { grid-template-columns: 1fr; }
	.content { padding: 1.2rem 1rem 9rem; }
	.reopen { display: none; }
}
</style>
