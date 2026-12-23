import {describe, expect, it} from 'vitest'
import {planProjectInsert, planProjectMove} from './projectMove'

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

describe('planProjectInsert', () => {
	const siblings = [
		{id: 1, position: 10},
		{id: 2, position: 20},
		{id: 3, position: 30},
		{id: 4, position: 100, parent_project_id: 2},
	]

	it('lands between the project and its neighbour on that side', () => {
		expect(planProjectInsert(siblings, 2, 'above')).toEqual({parentId: 0, position: 15})
		expect(planProjectInsert(siblings, 2, 'below')).toEqual({parentId: 0, position: 25})
	})

	it('works at both ends of the list', () => {
		expect(planProjectInsert(siblings, 1, 'above')).toEqual({parentId: 0, position: 5})
		expect(planProjectInsert(siblings, 3, 'below')).toEqual({parentId: 0, position: 30 + 65536})
	})

	it('stays inside the parent of a nested project', () => {
		expect(planProjectInsert(siblings, 4, 'above')).toEqual({parentId: 2, position: 50})
	})

	it('treats a project whose parent is not visible as top level', () => {
		expect(planProjectInsert([{id: 9, position: 40, parent_project_id: 77}], 9, 'below')).toEqual({parentId: 0, position: 40 + 65536})
	})
})
