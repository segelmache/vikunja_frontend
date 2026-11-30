import type {Bucket, ProjectView, Task} from '@/api/generated'
import {positionBetween} from './ordering'

// A "section" is a bucket of the project's Kanban view: Vikunja puts every task into exactly one.
export interface Section {
	id: number
	title: string
	position: number
	// Tasks without an explicit section land here; shown without a heading in lists.
	isDefault: boolean
	// Moving a task into this bucket completes it (and out of it reopens it).
	isDone: boolean
}

export function toSections(buckets: Bucket[], view: Pick<ProjectView, 'default_bucket_id' | 'done_bucket_id'>): Section[] {
	return buckets
		.filter(b => b.id !== undefined)
		.map(b => ({
			id: b.id!,
			title: b.title ?? '',
			position: b.position ?? 0,
			isDefault: b.id === view.default_bucket_id,
			isDone: b.id === view.done_bucket_id,
		}))
		// The done section is always last, wherever its stored position puts it.
		.sort((a, b) => Number(a.isDone) - Number(b.isDone) || a.position - b.position || a.id - b.id)
}

// Tasks carry their bucket per view; `buckets` is only present when requested with expand=buckets.
export function bucketIdOf(task: Task, viewId: number): number | null {
	return task.buckets?.find(b => b.project_view_id === viewId)?.id ?? null
}

export interface SectionTasks {
	section: Section
	tasks: Task[]
}

export function groupBySection(tasks: Task[], sections: Section[], viewId: number): SectionTasks[] {
	const fallback = sections.find(s => s.isDefault) ?? sections.find(s => !s.isDone) ?? sections[0]
	const byId = new Map<number, SectionTasks>(sections.map(section => [section.id, {section, tasks: []}]))
	for (const task of tasks) {
		const target = byId.get(bucketIdOf(task, viewId) ?? -1) ?? (fallback ? byId.get(fallback.id) : undefined)
		target?.tasks.push(task)
	}
	return sections.map(s => byId.get(s.id)!)
}

// New position for `section` when it moves one step up or down, or null when it cannot.
// The default section keeps the top (it has no heading) and the done section the bottom.
export function positionAfterMove(sections: Section[], section: Section, direction: 'up' | 'down'): number | null {
	const i = sections.findIndex(s => s.id === section.id)
	if (i < 0 || section.isDefault || section.isDone) {
		return null
	}
	const step = direction === 'up' ? -1 : 1
	const over = sections[i + step]
	if (!over || over.isDefault || over.isDone) {
		return null
	}
	const farther = sections[i + 2 * step]
	const beyond = farther?.isDone ? undefined : farther
	return direction === 'up'
		? positionBetween(beyond?.position, over.position)
		: positionBetween(over.position, beyond?.position)
}
