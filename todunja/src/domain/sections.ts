import type {Bucket, ProjectView, Task} from '@/api/generated'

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
		.sort((a, b) => a.position - b.position || a.id - b.id)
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
