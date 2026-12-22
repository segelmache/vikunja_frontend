import type {Task} from '@/api/generated'

export interface TaskCounts {
	projects: Map<number, number>
	labels: Map<number, number>
}

// Open tasks per project (its own ones, not those of subprojects) and per label.
export function countTasks(tasks: Task[]): TaskCounts {
	const counts: TaskCounts = {projects: new Map(), labels: new Map()}
	const add = (map: Map<number, number>, id: number | undefined) => {
		if (id) {
			map.set(id, (map.get(id) ?? 0) + 1)
		}
	}
	for (const task of tasks.filter(t => !t.done)) {
		add(counts.projects, task.project_id)
		task.labels?.forEach(l => add(counts.labels, l.id))
	}
	return counts
}
