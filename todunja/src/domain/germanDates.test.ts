import {describe, expect, it} from 'vitest'
import {normalizeGerman} from './germanDates'

describe('normalizeGerman', () => {
	it.each([
		['heute', 'today'],
		['Morgen', 'tomorrow'],
		['übermorgen', 'in 2 days'],
		['nächste Woche', 'next week'],
		['nächsten Monat', 'next month'],
		['am Wochenende', 'this weekend'],
		['Monatsende', 'end of month'],
		['nächsten Freitag', 'next friday'],
		['am Montag', 'monday'],
		['in 3 Tagen', 'in 3 days'],
		['in 2 Wochen', 'in 2 weeks'],
		['um 9 Uhr', 'at 9:00'],
		['14:30 Uhr', 'at 14:30'],
		['um 14:30', 'at 14:30'],
		['13. März', '13. march'],
		['täglich', 'daily'],
		['jeden Montag', 'monday every week'],
		['jede Woche', 'every week'],
		['alle 2 Wochen', 'every 2 weeks'],
	])('%s -> %s', (input, expected) => {
		expect(normalizeGerman(input)).toBe(expected)
	})

	it('does not touch longer words that merely contain a keyword', () => {
		expect(normalizeGerman('Morgenroutine')).toBe('Morgenroutine')
		expect(normalizeGerman('Sonntagsbraten')).toBe('Sonntagsbraten')
	})

	it('keeps the rest of the sentence', () => {
		expect(normalizeGerman('Arzt morgen um 9 Uhr')).toBe('Arzt tomorrow at 9:00')
	})
})
