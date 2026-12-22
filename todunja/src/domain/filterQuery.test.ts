import {describe, expect, it} from 'vitest'
import type {Task} from '@/api/generated'
import {FilterQueryError, matchesFilter, parseFilterQuery, toVikunjaFilter} from './filterQuery'

const ctx = {
	labels: [{id: 1, title: 'Dringend'}, {id: 2, title: 'Wichtig'}, {id: 3, title: 'Vor den Fenstern'}, {id: 4, title: 'R&D'}],
	projects: [
		{id: 10, title: 'Haus'},
		{id: 11, title: 'Baumarkt', parent_project_id: 10},
		{id: 12, title: 'Do it!'},
		{id: -2, title: 'Gefiltert'},
	],
}
const now = new Date(2026, 11, 22, 15, 0)
const on = (day: number, hour = 0) => new Date(2026, 11, day, hour).toISOString()

const tasks: Task[] = [
	{id: 1, title: 'Steuer', labels: [{id: 1, title: 'Dringend'}], due_date: on(20), priority: 4, project_id: 10},
	{id: 2, title: 'Paket', labels: [{id: 1, title: 'Dringend'}, {id: 2, title: 'Wichtig'}], due_date: on(22), project_id: 10},
	{id: 3, title: 'Farbe', labels: [{id: 3, title: 'Vor den Fenstern'}], due_date: on(23, 9), priority: 3, project_id: 11},
	{id: 4, title: 'Idee', due_date: '0001-01-01T00:00:00Z', project_id: 12},
	{id: 5, title: 'Putzen', due_date: on(28), repeat_after: 86400, project_id: 12},
] as Task[]

const ids = (query: string) => {
	const node = parseFilterQuery(query, ctx)
	return tasks.filter(t => matchesFilter(node, t, now)).map(t => t.id)
}
const code = (query: string) => {
	try {
		parseFilterQuery(query, ctx)
	} catch (e) {
		return e instanceof FilterQueryError ? [e.code, e.term] : e
	}
}

describe('filter queries', () => {
	it('combines labels with and, or, not and groups', () => {
		expect(ids('@dringend & !@wichtig')).toEqual([1])
		expect(ids('@dringend & @wichtig')).toEqual([2])
		expect(ids('@Vor den Fenstern | @wichtig')).toEqual([2, 3])
		expect(ids('!(@dringend | @vor den fenstern)')).toEqual([4, 5])
		// "&" binds tighter than "|"
		expect(ids('p2 | @dringend & p1')).toEqual([1, 3])
	})

	it('understands dates in German and English', () => {
		expect(ids('heute | überfällig')).toEqual([1, 2])
		expect(ids('today | overdue')).toEqual([1, 2])
		expect(ids('morgen')).toEqual([3])
		expect(ids('7 Tage')).toEqual([2, 3, 5])
		expect(ids('next 6 days')).toEqual([2, 3])
		expect(ids('kein Datum')).toEqual([4])
		expect(ids('!no date')).toEqual([1, 2, 3, 5])
		expect(ids('!überfällig')).toEqual([2, 3, 4, 5])
	})

	it('matches projects, subprojects, priorities, text and repeats', () => {
		expect(ids('#Haus')).toEqual([1, 2])
		expect(ids('##Haus')).toEqual([1, 2, 3])
		expect(ids('#Do it!')).toEqual([4, 5])
		expect(ids('p1')).toEqual([1])
		expect(ids('p4')).toEqual([2, 4, 5])
		expect(ids('suche: PUT')).toEqual([5])
		expect(ids('wiederkehrend')).toEqual([5])
		expect(ids('keine Etiketten')).toEqual([4, 5])
		expect(ids('alle')).toEqual([1, 2, 3, 4, 5])
	})

	it('takes escaped operators literally', () => {
		expect(parseFilterQuery('@R\\&D', ctx)).toEqual({type: 'label', id: 4})
	})

	it('names what it does not understand', () => {
		expect(code('')).toEqual(['empty', ''])
		expect(code('@nichtda & heute')).toEqual(['label', 'nichtda'])
		expect(code('#Gefiltert')).toEqual(['project', 'Gefiltert'])
		expect(code('irgendwas')).toEqual(['term', 'irgendwas'])
		for (const broken of ['(@dringend', '@dringend &', '& @dringend', '@dringend)', '!']) {
			expect(code(broken)).toEqual(['syntax', ''])
		}
	})
})

describe('translation to Vikunja', () => {
	const translate = (query: string) => toVikunjaFilter(parseFilterQuery(query, ctx))

	it('pushes "not" down to the conditions', () => {
		expect(translate('@dringend & !@wichtig')).toEqual({filter: 'done = false && (labels in 1 && labels not in 2)', filter_include_nulls: false})
		expect(translate('!(@dringend | p1)').filter).toBe('done = false && (labels not in 1 && priority not in 4, 5)')
	})

	it('includes empty values only where that does not widen another condition', () => {
		expect(translate('no date').filter_include_nulls).toBe(true)
		expect(translate('!overdue & #Haus').filter_include_nulls).toBe(true)
		expect(translate('no date & @dringend').filter_include_nulls).toBe(false)
		expect(translate('no date & recurring').filter_include_nulls).toBe(false)
	})

	it('keeps relative dates relative', () => {
		expect(translate('today').filter).toBe('done = false && (due_date > now/d-1s && due_date < now/d+1d-1s)')
	})
})
