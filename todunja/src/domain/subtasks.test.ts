import {describe, expect, it} from 'vitest'
import type {Task} from '@/api/generated'
import {nestTasks, parentOf, subtaskProgress, subtasksOf} from './subtasks'

const task = (id: number, related: Task['related_tasks'] = {}, done = false): Task => ({id, title: `t${id}`, done, related_tasks: related} as Task)
const child = (id: number, parent: number) => task(id, {parenttask: [task(parent)]})

describe('subtasks', () => {
	it('reads both relation directions', () => {
		const p = task(1, {subtask: [task(2), task(3, {}, true)]})
		expect(subtasksOf(p).map(t => t.id)).toEqual([2, 3])
		expect(parentOf(child(2, 1))?.id).toBe(1)
		expect(parentOf(p)).toBeUndefined()
	})

	it('counts progress', () => {
		expect(subtaskProgress(task(1))).toBeNull()
		expect(subtaskProgress(task(1, {subtask: [task(2), task(3, {}, true)]}))).toEqual({done: 1, total: 2})
	})

	it('nests children below their parent', () => {
		const list = [child(2, 1), task(5), task(1, {subtask: [task(2)]}), child(3, 2)]
		expect(nestTasks(list).map(n => [n.task.id, n.depth])).toEqual([[5, 0], [1, 0], [2, 1], [3, 2]])
	})

	it('keeps a child on the top level when its parent is not in the list', () => {
		expect(nestTasks([child(2, 99)]).map(n => [n.task.id, n.depth])).toEqual([[2, 0]])
	})

	it('survives a parent cycle', () => {
		const a = child(1, 2)
		const b = child(2, 1)
		expect(nestTasks([a, b]).map(n => n.task.id).sort()).toEqual([1, 2])
	})
})
