import {describe, expect, it} from 'vitest'
import {neighboursAfterDrop, positionBetween} from './ordering'

describe('ordering', () => {
	it('takes the midpoint between neighbours', () => {
		expect(positionBetween(10, 20)).toBe(15)
	})

	it('goes before the first and after the last', () => {
		expect(positionBetween(undefined, 100)).toBe(50)
		expect(positionBetween(undefined, 0)).toBeLessThan(0)
		expect(positionBetween(100, undefined)).toBeGreaterThan(100)
		expect(positionBetween(undefined, undefined)).toBeGreaterThan(0)
	})

	it('finds the neighbours of the moved task', () => {
		expect(neighboursAfterDrop([1, 2, 3], 2)).toEqual({prevId: 1, nextId: 3})
		expect(neighboursAfterDrop([1, 2, 3], 1)).toEqual({prevId: undefined, nextId: 2})
		expect(neighboursAfterDrop([1, 2, 3], 9)).toEqual({})
	})
})
