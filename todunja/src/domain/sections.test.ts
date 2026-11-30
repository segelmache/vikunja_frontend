import {describe, expect, it} from 'vitest'
import type {Task} from '@/api/generated'
import {bucketIdOf, groupBySection, positionAfterMove, toSections, type Section} from './sections'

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

describe('positionAfterMove', () => {
	const mk = (id: number, position: number, extra: Partial<Section> = {}): Section => ({id, title: `s${id}`, position, isDefault: false, isDone: false, ...extra})
	const list = [mk(1, 10, {isDefault: true}), mk(2, 20), mk(3, 30), mk(4, 40, {isDone: true})]

	it('moves between the neighbours on the far side', () => {
		const four = [list[0], mk(2, 20), mk(3, 30), mk(5, 36), list[3]]
		expect(positionAfterMove(four, four[2], 'up')).toBe(15)
		expect(positionAfterMove(four, four[1], 'down')).toBe(33)
	})

	it('never passes the default or done section', () => {
		expect(positionAfterMove(list, list[1], 'up')).toBeNull()
		expect(positionAfterMove(list, list[2], 'down')).toBeNull()
		expect(positionAfterMove(list, list[0], 'down')).toBeNull()
		// Moving to the end ignores the done section's own position.
		expect(positionAfterMove([list[0], mk(2, 20), mk(3, 30), list[3]], list[1], 'down')).toBe(30 + 65536)
		expect(positionAfterMove(list, list[3], 'up')).toBeNull()
	})
})
