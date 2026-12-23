<script setup lang="ts">
import {computed, onBeforeUnmount} from 'vue'
import {useRoute, useRouter, type RouteLocationRaw} from 'vue-router'
import type {Project} from '@/api/generated'
import {useDeleteFilter, useFavoriteFilter} from '@/api/queries/filters'
import {useDeleteLabel} from '@/api/queries/labels'
import {useProjects} from '@/api/queries/projects'
import {useDuplicateTask} from '@/api/queries/tasks'
import {useCurrentUser} from '@/api/queries/user'
import {cssColor} from '@/domain/colors'
import {NO_DATE, parseDue, quickDate, rescheduleTo, type QuickDate} from '@/domain/dates'
import {canAdmin, canWrite} from '@/domain/permissions'
import {PRIORITY_COLORS, toUiPriority, toVikunjaPriority, type UiPriority} from '@/domain/priority'
import {planProjectInsert} from '@/domain/projectMove'
import {buildProjectTree, flattenTree} from '@/domain/projectTree'
import DatePickerDialog from '@/features/dates/DatePickerDialog.vue'
import FilterDialog from '@/features/filters/FilterDialog.vue'
import LabelDialog from '@/features/labels/LabelDialog.vue'
import ProjectDialog from '@/features/projects/ProjectDialog.vue'
import ShareDialog from '@/features/projects/ShareDialog.vue'
import {useProjectActions} from '@/features/projects/useProjectActions'
import {useTaskActions} from '@/features/tasks/useTaskActions'
import {t} from '@/i18n'
import ConfirmDialog from '@/ui/ConfirmDialog.vue'
import ContextMenu from '@/ui/ContextMenu.vue'
import {menuGroups, type MenuAction, type MenuEntry} from '@/ui/contextMenu'
import {copyLink} from '@/ui/copyLink'
import type {IconName} from '@/ui/Icon.vue'
import {showToast} from '@/ui/toast'
import {itemDialog, provideItemMenus, type ItemDialog, type MenuItems} from './itemMenus'

const route = useRoute()
const router = useRouter()
const {data: projects} = useProjects()
const {data: user} = useCurrentUser()
const projectActions = useProjectActions()
const taskActions = useTaskActions()
const duplicateTask = useDuplicateTask()
const favoriteFilter = useFavoriteFilter()
const deleteFilter = useDeleteFilter()
const deleteLabel = useDeleteLabel()

const inboxId = computed(() => user.value?.settings?.default_project_id)
const active = computed(() => (projects.value ?? []).filter(p => !p.is_archived))
const projectById = (id: number | null | undefined) => projects.value?.find(p => p.id === id)

const url = (to: RouteLocationRaw) => window.location.origin + router.resolve(to).href
const linkEntries = (to: RouteLocationRaw, copyLabel: string): MenuAction[] => [
	{label: copyLabel, icon: 'link', run: () => void copyLink(url(to))},
	{label: t('menu.newWindow'), icon: 'external', run: () => void window.open(url(to), '_blank', 'noopener')},
]

function confirmDelete(title: string | undefined, message: string, run: () => void): MenuAction {
	return {
		label: t('common.delete'),
		icon: 'trash',
		danger: true,
		run: () => itemDialog.value = {kind: 'confirm', title: t('menu.deleteTitle', {title}), message, run},
	}
}

// --- projects ----------------------------------------------------------------------------------------

function projectMenu(item: MenuItems['project']): MenuEntry[] {
	const project = projectById(item.id) ?? item
	const isInbox = project.id === inboxId.value
	const parent = projectById(project.parent_project_id)
	// Next to a project means inside its parent; without one, a new project of our own at the top level.
	const canInsert = !isInbox && (!parent || canWrite(parent))
	const insert = (side: 'above' | 'below') => () => {
		itemDialog.value = {kind: 'project', ...planProjectInsert(active.value.filter(p => p.id !== inboxId.value), project.id!, side)}
	}
	return menuGroups(
		[
			canInsert && {label: t('menu.projectAbove'), icon: 'addAbove', run: insert('above')},
			canInsert && {label: t('menu.projectBelow'), icon: 'addBelow', run: insert('below')},
		],
		[
			canWrite(project) && {label: t('common.edit'), icon: 'edit', run: () => itemDialog.value = {kind: 'project', project}},
			canWrite(project) && {
				label: project.is_favorite ? t('project.unfavorite') : t('filter.favorite'),
				icon: 'star',
				run: () => projectActions.setFavorite(project, !project.is_favorite),
			},
		],
		[canAdmin(project) && !isInbox && {label: t('share.heading'), icon: 'share', run: () => itemDialog.value = {kind: 'share', project}}],
		linkEntries({name: 'project', params: {id: project.id}}, t('menu.copyProjectLink')),
		[!isInbox && {label: t('menu.duplicate'), icon: 'duplicate', run: () => projectActions.duplicate(project, canWrite(parent) ? parent?.id : undefined)}],
		[
			canWrite(project) && !isInbox && {label: t('project.archiveAction'), icon: 'archive', run: () => projectActions.archive(project)},
			canAdmin(project) && !isInbox && confirmDelete(project.title, t('project.trashNote'), () => projectActions.remove(project)),
		],
	)
}

// --- tasks -------------------------------------------------------------------------------------------

const QUICK_DATES: {kind: QuickDate, label: string, icon: IconName, color: string}[] = [
	{kind: 'today', label: 'common.today', icon: 'today', color: '#058527'},
	{kind: 'tomorrow', label: 'common.tomorrow', icon: 'sun', color: '#eb8909'},
	{kind: 'weekend', label: 'picker.weekend', icon: 'weekend', color: '#246fe0'},
	{kind: 'nextWeek', label: 'picker.nextWeek', icon: 'nextweek', color: '#8a4fd3'},
]
const PRIORITIES: UiPriority[] = [1, 2, 3, 4]

function moveTargets(task: MenuItems['task']): MenuEntry[] {
	const targets = flattenTree(buildProjectTree(active.value)).filter(f => canWrite(f.project) && f.project.id !== task.project_id)
	return targets.map(({project, depth}): MenuAction => ({
		label: project.id === inboxId.value ? t('nav.inbox') : project.title ?? '',
		icon: project.id === inboxId.value ? 'inbox' : 'hash',
		color: cssColor(project.hex_color) ?? undefined,
		depth,
		run: () => taskActions.move(task, project),
	}))
}

function taskMenu(task: MenuItems['task']): MenuEntry[] {
	const editable = canWrite(projectById(task.project_id))
	const due = parseDue(task.due_date)
	const targets = editable ? moveTargets(task) : []
	const page: RouteLocationRaw = {name: 'project', params: {id: task.project_id}, query: {task: String(task.id)}}
	return menuGroups(
		[{label: t(editable ? 'common.edit' : 'share.open'), icon: 'edit', run: () => void router.push({query: {...route.query, task: String(task.id)}})}],
		[
			editable && {
				heading: t('quick.date'),
				choices: [
					...QUICK_DATES.map(({kind, label, icon, color}) => ({
						label: t(label),
						icon,
						iconText: kind === 'today' ? String(new Date().getDate()) : undefined,
						color,
						run: () => taskActions.patch(task, {due_date: rescheduleTo(due, quickDate(kind)).toISOString()}),
					})),
					...(due ? [{label: t('picker.noDate'), icon: 'nodate' as const, run: () => taskActions.patch(task, {due_date: NO_DATE})}] : []),
					{label: t('picker.title'), icon: 'more' as const, run: () => itemDialog.value = {kind: 'date', task}},
				],
			},
			editable && {
				heading: t('quick.priority'),
				choices: PRIORITIES.map(p => ({
					label: t('priority.n', {n: p}),
					icon: 'flag' as const,
					color: PRIORITY_COLORS[p],
					active: toUiPriority(task.priority) === p,
					run: () => taskActions.patch(task, {priority: toVikunjaPriority(p)}),
				})),
			},
		],
		[
			targets.length > 0 && {label: t('menu.moveTo'), icon: 'moveTo', children: targets},
			editable && {
				label: t('menu.duplicate'),
				icon: 'duplicate',
				run: () => duplicateTask.mutate(task.id!, {onSuccess: () => showToast(t('task.duplicated'))}),
			},
		],
		linkEntries(page, t('menu.copyTaskLink')),
		[editable && {label: t('common.delete'), icon: 'trash', danger: true, run: () => taskActions.remove(task)}],
	)
}

// --- filters and labels ------------------------------------------------------------------------------

function leave(name: 'filter' | 'label', id: number | undefined) {
	if (route.name === name && Number(route.params.id) === id) {
		void router.push({name: 'filters-labels'})
	}
}

function filterMenu(filter: MenuItems['filter']): MenuEntry[] {
	return menuGroups(
		[
			{label: t('common.edit'), icon: 'edit', run: () => itemDialog.value = {kind: 'filter', filter}},
			{
				label: filter.is_favorite ? t('project.unfavorite') : t('filter.favorite'),
				icon: 'star',
				run: () => favoriteFilter.mutate({filter, favorite: !filter.is_favorite}),
			},
		],
		linkEntries({name: 'filter', params: {id: filter.id}}, t('menu.copyFilterLink')),
		[confirmDelete(filter.title, t('menu.deleteFilterNote'), () => {
			deleteFilter.mutate(filter.id)
			leave('filter', filter.id)
		})],
	)
}

function labelMenu(label: MenuItems['label']): MenuEntry[] {
	return menuGroups(
		[{label: t('common.edit'), icon: 'edit', run: () => itemDialog.value = {kind: 'label', label}}],
		linkEntries({name: 'label', params: {id: label.id}}, t('menu.copyLabelLink')),
		[confirmDelete(label.title, t('label.deleteNote'), () => {
			deleteLabel.mutate(label.id!)
			leave('label', label.id)
		})],
	)
}

provideItemMenus({project: projectMenu, task: taskMenu, filter: filterMenu, label: labelMenu})
onBeforeUnmount(() => {
	provideItemMenus(null)
	itemDialog.value = null
})

// --- dialogs -----------------------------------------------------------------------------------------

const dialog = <K extends ItemDialog['kind']>(kind: K) => computed(() =>
	itemDialog.value?.kind === kind ? itemDialog.value as Extract<ItemDialog, {kind: K}> : undefined)
const projectDialog = dialog('project')
const shareDialog = dialog('share')
const filterDialog = dialog('filter')
const labelDialog = dialog('label')
const dateDialog = dialog('date')
const confirmDialog = dialog('confirm')
const close = () => itemDialog.value = null
const shareProject = computed<Project | undefined>(() => shareDialog.value?.project)
const dated = computed(() => dateDialog.value?.task)
</script>

<template>
	<ContextMenu />
	<ProjectDialog
		:open="!!projectDialog"
		:project="projectDialog?.project"
		:parentId="projectDialog?.parentId"
		:position="projectDialog?.position"
		@close="close"
	/>
	<ShareDialog
		:open="!!shareDialog"
		:project="shareProject"
		@close="close"
	/>
	<FilterDialog
		:open="!!filterDialog"
		:filter="filterDialog?.filter"
		@close="close"
	/>
	<LabelDialog
		:open="!!labelDialog"
		:label="labelDialog?.label"
		@close="close"
	/>
	<DatePickerDialog
		:open="!!dated"
		:due="dated?.due_date"
		:repeatAfter="dated?.repeat_after"
		:repeatMode="dated?.repeat_mode"
		@close="close"
		@apply="dated && taskActions.patch(dated, {due_date: $event.due, repeat_after: $event.repeat_after, repeat_mode: $event.repeat_mode})"
	/>
	<ConfirmDialog
		:open="!!confirmDialog"
		:title="confirmDialog?.title ?? ''"
		:message="confirmDialog?.message ?? ''"
		@close="close"
		@confirm="confirmDialog?.run()"
	/>
</template>
