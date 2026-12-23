<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, watch} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import QuickAddDialog from '@/features/quickadd/QuickAddDialog.vue'
import {quickAddOpen} from '@/features/quickadd/state'
import CommandPalette from '@/features/search/CommandPalette.vue'
import {rememberView} from '@/features/search/recentViews'
import {paletteOpen} from '@/features/search/state'
import ItemMenus from '@/features/menus/ItemMenus.vue'
import TaskDetail from '@/features/tasks/TaskDetail.vue'
import Icon from '@/ui/Icon.vue'
import AppSidebar from './AppSidebar.vue'
import BottomNav from './BottomNav.vue'
import {sidebarCollapsed} from './state'

const route = useRoute()
const router = useRouter()

const taskId = computed(() => Number(route.query.task) || null)

watch(() => [route.name, route.params.id], () => rememberView(route), {immediate: true})

function closeDetail() {
	const query = {...route.query}
	delete query.task
	void router.push({query})
}

const isTyping = (el: EventTarget | null) =>
	el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))

// Shortcuts: Cmd/Ctrl+K search and commands, Q quick add, G then a letter to go to a page, Esc closes the detail panel.
const GO: Record<string, string> = {i: 'inbox', t: 'today', u: 'upcoming', v: 'filters-labels', p: 'projects'}
let pendingGo = false
let goTimer: ReturnType<typeof setTimeout> | undefined

function onKey(e: KeyboardEvent) {
	if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
		// Also while typing, and it closes itself again; other dialogs keep the keyboard.
		if (paletteOpen.value || !document.querySelector('dialog[open]')) {
			e.preventDefault()
			paletteOpen.value = !paletteOpen.value
		}
		return
	}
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
		if (GO[key]) {
			void router.push({name: GO[key]})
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
				:aria-label="$t('nav.open')"
				@click="sidebarCollapsed = false"
			>
				<Icon name="sidebar" />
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
		<CommandPalette />
		<ItemMenus />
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
	.shell { --sidebar-width: 208px; }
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
