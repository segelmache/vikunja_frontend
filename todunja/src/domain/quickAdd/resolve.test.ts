import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {matchProject, normalizePriorityTokens, repeatToVikunja, resolveQuickAdd} from './resolve'

const projects = [
	{id: 1, title: 'Inbox'},
	{id: 2, title: 'Arbeit'},
	{id: 3, title: 'Arbeitsweg'},
	{id: 4, title: 'Privat'},
	{id: 5, title: 'Altlast', is_archived: true},
]
const now = new Date(2026, 11, 2, 10, 0)

describe('normalizePriorityTokens', () => {
	it('rewrites p1..p4 to the parser syntax', () => {
		expect(normalizePriorityTokens('Steuer p1')).toBe('Steuer !4')
		expect(normalizePriorityTokens('p4 foo')).toBe('!1 foo')
	})

	it('leaves words that merely contain p1 alone', () => {
		expect(normalizePriorityTokens('app1 map2')).toBe('app1 map2')
	})
})

describe('matchProject', () => {
	it('prefers exact, then a unique prefix, ignoring case and archived', () => {
		expect(matchProject('arbeit', projects)?.id).toBe(2)
		expect(matchProject('Pri', projects)?.id).toBe(4)
		expect(matchProject('Arb', projects)).toBeNull()
		expect(matchProject('Altlast', projects)).toBeNull()
	})
})

describe('repeatToVikunja', () => {
	it('maps weeks, days and months', () => {
		expect(repeatToVikunja({type: 'weeks', amount: 2})).toEqual({repeat_after: 14 * 86400, repeat_mode: 0})
		expect(repeatToVikunja({type: 'days', amount: 1})).toEqual({repeat_after: 86400, repeat_mode: 0})
		expect(repeatToVikunja({type: 'months', amount: 1})).toEqual({repeat_after: 0, repeat_mode: 1})
	})
})

describe('resolveQuickAdd', () => {
	beforeEach(() => {
		vi.useFakeTimers()
		vi.setSystemTime(now)
	})

	afterEach(() => {
		vi.useRealTimers()
	})

	it('extracts project, labels, priority and date', () => {
		const r = resolveQuickAdd('Bericht schreiben #Arbeit @wichtig p2 tomorrow', {projects, defaultProjectId: 1, now})
		expect(r.title).toBe('Bericht schreiben')
		expect(r.projectId).toBe(2)
		expect(r.labels).toEqual(['wichtig'])
		expect(r.priority).toBe(3)
		expect(r.dueDate?.getDate()).toBe(3)
	})

	it('falls back to the default project and reports unknown ones', () => {
		const r = resolveQuickAdd('Milch kaufen #Einkauf', {projects, defaultProjectId: 1, now})
		expect(r.projectId).toBe(1)
		expect(r.unknownProject).toBe('Einkauf')
	})

	it('understands German dates and repeats', () => {
		const r = resolveQuickAdd('Arzttermin morgen', {projects, defaultProjectId: 1, now})
		expect(r.title).toBe('Arzttermin')
		expect(r.dueDate?.getDate()).toBe(3)

		const weekly = resolveQuickAdd('Müll rausstellen jede Woche', {projects, defaultProjectId: 1, now})
		expect(weekly.title).toBe('Müll rausstellen')
		expect(weekly.repeat).toEqual({repeat_after: 7 * 86400, repeat_mode: 0})
	})

	it('leaves titles without a date untouched', () => {
		const r = resolveQuickAdd('Morgenroutine planen', {projects, defaultProjectId: 1, now})
		expect(r.title).toBe('Morgenroutine planen')
		expect(r.dueDate).toBeNull()
	})

	it('detects repeats', () => {
		const r = resolveQuickAdd('Rechnungen every week', {projects, defaultProjectId: 1, now})
		expect(r.repeat).toEqual({repeat_after: 7 * 86400, repeat_mode: 0})
		expect(r.title).toBe('Rechnungen')
	})
})
