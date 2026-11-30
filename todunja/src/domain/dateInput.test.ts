import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {parseDateInput} from './dateInput'
import {setDefaultDueTime} from './time'

// Monday, 2026-11-30 10:00 local
const now = new Date(2026, 10, 30, 10, 0)

describe('parseDateInput', () => {
	beforeEach(() => {
		vi.useFakeTimers()
		vi.setSystemTime(now)
		setDefaultDueTime('00:00')
	})

	afterEach(() => {
		vi.useRealTimers()
		setDefaultDueTime(undefined)
	})

	it('understands German phrases', () => {
		const tomorrow = parseDateInput('morgen', now)
		expect(tomorrow.complete).toBe(true)
		expect(tomorrow.date?.getDate()).toBe(1)

		const friday = parseDateInput('nächsten Freitag', now)
		expect(friday.date?.getDay()).toBe(5)
		expect(friday.complete).toBe(true)

		const inDays = parseDateInput('in 3 Tagen', now)
		expect(inDays.date?.getDate()).toBe(3)
	})

	it('reads a time of day', () => {
		const r = parseDateInput('morgen um 9 Uhr', now)
		expect(r.complete).toBe(true)
		expect(r.date?.getHours()).toBe(9)
	})

	it('reads repeats', () => {
		const r = parseDateInput('jede Woche', now)
		expect(r.complete).toBe(true)
		expect(r.repeat?.kind).toBe('weekly')
		expect(parseDateInput('every 2 weeks', now).repeat).toMatchObject({kind: 'custom', amount: 2, unit: 'weeks'})
	})

	it('is not complete for unknown text or when text is left over', () => {
		expect(parseDateInput('', now).complete).toBe(false)
		expect(parseDateInput('irgendwann', now).complete).toBe(false)
		expect(parseDateInput('Zahnarzt morgen', now).complete).toBe(false)
	})
})
