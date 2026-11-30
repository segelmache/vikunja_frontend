import {describe, expect, it} from 'vitest'
import {buildProjectTree, descendantIds, favoriteProjects, flattenTree} from './projectTree'

describe('buildProjectTree', () => {
	it('nests children, sorts by position and drops pseudo projects', () => {
		const tree = buildProjectTree([
			{id: -1, title: 'Favorites'},
			{id: 3, title: 'Child', parent_project_id: 1, position: 1},
			{id: 2, title: 'B', position: 20},
			{id: 1, title: 'A', position: 10},
		])
		expect(tree.map(n => n.project.title)).toEqual(['A', 'B'])
		expect(tree[0]!.children.map(n => n.project.title)).toEqual(['Child'])
	})

	it('shows orphans at the top level', () => {
		const tree = buildProjectTree([{id: 5, title: 'Orphan', parent_project_id: 99}])
		expect(tree).toHaveLength(1)
	})
})

describe('favoriteProjects', () => {
	it('returns only real, non-archived favorites', () => {
		const favs = favoriteProjects([
			{id: -1, is_favorite: true},
			{id: 1, is_favorite: true},
			{id: 2, is_favorite: true, is_archived: true},
			{id: 3},
		])
		expect(favs.map(p => p.id)).toEqual([1])
	})
})

describe('flattenTree / descendantIds', () => {
	const projects = [
		{id: 1, title: 'A', position: 1},
		{id: 2, title: 'B', parent_project_id: 1},
		{id: 3, title: 'C', parent_project_id: 2},
		{id: 4, title: 'D', position: 2},
	]

	it('flattens in tree order with depth', () => {
		expect(flattenTree(buildProjectTree(projects)).map(f => [f.project.id, f.depth])).toEqual([[1, 0], [2, 1], [3, 2], [4, 0]])
	})

	it('collects a project with everything below it', () => {
		expect([...descendantIds(projects, 1)].sort()).toEqual([1, 2, 3])
		expect([...descendantIds(projects, 4)]).toEqual([4])
	})
})
