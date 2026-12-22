import {expect, it} from 'vitest'
import type {Task} from '@/api/generated'
import {countTasks} from './taskCounts'
import {filterProjectId, isVikunjaFilter, savedFilterId} from './filters'

it('counts open tasks per project and label', () => {
	const {projects, labels} = countTasks([
		{id: 1, project_id: 5, labels: [{id: 1}, {id: 2}]},
		{id: 2, project_id: 5, labels: [{id: 1}]},
		{id: 3, project_id: 6, labels: null},
		{id: 4, project_id: 6, labels: [{id: 1}], done: true},
	] as Task[])
	expect([...projects]).toEqual([[5, 2], [6, 1]])
	expect([...labels]).toEqual([[1, 2], [2, 1]])
})

it('maps filters to their pseudo projects', () => {
	expect(savedFilterId(-3)).toBe(2)
	expect(filterProjectId(2)).toBe(-3)
	expect([savedFilterId(-1), savedFilterId(4), savedFilterId(undefined)]).toEqual([0, 0, 0])
})

it('tells Vikunja filters from Todoist-style queries', () => {
	expect(['priority >= 3', 'done = false && labels in 1', '(title like "x")'].map(isVikunjaFilter)).toEqual([true, true, true])
	expect(['@dringend & !@wichtig', '!(#Haus | p1)', '7 Tage', 'p1 | überfällig', '#a in b', 'no date'].map(isVikunjaFilter)).toEqual([false, false, false, false, false, false])
})
