import {describe, expect, it} from 'vitest'
import {activeToken, applySuggestion, filterSuggestions, removeToken} from './suggest'

describe('activeToken', () => {
	it('finds the trailing @ or # word', () => {
		expect(activeToken('Milch @ein')).toEqual({prefix: '@', query: 'ein'})
		expect(activeToken('#')).toEqual({prefix: '#', query: ''})
	})

	it('ignores finished words, mid-word symbols and quoted names', () => {
		expect(activeToken('Milch @einkauf ')).toBeNull()
		expect(activeToken('mail@example')).toBeNull()
		expect(activeToken('Milch @"Mein Ding')).toBeNull()
	})
})

describe('applySuggestion', () => {
	it('completes the token and quotes names with spaces', () => {
		expect(applySuggestion('Milch @ei', {prefix: '@', query: 'ei'}, 'einkauf')).toBe('Milch @einkauf ')
		expect(applySuggestion('#ar', {prefix: '#', query: 'ar'}, 'Mein Projekt')).toBe('#"Mein Projekt" ')
	})
})

describe('removeToken', () => {
	it('removes plain and quoted tokens', () => {
		expect(removeToken('Milch @einkauf p1', '@', 'einkauf')).toBe('Milch p1')
		expect(removeToken('@"zu hause" Milch', '@', 'zu hause')).toBe('Milch')
	})

	it('leaves other tokens alone', () => {
		expect(removeToken('Milch @einkauf2', '@', 'einkauf')).toBe('Milch @einkauf2')
	})
})

describe('filterSuggestions', () => {
	const items = [{title: 'Arbeit'}, {title: 'Garten'}, {title: 'Gartenarbeit'}, {title: 'Privat'}]
	it('prefers prefix matches and respects exclusions and the limit', () => {
		expect(filterSuggestions(items, 'ar').map(i => i.title)).toEqual(['Arbeit', 'Garten', 'Gartenarbeit'])
		expect(filterSuggestions(items, 'ar', ['arbeit']).map(i => i.title)).toEqual(['Garten', 'Gartenarbeit'])
		expect(filterSuggestions(items, '', [], 2)).toHaveLength(2)
		expect(filterSuggestions(items, 'garten').map(i => i.title)).toEqual(['Gartenarbeit'])
	})
})
