import {describe, expect, it} from 'vitest'
import {toUiPriority, toVikunjaPriority, type UiPriority} from './priority'

describe('priority mapping', () => {
	it.each([[undefined, 4], [0, 4], [1, 4], [2, 3], [3, 2], [4, 1], [5, 1]])('maps vikunja %s to P%s', (v, p) => {
		expect(toUiPriority(v)).toBe(p)
	})

	it('round-trips every UI level', () => {
		for (const p of [1, 2, 3, 4] as UiPriority[]) {
			expect(toUiPriority(toVikunjaPriority(p))).toBe(p)
		}
	})
})
