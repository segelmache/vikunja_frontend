import {describe, expect, it} from 'vitest'
import type {Task} from '@/api/generated'
import {bucketIdOf, groupBySection, toSections} from './sections'

const view = {default_bucket_id: 10, done_bucket_id: 12}
const buckets = [
	{id: 12, title: 'Done', position: 300},
	{id: 10, title: 'To-Do', position: 100},
	{id: 11, title: 'Doing', position: 200},
]
const inView = (id: number, bucket: number): Task => ({id, buckets: [{id: bucket, project_view_id: 16}, {id: 99, project_view_id: 17}]})

describe('toSections', () => {
	it('orders by position and flags the default and done buckets', () => {
		const s = toSections(buckets, view)
		expect(s.map(x => x.title)).toEqual(['To-Do', 'Doing', 'Done'])
		expect(s.map(x => [x.isDefault, x.isDone])).toEqual([[true, false], [false, false], [false, true]])
	})

	it('ignores buckets without an id', () => {
		expect(toSections([{title: 'x'}], view)).toEqual([])
	})
})

describe('bucketIdOf', () => {
	it('reads the bucket for the given view only', () => {
		expect(bucketIdOf(inView(1, 11), 16)).toBe(11)
		expect(bucketIdOf(inView(1, 11), 17)).toBe(99)
		expect(bucketIdOf({id: 1}, 16)).toBeNull()
	})
})

describe('groupBySection', () => {
	const sections = toSections(buckets, view)

	it('puts every task into its section, unknown ones into the default', () => {
		const groups = groupBySection([inView(1, 11), inView(2, 10), {id: 3}, inView(4, 777)], sections, 16)
		expect(groups.map(g => [g.section.title, g.tasks.map(t => t.id)])).toEqual([
			['To-Do', [2, 3, 4]], ['Doing', [1]], ['Done', []],
		])
	})

	it('returns empty groups for sections without tasks', () => {
		expect(groupBySection([], sections, 16).every(g => g.tasks.length === 0)).toBe(true)
	})
})
