import type {Label, Project, Task} from '@/api/generated'
import {addDays, dueBucket, parseDue, startOfDay} from './dates'
import {toUiPriority, type UiPriority} from './priority'

export type GroupBy = 'date' | 'none' | 'section' | 'priority' | 'project' | 'label'
export type Layout = 'list' | 'board'
// "manual" is the order set by dragging; only project views have one.
export type SortBy = 'date' | 'priority' | 'name' | 'created' | 'manual'
export type DateFilter = 'all' | 'overdue' | 'today' | 'week' | 'none'

export interface ViewOptions {
	// Board (columns) is only offered for project views.
	layout: Layout
	showCompleted: boolean
	groupBy: GroupBy
	sortBy: SortBy
	// "asc" is the natural first-to-last reading of the chosen sort (earliest, most important, A-Z, oldest).
	order: 'asc' | 'desc'
	dateFilter: DateFilter
	priorityFilter: 'all' | UiPriority
}

export const GROUPS: GroupBy[] = ['date', 'section', 'none', 'priority', 'project', 'label']
export const LAYOUTS: Layout[] = ['list', 'board']

// Inbox and projects are projects; Today and labels span several.
export const isProjectView = (viewKey: string): boolean => viewKey === 'inbox' || viewKey.startsWith('project:')
export const SORTS: SortBy[] = ['date', 'priority', 'name', 'created', 'manual']
export const sortsFor = (viewKey: string): SortBy[] => SORTS.filter(s => s !== 'manual' || isProjectView(viewKey))
export const DATE_FILTERS: DateFilter[] = ['all', 'overdue', 'today', 'week', 'none']

// Project lists show their sections in creation order; everything else is by day.
// Where a project has no sections, "section" falls back to a flat list.
export function defaultsFor(viewKey: string): ViewOptions {
	const isProject = viewKey.startsWith('project:')
	return {
		layout: 'list',
		showCompleted: false,
		groupBy: isProject ? 'section' : 'date',
		sortBy: isProject ? 'manual' : 'date',
		order: 'asc',
		dateFilter: 'all',
		priorityFilter: 'all',
	}
}

const pick = <T extends string | number>(value: unknown, allowed: readonly T[], fallback: T): T =>
	allowed.includes(value as T) ? value as T : fallback

// Stored settings come from the server and may be partial or from an older version.
export function resolveOptions(viewKey: string, stored: unknown): ViewOptions {
	const d = defaultsFor(viewKey)
	const s = (stored && typeof stored === 'object' ? stored : {}) as Record<string, unknown>
	return {
		layout: pick(s.layout, LAYOUTS, d.layout),
		showCompleted: typeof s.showCompleted === 'boolean' ? s.showCompleted : d.showCompleted,
		groupBy: pick(s.groupBy, GROUPS, d.groupBy),
		sortBy: pick(s.sortBy, sortsFor(viewKey), d.sortBy),
		order: pick(s.order, ['asc', 'desc'] as const, d.order),
		dateFilter: pick(s.dateFilter, DATE_FILTERS, d.dateFilter),
		priorityFilter: pick(s.priorityFilter, ['all', 1, 2, 3, 4] as const, d.priorityFilter),
	}
}

export const isDefault = (viewKey: string, options: ViewOptions): boolean =>
	JSON.stringify(options) === JSON.stringify(defaultsFor(viewKey))

// --- filtering ----------------------------------------------------------------------------------
export function filterTasks(tasks: Task[], options: ViewOptions, now: Date = new Date()): Task[] {
	const today = startOfDay(now)
	return tasks.filter(task => {
		if (!options.showCompleted && task.done) {
			return false
		}
		if (options.priorityFilter !== 'all' && toUiPriority(task.priority) !== options.priorityFilter) {
			return false
		}
		const due = parseDue(task.due_date)
		switch (options.dateFilter) {
			case 'overdue':
				return dueBucket(task.due_date, now) === 'overdue'
			case 'today':
				return dueBucket(task.due_date, now) === 'today'
			case 'week':
				return due !== null && due >= today && due < addDays(today, 7)
			case 'none':
				return due === null
			default:
				return true
		}
	})
}

// --- sorting ------------------------------------------------------------------------------------
// Completed tasks always sink to the bottom; undated tasks are last when sorting by date.
export function sortTasksBy(tasks: Task[], options: Pick<ViewOptions, 'sortBy' | 'order'>): Task[] {
	const dir = options.order === 'asc' ? 1 : -1
	const byId = (a: Task, b: Task) => (a.id ?? 0) - (b.id ?? 0)
	return [...tasks].sort((a, b) => {
		if (Boolean(a.done) !== Boolean(b.done)) {
			return a.done ? 1 : -1
		}
		switch (options.sortBy) {
			case 'date': {
				const da = parseDue(a.due_date)?.getTime()
				const db = parseDue(b.due_date)?.getTime()
				if (da === undefined || db === undefined) {
					return da === db ? byId(a, b) : da === undefined ? 1 : -1
				}
				return (da - db) * dir || (b.priority ?? 0) - (a.priority ?? 0) || byId(a, b)
			}
			case 'priority':
				// asc = most important first (P1)
				return (toUiPriority(a.priority) - toUiPriority(b.priority)) * dir || byId(a, b)
			case 'name':
				return (a.title ?? '').localeCompare(b.title ?? '', 'de', {sensitivity: 'base'}) * dir || byId(a, b)
			case 'created':
				return byId(a, b) * dir
			case 'manual':
				return (a.position ?? 0) - (b.position ?? 0) || byId(a, b)
		}
	})
}

// --- grouping (everything except "date", which has its own day sections) ------------------------
export interface TaskSection {
	key: string
	title: string
	tasks: Task[]
}

export function groupTasks(
	tasks: Task[],
	groupBy: GroupBy,
	ctx: {projects: Project[], labels?: Label[]},
): TaskSection[] {
	const buckets = new Map<string, TaskSection>()
	const add = (key: string, title: string, task: Task) => {
		if (!buckets.has(key)) {
			buckets.set(key, {key, title, tasks: []})
		}
		buckets.get(key)!.tasks.push(task)
	}

	switch (groupBy) {
		case 'none':
		case 'date':
		case 'section':
			return tasks.length ? [{key: 'all', title: '', tasks}] : []
		case 'priority':
			for (const t of tasks) {
				const p = toUiPriority(t.priority)
				add(`p${p}`, p === 4 ? 'Ohne Priorität' : `Priorität ${p}`, t)
			}
			return [...buckets.values()].sort((a, b) => a.key.localeCompare(b.key))
		case 'project': {
			const titleOf = (id?: number) => ctx.projects.find(p => p.id === id)?.title ?? 'Ohne Projekt'
			for (const t of tasks) {
				add(`project-${t.project_id}`, titleOf(t.project_id), t)
			}
			return [...buckets.values()].sort((a, b) => a.title.localeCompare(b.title, 'de'))
		}
		case 'label': {
			for (const t of tasks) {
				const first = t.labels?.[0]
				if (first) {
					add(`label-${first.id}`, first.title ?? '', t)
				} else {
					add('none', 'Ohne Etikett', t)
				}
			}
			// "No label" last, the rest alphabetical
			return [...buckets.values()].sort((a, b) =>
				Number(a.key === 'none') - Number(b.key === 'none') || a.title.localeCompare(b.title, 'de'))
		}
	}
}

// --- labels for the options sheet ------------------------------------------------------------------
export const ORDER_LABELS: Record<SortBy, {asc: string, desc: string}> = {
	date: {asc: 'Früheste zuerst', desc: 'Späteste zuerst'},
	priority: {asc: 'Wichtigste zuerst', desc: 'Unwichtigste zuerst'},
	name: {asc: 'A bis Z', desc: 'Z bis A'},
	created: {asc: 'Älteste zuerst', desc: 'Neueste zuerst'},
	manual: {asc: 'Wie angeordnet', desc: 'Wie angeordnet'},
}
