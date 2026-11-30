import {describe, expect, it} from 'vitest'
import {buildMonth, dateHint, monthsFrom} from './calendar'

describe('buildMonth', () => {
	it('lays out December 2026 Monday-first', () => {
		const m = buildMonth(2026, 11)
		// 1 Dec 2026 is a Tuesday: one leading blank in the first week.
		expect(m.weeks[0]![0]).toBeNull()
		expect(m.weeks[0]![1]!.getDate()).toBe(1)
		expect(m.weeks.every(w => w.length === 7)).toBe(true)
		expect(m.weeks.flat().filter(Boolean)).toHaveLength(31)
		expect(m.label).toBe('Dezember 2026')
	})

	it('starts a Monday-first month without padding', () => {
		// 1 Feb 2027 is a Monday.
		expect(buildMonth(2027, 1).weeks[0]![0]!.getDate()).toBe(1)
	})
})

describe('monthsFrom', () => {
	it('rolls over the year', () => {
		expect(monthsFrom(new Date(2026, 10, 15), 3).map(m => m.key)).toEqual(['2026-11', '2026-12', '2027-1'])
	})
})

describe('dateHint', () => {
	const now = new Date(2026, 10, 30, 10)
	it('shows a weekday within a week and a date beyond', () => {
		expect(dateHint(new Date(2026, 10, 30), now)).toBe('Mo.')
		expect(dateHint(new Date(2026, 11, 1), now)).toBe('Di.')
		expect(dateHint(new Date(2026, 11, 9), now)).toBe('9. Dez.')
	})
})
