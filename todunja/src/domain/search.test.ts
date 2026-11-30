import {describe, expect, it} from 'vitest'
import {matches, normalizeQuery} from './search'

describe('search', () => {
	it('normalizes', () => {
		expect(normalizeQuery('  AbC ')).toBe('abc')
	})

	it('matches substrings ignoring case, from two characters on', () => {
		expect(matches('Steuer 2026', 'eue')).toBe(true)
		expect(matches('Steuer', 'x')).toBe(false)
		expect(matches('a', 'a')).toBe(false)
		expect(matches(undefined, 'ab')).toBe(false)
	})
})
