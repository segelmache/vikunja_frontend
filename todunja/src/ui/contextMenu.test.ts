import {describe, expect, it} from 'vitest'
import {menuGroups, placeMenu} from './contextMenu'

const entry = (label: string) => ({label, run: () => {}})

describe('menuGroups', () => {
	it('puts separators only between groups that have entries', () => {
		const [a, b, c] = [entry('a'), entry('b'), entry('c')]
		expect(menuGroups([false], [a, false, b], [], [c])).toEqual([a, b, 'separator', c])
	})
})

describe('placeMenu', () => {
	it('opens at the pointer when there is room', () => {
		expect(placeMenu(100, 50, 200, 300, 1000, 800)).toEqual({left: 100, top: 50})
	})

	it('moves back into the window at the right and bottom edge', () => {
		expect(placeMenu(950, 700, 200, 300, 1000, 800)).toEqual({left: 792, top: 492})
	})

	it('starts at the margin when the menu is larger than the window', () => {
		expect(placeMenu(100, 100, 200, 900, 150, 800)).toEqual({left: 8, top: 8})
	})
})
