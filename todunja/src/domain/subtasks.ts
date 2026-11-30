import type {Task} from '@/api/generated'

// Vikunja stores both directions of a relation: the parent has `subtask`, the child `parenttask`.
const relatedOf = (task: Task, kind: string): Task[] => task.related_tasks?.[kind] ?? []

export const subtasksOf = (task: Task): Task[] => relatedOf(task, 'subtask')
export const parentOf = (task: Task): Task | undefined => relatedOf(task, 'parenttask')[0]

export interface SubtaskProgress {
	done: number
	total: number
}

export function subtaskProgress(task: Task): SubtaskProgress | null {
	const subtasks = subtasksOf(task)
	if (!subtasks.length) {
		return null
	}
	return {done: subtasks.filter(t => t.done).length, total: subtasks.length}
}

export interface NestedTask {
	task: Task
	depth: number
}

// Puts every task whose parent is in the same list directly below that parent. A task whose
// parent is somewhere else (another day, another project) stays at the top level of its list.
export function nestTasks(tasks: Task[]): NestedTask[] {
	const ids = new Set(tasks.map(t => t.id))
	const childrenOf = new Map<number, Task[]>()
	const roots: Task[] = []
	for (const task of tasks) {
		const parentId = parentOf(task)?.id
		if (parentId !== undefined && parentId !== task.id && ids.has(parentId)) {
			childrenOf.set(parentId, [...(childrenOf.get(parentId) ?? []), task])
		} else {
			roots.push(task)
		}
	}
	const out: NestedTask[] = []
	const seen = new Set<number>()
	const visit = (task: Task, depth: number) => {
		if (seen.has(task.id!)) {
			return
		}
		seen.add(task.id!)
		out.push({task, depth})
		childrenOf.get(task.id!)?.forEach(child => visit(child, depth + 1))
	}
	roots.forEach(task => visit(task, 0))
	// Only reachable through a parent cycle; never drop a task.
	tasks.forEach(task => visit(task, 0))
	return out
}
