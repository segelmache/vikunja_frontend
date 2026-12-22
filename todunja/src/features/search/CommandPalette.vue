<script setup lang="ts">
import {computed, nextTick, ref, useTemplateRef, watch} from 'vue'
import {useRoute, useRouter, type RouteLocationRaw} from 'vue-router'
import {t} from '@/i18n'
import {useAppFilters} from '@/api/queries/filters'
import {useLabels} from '@/api/queries/labels'
import {useProjects} from '@/api/queries/projects'
import {cssColor} from '@/domain/colors'
import FilterDialog from '@/features/filters/FilterDialog.vue'
import LabelDialog from '@/features/labels/LabelDialog.vue'
import ProjectDialog from '@/features/projects/ProjectDialog.vue'
import {quickAddOpen} from '@/features/quickadd/state'
import {sidebarCollapsed} from '@/features/shell/state'
import {useSignOut} from '@/features/shell/useSignOut'
import Icon, {type IconName} from '@/ui/Icon.vue'
import {recentViews, type RecentView} from './recentViews'
import {paletteOpen} from './state'
import {useSearch} from './useSearch'

interface Entry {
	key: string
	title: string
	icon: IconName
	iconText?: string
	color?: string | null
	hint?: string
	// "G dann I" is two keys pressed after each other.
	keys?: string[]
	done?: boolean
	run: () => void
}

const route = useRoute()
const router = useRouter()
const {signOut} = useSignOut()
const {data: projects} = useProjects()
const {data: labels} = useLabels()
const {filters} = useAppFilters()

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const list = useTemplateRef<HTMLElement>('list')
const text = ref('')
const active = ref(0)
const creating = ref<'project' | 'label' | 'filter' | null>(null)
const search = useSearch(text)
const today = String(new Date().getDate())

watch(paletteOpen, open => {
	if (open) {
		text.value = ''
		active.value = 0
		dialog.value?.showModal()
	} else {
		dialog.value?.close()
	}
// After rendering, so the search field is there to receive the focus.
}, {flush: 'post'})
watch(text, () => active.value = 0)

const go = (to: RouteLocationRaw) => () => void router.push(to)

const PAGES: {name: string, title: string, command: string, icon: IconName, keys: string[]}[] = [
	{name: 'inbox', title: 'nav.inbox', command: 'palette.goInbox', icon: 'inbox', keys: ['G', 'I']},
	{name: 'today', title: 'nav.today', command: 'palette.goToday', icon: 'today', keys: ['G', 'T']},
	{name: 'upcoming', title: 'nav.upcoming', command: 'palette.goUpcoming', icon: 'upcoming', keys: ['G', 'U']},
	{name: 'filters-labels', title: 'nav.filtersLabels', command: 'palette.goFilters', icon: 'grid', keys: ['G', 'V']},
	{name: 'projects', title: 'project.mine', command: 'palette.goProjects', icon: 'hash', keys: ['G', 'P']},
]
const iconText = (icon: IconName) => icon === 'today' ? today : undefined

const projectEntry = (p: {id?: number, title?: string, hex_color?: string}): Entry =>
	({key: `project-${p.id}`, title: p.title ?? '', icon: 'hash', color: cssColor(p.hex_color), hint: t('project.mine'), run: go({name: 'project', params: {id: p.id}})})
const labelEntry = (l: {id?: number, title?: string, hex_color?: string}): Entry =>
	({key: `label-${l.id}`, title: l.title ?? '', icon: 'tag', color: cssColor(l.hex_color), hint: t('label.heading'), run: go({name: 'label', params: {id: l.id}})})
const filterEntry = (f: {id: number, title?: string, color: string}): Entry =>
	({key: `filter-${f.id}`, title: f.title ?? '', icon: 'drop', color: cssColor(f.color), hint: t('filter.mine'), run: go({name: 'filter', params: {id: f.id}})})

// Entries whose project, label or filter is gone are skipped.
function recentEntry(view: RecentView): Entry | undefined {
	const page = PAGES.find(p => p.name === view.name)
	if (page) {
		return {key: page.name, title: t(page.title), icon: page.icon, iconText: iconText(page.icon), run: go({name: page.name})}
	}
	const byId = <T extends {id?: number}>(items: T[] | undefined) => items?.find(i => i.id === view.id)
	const project = view.name === 'project' && byId(projects.value)
	const label = view.name === 'label' && byId(labels.value)
	const filter = view.name === 'filter' && byId(filters.value)
	return project ? projectEntry(project) : label ? labelEntry(label) : filter ? filterEntry(filter) : undefined
}

const isCurrent = (v: RecentView) => v.name === route.name && v.id === (Number(route.params.id) || undefined)

const navigation = computed<Entry[]>(() => PAGES.map(p =>
	({key: `go-${p.name}`, title: t(p.command), icon: p.icon, iconText: iconText(p.icon), keys: p.keys, run: go({name: p.name})})))

const commands = computed<Entry[]>(() => [
	{key: 'add-task', title: t('nav.addTaskAria'), icon: 'plus', keys: ['Q'], run: () => quickAddOpen.value = true},
	{key: 'add-project', title: t('project.add'), icon: 'hash', run: () => creating.value = 'project'},
	{key: 'add-label', title: t('label.add'), icon: 'tag', run: () => creating.value = 'label'},
	{key: 'add-filter', title: t('filter.add'), icon: 'drop', run: () => creating.value = 'filter'},
	{key: 'sidebar', title: t('palette.toggleSidebar'), icon: 'sidebar', keys: ['M'], run: () => sidebarCollapsed.value = !sidebarCollapsed.value},
	{key: 'settings', title: t('settings.title'), icon: 'settings', run: go({name: 'settings'})},
	{key: 'sign-out', title: t('nav.signOut'), icon: 'signOut', run: () => void signOut()},
])

const groups = computed(() => {
	const query = text.value.trim().toLowerCase()
	const all = query
		? [
			{title: t('palette.commands'), entries: [...navigation.value, ...commands.value].filter(e => e.title.toLowerCase().includes(query))},
			{title: t('project.heading'), entries: search.projects.value.map(projectEntry)},
			{title: t('filter.heading'), entries: search.filters.value.map(filterEntry)},
			{title: t('label.heading'), entries: search.labels.value.map(labelEntry)},
			{title: t('search.tasks'), entries: search.tasks.value.map((task): Entry => ({
				key: `task-${task.id}`,
				title: task.title ?? '',
				icon: 'check',
				hint: search.projectTitle(task.project_id),
				done: task.done,
				run: go({name: 'project', params: {id: task.project_id}, query: {task: String(task.id)}}),
			}))},
		]
		: [
			{title: t('palette.recent'), entries: recentViews.value.filter(v => !isCurrent(v)).flatMap(v => recentEntry(v) ?? []).slice(0, 3)},
			{title: t('palette.navigation'), entries: navigation.value},
			{title: t('palette.commands'), entries: commands.value},
		]
	let index = 0
	return all.filter(g => g.entries.length).map(g => ({...g, entries: g.entries.map(entry => ({entry, index: index++}))}))
})
const flat = computed(() => groups.value.flatMap(g => g.entries.map(e => e.entry)))

function run(entry: Entry | undefined) {
	if (entry) {
		// Closed first: the entry may open another dialog.
		paletteOpen.value = false
		void nextTick(entry.run)
	}
}

function step(by: number) {
	const count = flat.value.length
	if (count) {
		active.value = (active.value + by + count) % count
		void nextTick(() => list.value?.querySelector('[aria-selected=true]')?.scrollIntoView({block: 'nearest'}))
	}
}
</script>

<template>
	<dialog
		ref="dialog"
		class="palette"
		:aria-label="$t('palette.open')"
		@close="paletteOpen = false"
		@click.self="paletteOpen = false"
	>
		<template v-if="paletteOpen">
			<div class="field">
				<Icon name="search" />
				<input
					v-model="text"
					type="text"
					role="combobox"
					aria-expanded="true"
					aria-controls="palette-list"
					:aria-activedescendant="flat.length ? `palette-${active}` : undefined"
					:aria-label="$t('palette.placeholder')"
					:placeholder="$t('palette.placeholder')"
					autocomplete="off"
					autofocus
					@keydown.down.prevent="step(1)"
					@keydown.up.prevent="step(-1)"
					@keydown.enter.prevent="run(flat[active])"
				>
				<kbd>⌘</kbd><kbd>K</kbd>
			</div>
			<div
				id="palette-list"
				ref="list"
				class="list"
				role="listbox"
				:aria-label="$t('palette.open')"
			>
				<div
					v-for="g in groups"
					:key="g.title"
					class="group"
					role="group"
					:aria-label="g.title"
				>
					<h2>{{ g.title }}</h2>
					<div
						v-for="{entry, index} in g.entries"
						:id="`palette-${index}`"
						:key="entry.key"
						class="entry"
						:class="{done: entry.done}"
						role="option"
						:aria-selected="index === active"
						@mousemove="active = index"
						@click="run(entry)"
					>
						<Icon
							:name="entry.icon"
							:text="entry.iconText"
							:style="entry.color ? {color: entry.color} : undefined"
						/>
						<span class="title">{{ entry.title }}</span>
						<span
							v-if="entry.keys"
							class="keys"
						>
							<template
								v-for="(key, i) in entry.keys"
								:key="key"
							><span v-if="i">{{ $t('palette.then') }}</span><kbd>{{ key }}</kbd></template>
						</span>
						<span
							v-else-if="entry.hint"
							class="keys"
						>{{ entry.hint }}</span>
					</div>
				</div>
				<p v-if="!flat.length && (search.empty.value || !search.searching.value)">
					{{ $t('search.none') }}
				</p>
			</div>
		</template>
	</dialog>
	<ProjectDialog
		:open="creating === 'project'"
		@close="creating = null"
	/>
	<LabelDialog
		:open="creating === 'label'"
		@close="creating = null"
	/>
	<FilterDialog
		:open="creating === 'filter'"
		@close="creating = null"
	/>
</template>

<style scoped>
.palette { width: min(640px, calc(100% - 2rem)); margin-top: 14vh; padding: 0; border: 1px solid var(--border); border-radius: 12px; background: var(--bg); color: inherit; overflow: hidden; box-shadow: 0 18px 60px rgb(0 0 0 / 0.3); }
.palette::backdrop { background: rgb(0 0 0 / 0.12); }
.field { display: flex; align-items: center; gap: 0.3rem; padding: 0.75rem 0.9rem; border-bottom: 1px solid var(--border); }
.field > :deep(.icon) { width: 1.3rem; height: 1.3rem; margin-right: 0.4rem; }
input { flex: 1; min-width: 0; border: 0; outline: 0; background: none; font: inherit; font-size: 1.05rem; }
kbd { display: inline-block; min-width: 1.35rem; padding: 0.05rem 0.3rem; border-radius: 4px; background: var(--bg-hover); font: inherit; font-size: 0.78rem; text-align: center; color: var(--text); }
.list { max-height: min(26rem, 60vh); overflow-y: auto; }
.group + .group { border-top: 1px solid var(--border); }
h2 { margin: 0; padding: 0.8rem 0.9rem 0.4rem; font-size: 0.8rem; font-weight: 500; color: var(--text-muted); }
.entry { display: flex; align-items: center; gap: 0.7rem; min-height: 2.6rem; padding: 0.3rem 0.9rem; border-left: 3px solid transparent; cursor: pointer; }
.entry[aria-selected=true] { background: var(--bg-hover); border-left-color: var(--accent); }
.entry > :deep(.icon) { width: 1.25rem; height: 1.25rem; color: var(--text-muted); }
.title { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.entry.done .title { text-decoration: line-through; color: var(--text-muted); }
.keys { display: flex; align-items: center; gap: 0.35rem; font-size: 0.8rem; color: var(--text-muted); max-width: 45%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
p { margin: 0; padding: 1.4rem; text-align: center; color: var(--text-muted); }
@media (max-width: 700px) { .palette { margin-top: 1rem; } }
</style>
