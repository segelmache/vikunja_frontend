import {describe, expect, it} from 'vitest'
import {countByDay, dayKey, dayTitle, groupByDay, sortTasks, weekOf} from './grouping'

// Monday, 2026-11-30 10:00 local
const now = new Date(2026, 10, 30, 10, 0)
const at = (y: number, m: number, d: number, h = 0) => new Date(y, m - 1, d, h).toISOString()

describe('sortTasks', () => {
	it('orders by due date, then priority, then id', () => {
		const sorted = sortTasks([
			{id: 3, due_date: at(2026, 12, 1)},
			{id: 2, due_date: at(2026, 11, 30), priority: 1},
			{id: 1, due_date: at(2026, 11, 30), priority: 4},
			{id: 4},
		])
		expect(sorted.map(t => t.id)).toEqual([1, 2, 3, 4])
	})
})

describe('groupByDay', () => {
	it('separates undated, overdue and per-day groups', () => {
		const g = groupByDay([
			{id: 1},
			{id: 2, due_date: at(2026, 11, 14)},
			{id: 3, due_date: at(2026, 11, 30, 9)},
			{id: 4, due_date: at(2026, 11, 30)},
			{id: 5, due_date: at(2026, 12, 3)},
		], now)
		expect(g.undated.map(t => t.id)).toEqual([1])
		expect(g.overdue.map(t => t.id)).toEqual([2])
		expect(g.days.map(d => [d.key, d.tasks.map(t => t.id)])).toEqual([
			['2026-11-30', [4, 3]],
			['2026-12-03', [5]],
		])
	})
})

describe('dayTitle', () => {
	it('names today, tomorrow and later days', () => {
		expect(dayTitle(new Date(2026, 10, 30), now)).toBe('30. Nov. · Heute · Montag')
		expect(dayTitle(new Date(2026, 11, 1), now)).toBe('1. Dez. · Morgen · Dienstag')
		expect(dayTitle(new Date(2026, 11, 3), now)).toBe('3. Dez. · Donnerstag')
	})
})

describe('weekOf', () => {
	it('starts on Monday', () => {
		expect(weekOf(new Date(2026, 11, 1)).map(dayKey)).toEqual([
			'2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06',
		])
		// A Sunday belongs to the week that started six days before.
		expect(dayKey(weekOf(new Date(2026, 11, 6))[0]!)).toBe('2026-11-30')
	})
})

describe('countByDay', () => {
	it('counts tasks per local day and ignores undated ones', () => {
		expect(countByDay([{due_date: at(2026, 12, 1)}, {due_date: at(2026, 12, 1, 15)}, {}])).toEqual({'2026-12-01': 2})
	})
})
