import {describe, expect, it} from 'vitest'
import {describeRepeat, fromRepeatFields, NO_REPEAT, toRepeatFields, type RepeatChoice} from './recurrence'

const DAY = 86400

describe('toRepeatFields', () => {
	it('maps the preset kinds', () => {
		expect(toRepeatFields(NO_REPEAT)).toEqual({repeat_after: 0, repeat_mode: 0})
		expect(toRepeatFields({...NO_REPEAT, kind: 'daily'})).toEqual({repeat_after: DAY, repeat_mode: 0})
		expect(toRepeatFields({...NO_REPEAT, kind: 'weekly'})).toEqual({repeat_after: 7 * DAY, repeat_mode: 0})
		expect(toRepeatFields({...NO_REPEAT, kind: 'monthly'})).toEqual({repeat_after: 0, repeat_mode: 1})
		expect(toRepeatFields({...NO_REPEAT, kind: 'yearly'})).toEqual({repeat_after: 365 * DAY, repeat_mode: 0})
	})

	it('uses mode 2 when counting from completion, except for monthly', () => {
		expect(toRepeatFields({...NO_REPEAT, kind: 'weekly', fromCompletion: true})).toEqual({repeat_after: 7 * DAY, repeat_mode: 2})
		expect(toRepeatFields({...NO_REPEAT, kind: 'monthly', fromCompletion: true}).repeat_mode).toBe(1)
	})

	it('handles custom intervals', () => {
		expect(toRepeatFields({kind: 'custom', amount: 3, unit: 'weeks', fromCompletion: false}).repeat_after).toBe(21 * DAY)
		expect(toRepeatFields({kind: 'custom', amount: 10, unit: 'days', fromCompletion: false}).repeat_after).toBe(10 * DAY)
		expect(toRepeatFields({kind: 'custom', amount: 0, unit: 'days', fromCompletion: false}).repeat_after).toBe(DAY)
	})
})

describe('fromRepeatFields', () => {
	it('round-trips every kind', () => {
		const choices: RepeatChoice[] = [
			NO_REPEAT,
			{...NO_REPEAT, kind: 'daily'},
			{...NO_REPEAT, kind: 'weekly', fromCompletion: true},
			{...NO_REPEAT, kind: 'monthly'},
			{...NO_REPEAT, kind: 'yearly'},
			{kind: 'custom', amount: 2, unit: 'weeks', fromCompletion: false},
			{kind: 'custom', amount: 10, unit: 'days', fromCompletion: true},
			{kind: 'custom', amount: 8, unit: 'hours', fromCompletion: false},
		]
		for (const choice of choices) {
			const f = toRepeatFields(choice)
			expect(fromRepeatFields(f.repeat_after, f.repeat_mode)).toEqual(choice)
		}
	})

	it('treats missing or zero values as no repeat', () => {
		expect(fromRepeatFields(undefined, undefined)).toEqual(NO_REPEAT)
		expect(fromRepeatFields(0, 0)).toEqual(NO_REPEAT)
	})
})

describe('describeRepeat', () => {
	it('writes German descriptions', () => {
		expect(describeRepeat(NO_REPEAT)).toBe('Keine')
		expect(describeRepeat({...NO_REPEAT, kind: 'weekly', fromCompletion: true})).toBe('Wöchentlich (ab Erledigung)')
		expect(describeRepeat({kind: 'custom', amount: 1, unit: 'days', fromCompletion: false})).toBe('Alle 1 Tag')
		expect(describeRepeat({kind: 'custom', amount: 3, unit: 'weeks', fromCompletion: false})).toBe('Alle 3 Wochen')
		expect(describeRepeat({...NO_REPEAT, kind: 'monthly'})).toBe('Monatlich')
	})
})
