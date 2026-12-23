import {describe, expect, it} from 'vitest'
import {dueBucket, formatDue, NO_DATE, parseDue, quickDate, rescheduleTo, todayFilter} from './dates'

// Wednesday, 2026-12-02 10:00 local
const now = new Date(2026, 11, 2, 10, 0)

describe('parseDue', () => {
	it('treats the zero time and empty values as no date', () => {
		expect(parseDue(NO_DATE)).toBeNull()
		expect(parseDue(undefined)).toBeNull()
		expect(parseDue('')).toBeNull()
	})
})

describe('dueBucket', () => {
	it.each([
		[new Date(2026, 11, 1, 23, 0), 'overdue'],
		[new Date(2026, 11, 2, 0, 0), 'today'],
		[new Date(2026, 11, 2, 9, 0), 'today'],
		[new Date(2026, 11, 3, 0, 0), 'tomorrow'],
		[new Date(2026, 11, 4, 0, 0), 'later'],
	])('%s is %s', (date, bucket) => {
		expect(dueBucket(date.toISOString(), now)).toBe(bucket)
	})

	it('has no bucket without a date', () => {
		expect(dueBucket(undefined, now)).toBe('none')
	})
})

describe('formatDue', () => {
	it('labels today and tomorrow, and shows the time only when set', () => {
		expect(formatDue(new Date(2026, 11, 2).toISOString(), now)?.text).toBe('Heute')
		expect(formatDue(new Date(2026, 11, 3, 14, 30).toISOString(), now)?.text).toMatch(/^Morgen 14[:.]30/)
	})

	it('uses the weekday within a week and a date beyond', () => {
		expect(formatDue(new Date(2026, 11, 5).toISOString(), now)?.text).toBe('Samstag')
		expect(formatDue(new Date(2026, 11, 20).toISOString(), now)?.text).toMatch(/20/)
	})
})

describe('quickDate', () => {
	it('computes upcoming weekend and next week', () => {
		expect(quickDate('weekend', now)).toEqual(new Date(2026, 11, 5))
		expect(quickDate('nextWeek', now)).toEqual(new Date(2026, 11, 7))
		expect(quickDate('tomorrow', now)).toEqual(new Date(2026, 11, 3))
	})

	it('never returns today for weekend or next week', () => {
		const saturday = new Date(2026, 11, 5, 8, 0)
		expect(quickDate('weekend', saturday)).toEqual(new Date(2026, 11, 12))
		const monday = new Date(2026, 11, 7, 8, 0)
		expect(quickDate('nextWeek', monday)).toEqual(new Date(2026, 11, 14))
	})
})

describe('todayFilter', () => {
	it('bounds the list one second before tomorrow 00:00 local time', () => {
		expect(todayFilter(now)).toBe(`done = false && due_date < ${new Date(2026, 11, 2, 23, 59, 59).toISOString()}`)
	})
})

describe('todayFilter with completed tasks', () => {
	it('adds tasks completed today', () => {
		const filter = todayFilter(now, true)
		expect(filter).toContain(`due_date < ${new Date(2026, 11, 2, 23, 59, 59).toISOString()}`)
		expect(filter).toContain(`(done = false || done_at > ${new Date(2026, 11, 1, 23, 59, 59).toISOString()})`)
	})
})

describe('rescheduleTo', () => {
	it('keeps the time of day and drops nothing else', () => {
		expect(rescheduleTo(new Date(2026, 11, 1, 14, 30), new Date(2026, 11, 5))).toEqual(new Date(2026, 11, 5, 14, 30))
	})

	it('stays all-day without a previous date', () => {
		expect(rescheduleTo(null, new Date(2026, 11, 5, 9, 0))).toEqual(new Date(2026, 11, 5))
	})
})
