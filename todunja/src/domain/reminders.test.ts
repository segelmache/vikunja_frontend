import {describe, expect, it} from 'vitest'
import {describeReminder, withoutReminder, withReminder} from './reminders'

describe('reminders', () => {
	it('describes relative reminders by preset', () => {
		expect(describeReminder({relative_to: 'due_date', relative_period: -3600})).toBe('1 Stunde vorher')
		expect(describeReminder({relative_to: 'due_date', relative_period: -1800})).toBe('30 Min vorher')
	})

	it('describes an absolute one and ignores the zero date', () => {
		expect(describeReminder({reminder: '2026-12-01T09:30:00Z'}, 'de')).toMatch(/\d/)
		expect(describeReminder({reminder: '0001-01-01T00:00:00Z'})).toBe('')
	})

	it('adds without duplicating and removes', () => {
		const r = {relative_to: 'due_date', relative_period: 0}
		expect(withReminder([r], {...r})).toHaveLength(1)
		expect(withReminder(null, r)).toEqual([r])
		expect(withoutReminder([r, {reminder: '2026-12-01T09:30:00Z'}], r)).toEqual([{reminder: '2026-12-01T09:30:00Z'}])
	})
})
