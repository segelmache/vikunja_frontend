import {describe, expect, it} from 'vitest'
import {planProjectMove} from './projectMove'

const projects = [
	{id: 1, position: 10},
	{id: 2, position: 20},
	{id: 3, position: 30, parent_project_id: 2},
]

describe('planProjectMove', () => {
	it('puts a project between its new neighbours', () => {
		expect(planProjectMove(projects, 1, 0, [2, 1])).toEqual({parent: null, position: 20 + 65536})
		expect(planProjectMove(projects, 3, 0, [1, 3, 2])).toEqual({parent: null, position: 15})
	})

	it('nests into another project', () => {
		expect(planProjectMove(projects, 1, 2, [3, 1])).toEqual({parent: 2, position: 30 + 65536})
	})

	it('refuses to move into itself or its own child', () => {
		expect(planProjectMove(projects, 2, 3, [2])).toBeNull()
		expect(planProjectMove(projects, 2, 2, [2])).toBeNull()
	})

	it('ignores a project missing from the order', () => {
		expect(planProjectMove(projects, 1, 0, [2])).toBeNull()
	})
})
