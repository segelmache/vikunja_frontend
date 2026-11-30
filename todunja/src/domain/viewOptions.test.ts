import {describe, expect, it} from 'vitest'
import type {Task} from '@/api/generated'
import {defaultsFor, filterTasks, groupTasks, isDefault, resolveOptions, sortTasksBy, type ViewOptions} from './viewOptions'

// Monday, 2026-11-30 10:00 local
const now = new Date(2026, 10, 30, 10)
const at = (m: number, d: number, h = 0) => new Date(2026, m - 1, d, h).toISOString()
const base = (key = 'inbox'): ViewOptions => defaultsFor(key)

describe('defaultsFor / resolveOptions', () => {
	it('shows projects by section and everything else by date', () => {
		expect(defaultsFor('project:3')).toMatchObject({groupBy: 'section', sortBy: 'manual', layout: 'list'})
		expect(defaultsFor('inbox')).toMatchObject({groupBy: 'date', sortBy: 'date'})
		expect(defaultsFor('label:2').groupBy).toBe('date')
	})

	it('falls back to defaults for missing, partial or invalid stored values', () => {
		expect(resolveOptions('inbox', undefined)).toEqual(base())
		expect(resolveOptions('inbox', 'junk')).toEqual(base())
		expect(resolveOptions('inbox', {groupBy: 'priority', sortBy: 'nonsense', priorityFilter: 7, layout: 'cards'})).toEqual({
			...base(), groupBy: 'priority',
		})
		expect(resolveOptions('project:1', {layout: 'board'}).layout).toBe('board')
		expect(resolveOptions('inbox', {showCompleted: true, priorityFilter: 2})).toMatchObject({showCompleted: true, priorityFilter: 2})
	})

	it('recognises untouched options', () => {
		expect(isDefault('inbox', base())).toBe(true)
		expect(isDefault('inbox', {...base(), order: 'desc'})).toBe(false)
	})
})

describe('filterTasks', () => {
	const tasks: Task[] = [
		{id: 1, title: 'overdue', due_date: at(11, 20), priority: 4},
		{id: 2, title: 'today', due_date: at(11, 30), priority: 3},
		{id: 3, title: 'in 3 days', due_date: at(12, 3)},
		{id: 4, title: 'next month', due_date: at(12, 20)},
		{id: 5, title: 'no date'},
		{id: 6, title: 'done', due_date: at(11, 30), done: true},
	]
	const ids = (o: Partial<ViewOptions>) => filterTasks(tasks, {...base(), ...o}, now).map(t => t.id)

	it('hides completed tasks unless asked', () => {
		expect(ids({})).toEqual([1, 2, 3, 4, 5])
		expect(ids({showCompleted: true})).toEqual([1, 2, 3, 4, 5, 6])
	})

	it('filters by date', () => {
		expect(ids({dateFilter: 'overdue'})).toEqual([1])
		expect(ids({dateFilter: 'today'})).toEqual([2])
		expect(ids({dateFilter: 'week'})).toEqual([2, 3])
		expect(ids({dateFilter: 'none'})).toEqual([5])
	})

	it('filters by UI priority', () => {
		expect(ids({priorityFilter: 1})).toEqual([1])
		expect(ids({priorityFilter: 2})).toEqual([2])
		expect(ids({priorityFilter: 4})).toEqual([3, 4, 5])
	})
})

describe('sortTasksBy', () => {
	const tasks: Task[] = [
		{id: 1, title: 'banane', due_date: at(12, 2), priority: 0},
		{id: 2, title: 'Apfel', due_date: at(12, 1), priority: 3},
		{id: 3, title: 'Zitrone', priority: 4},
		{id: 4, title: 'Dattel', due_date: at(12, 1), priority: 4, done: true},
	]
	const order = (o: Pick<ViewOptions, 'sortBy' | 'order'>) => sortTasksBy(tasks, o).map(t => t.id)

	it('sorts by date with undated tasks last and completed tasks at the bottom', () => {
		expect(order({sortBy: 'date', order: 'asc'})).toEqual([2, 1, 3, 4])
		expect(order({sortBy: 'date', order: 'desc'})).toEqual([1, 2, 3, 4])
	})

	it('sorts by priority with the most important first for asc', () => {
		expect(order({sortBy: 'priority', order: 'asc'})).toEqual([3, 2, 1, 4])
		expect(order({sortBy: 'priority', order: 'desc'})).toEqual([1, 2, 3, 4])
	})

	it('sorts by name ignoring case, and by creation', () => {
		expect(order({sortBy: 'name', order: 'asc'})).toEqual([2, 1, 3, 4])
		expect(order({sortBy: 'created', order: 'desc'})).toEqual([3, 2, 1, 4])
	})

	it('does not mutate its input', () => {
		const copy = [...tasks]
		sortTasksBy(tasks, {sortBy: 'name', order: 'desc'})
		expect(tasks).toEqual(copy)
	})
})

describe('groupTasks', () => {
	const projects = [{id: 1, title: 'Privat'}, {id: 2, title: 'Arbeit'}]
	const tasks: Task[] = [
		{id: 1, project_id: 1, priority: 4, labels: [{id: 9, title: 'zuhause'}]},
		{id: 2, project_id: 2, priority: 0},
		{id: 3, project_id: 2, priority: 3, labels: [{id: 8, title: 'büro'}]},
	]

	it('returns one unnamed section for none and date', () => {
		expect(groupTasks(tasks, 'none', {projects})).toHaveLength(1)
		expect(groupTasks([], 'none', {projects})).toEqual([])
	})

	it('groups by priority, most important first', () => {
		expect(groupTasks(tasks, 'priority', {projects}).map(s => [s.title, s.tasks.map(t => t.id)])).toEqual([
			['Priorität 1', [1]], ['Priorität 2', [3]], ['Ohne Priorität', [2]],
		])
	})

	it('groups by project alphabetically', () => {
		expect(groupTasks(tasks, 'project', {projects}).map(s => s.title)).toEqual(['Arbeit', 'Privat'])
	})

	it('groups by first label with unlabelled tasks last', () => {
		expect(groupTasks(tasks, 'label', {projects}).map(s => s.title)).toEqual(['büro', 'zuhause', 'Ohne Etikett'])
	})
})

describe('manual order', () => {
	it('sorts by position, completed tasks last', () => {
		const list = [
			{id: 1, position: 300}, {id: 2, position: 100}, {id: 3, position: 200, done: true}, {id: 4, position: 150},
		] as Task[]
		expect(sortTasksBy(list, {sortBy: 'manual', order: 'asc'}).map(t => t.id)).toEqual([2, 4, 1, 3])
	})
})
