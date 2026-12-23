import {computed} from 'vue'
import {
	mutationOptions,
	queryOptions,
	useMutation,
	useQuery,
	type QueryClient,
} from '@tanstack/vue-query'
import {
	labelsCreate,
	patchTasksRead,
	projectTasksList,
	projectViewTasksList,
	taskLabelsCreate,
	taskLabelsDelete,
	tasksCreate,
	tasksDelete,
	tasksDuplicate,
	tasksList,
	tasksPositionUpdate,
	tasksRead,
	tasksRestore,
} from '../generated'
import type {Label, ProjectViewTasksListData, Task, TaskWritable} from '../generated'
import {fetchAllPages} from '../pagination'
import {labelKeys} from './labels'
import {projectViewsQuery} from './projectViews'
import {addDays, completedSince, NO_DATE, openOrRecentlyDone, startOfDay, todayFilter} from '@/domain/dates'
import {countTasks} from '@/domain/taskCounts'
import type {QuickAddResult} from '@/domain/quickAdd/resolve'

export const taskKeys = {
	all: ['tasks'] as const,
	lists: () => [...taskKeys.all, 'list'] as const,
	project: (projectId: number, withDone = false) => [...taskKeys.lists(), 'project', projectId, withDone ? 'with-done' : 'open'] as const,
	today: (withDone = false) => [...taskKeys.lists(), 'today', withDone ? 'with-done' : 'open'] as const,
	upcoming: () => [...taskKeys.lists(), 'upcoming'] as const,
	undated: () => [...taskKeys.lists(), 'undated'] as const,
	label: (labelId: number, withDone = false) => [...taskKeys.lists(), 'label', labelId, withDone ? 'with-done' : 'open'] as const,
	open: (withDone = false) => [...taskKeys.lists(), 'all', withDone ? 'with-done' : 'open'] as const,
	detail: (id: number) => [...taskKeys.all, 'detail', id] as const,
}

const timezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

// Loaded through the project's list view, where every task carries its hand-set `position`.
export const projectTasksQuery = (projectId: number, withDone = false) => queryOptions({
	queryKey: taskKeys.project(projectId, withDone),
	queryFn: async ({client}) => {
		const query: NonNullable<ProjectViewTasksListData['query']> = {filter: withDone ? openOrRecentlyDone(completedSince()) : 'done = false', filter_timezone: timezone(), sort_by: ['id'], order_by: ['asc'], expand: ['comment_count', 'buckets']}
		const views = await client.ensureQueryData(projectViewsQuery(projectId))
		const listView = views.find(v => v.view_kind === 'list')
		if (!listView) {
			return fetchAllPages(async page => (await projectTasksList({path: {project: projectId}, query: {page, ...query}})).data)
		}
		// Vikunja's list view has a filter of its own ("done = false" by default) that applies on top of ours,
		// so completed tasks are loaded from the project itself.
		const [listed, done] = await Promise.all([
			fetchAllPages(async page => (await projectViewTasksList({
				path: {project: projectId, view: listView.id!},
				query: {page, ...query},
			})).data),
			withDone
				? fetchAllPages(async page => (await projectTasksList({
					path: {project: projectId},
					query: {page, ...query, filter: `done = true && done_at > ${completedSince().toISOString()}`},
				})).data)
				: [],
		])
		const known = new Set(listed.map(t => t.id))
		return [...listed, ...done.filter(t => !known.has(t.id))]
	},
})

export const todayTasksQuery = (withDone = false) => queryOptions({
	queryKey: taskKeys.today(withDone),
	queryFn: () => fetchAllPages(async page => (await tasksList({
		query: {
			page,
			filter: todayFilter(new Date(), withDone),
			expand: ['comment_count'],
			sort_by: ['due_date', 'id'],
			order_by: ['asc', 'asc'],
		},
	})).data),
})

// Everything open with a due date up to `horizonDays` ahead, overdue included.
export const UPCOMING_HORIZON_DAYS = 60

export const upcomingTasksQuery = () => queryOptions({
	queryKey: taskKeys.upcoming(),
	queryFn: () => {
		const bound = addDays(startOfDay(new Date()), UPCOMING_HORIZON_DAYS).toISOString()
		return fetchAllPages(async page => (await tasksList({
			query: {
				page,
				filter: `done = false && due_date > 2000-01-01T00:00:00Z && due_date < ${bound}`,
				expand: ['comment_count'],
				sort_by: ['due_date', 'id'],
				order_by: ['asc', 'asc'],
			},
		})).data)
	},
})

// Open tasks without any date (Vikunja stores them with no due date at all).
export const undatedTasksQuery = () => queryOptions({
	queryKey: taskKeys.undated(),
	queryFn: () => fetchAllPages(async page => (await tasksList({
		query: {
			page,
			filter: 'done = false && due_date < 2000-01-01T00:00:00Z',
			filter_include_nulls: true,
			expand: ['comment_count'],
			sort_by: ['id'],
			order_by: ['asc'],
		},
	})).data),
})

export const labelTasksQuery = (labelId: number, withDone = false) => queryOptions({
	queryKey: taskKeys.label(labelId, withDone),
	queryFn: () => fetchAllPages(async page => (await tasksList({
		query: {
			page,
			filter: withDone ? `labels in ${labelId} && ${openOrRecentlyDone(completedSince())}` : `done = false && labels in ${labelId}`,
			expand: ['comment_count'],
			sort_by: ['due_date', 'id'],
			order_by: ['asc', 'asc'],
		},
	})).data),
})

// Every open task: the counts in the sidebar and the filters are worked out from this one list.
export const openTasksQuery = (withDone = false) => queryOptions({
	queryKey: taskKeys.open(withDone),
	queryFn: () => fetchAllPages(async page => (await tasksList({
		query: {
			page,
			filter: withDone ? openOrRecentlyDone(completedSince()) : 'done = false',
			expand: ['comment_count'],
			sort_by: ['due_date', 'id'],
			order_by: ['asc', 'asc'],
		},
	})).data),
})

export const taskQuery = (id: number) => queryOptions({
	queryKey: taskKeys.detail(id),
	queryFn: async () => (await tasksRead({path: {task: id}, query: {expand: ['buckets']}})).data,
})

export const useTask = (id: () => number | null) => useQuery(() => ({
	...taskQuery(id() ?? 0),
	enabled: id() !== null,
}))

export const useProjectTasks = (projectId: () => number, withDone: () => boolean = () => false) =>
	useQuery(() => projectTasksQuery(projectId(), withDone()))
export const useOpenTasks = (withDone: () => boolean = () => false, enabled: () => boolean = () => true) =>
	useQuery(() => ({...openTasksQuery(withDone()), enabled: enabled()}))
export function useTaskCounts() {
	const {data} = useOpenTasks()
	return computed(() => countTasks(data.value ?? []))
}
export const useTodayTasks = (withDone: () => boolean = () => false) => useQuery(() => todayTasksQuery(withDone()))
export const useUpcomingTasks = () => useQuery(upcomingTasksQuery())
export const useUndatedTasks = () => useQuery(undatedTasksQuery())
export const useLabelTasks = (labelId: () => number, withDone: () => boolean = () => false) =>
	useQuery(() => labelTasksQuery(labelId(), withDone()))

// --- cache helpers -------------------------------------------------------------------------

type Lists = [readonly unknown[], Task[] | undefined][]

// Other tasks carry a copy of this one in `related_tasks` (parent progress, subtask list).
function patchRelated(task: Task, id: number, patch: Partial<Task>): Task {
	const related = task.related_tasks
	if (!related || !Object.values(related).some(list => list?.some(r => r.id === id))) {
		return task
	}
	const next = Object.fromEntries(Object.entries(related).map(([kind, list]) =>
		[kind, list?.map(r => r.id === id ? {...r, ...patch} : r) ?? null]))
	return {...task, related_tasks: next}
}

function patchInLists(client: QueryClient, id: number, patch: Partial<Task>): void {
	client.setQueriesData<Task[]>({queryKey: taskKeys.lists()}, current =>
		current?.map(t => t.id === id ? {...t, ...patch} : patchRelated(t, id, patch)))
	client.setQueriesData<Task>({queryKey: [...taskKeys.all, 'detail']}, current => {
		if (!current) {
			return current
		}
		return current.id === id ? {...current, ...patch} : patchRelated(current, id, patch)
	})
}

// How long a completed task stays visible (dimmed) so it can still be undone.
const COMPLETED_VISIBLE_MS = 4000

function removeFromLists(client: QueryClient, id: number): void {
	client.setQueriesData<Task[]>({queryKey: taskKeys.lists()}, current =>
		current?.filter(t => t.id !== id))
}

const snapshotLists = (client: QueryClient): Lists => client.getQueriesData<Task[]>({queryKey: taskKeys.lists()})

function restoreLists(client: QueryClient, snapshot: Lists | undefined): void {
	snapshot?.forEach(([key, data]) => client.setQueryData(key, data))
}

// --- mutations -----------------------------------------------------------------------------

export interface UpdateTaskInput {
	id: number
	patch: Partial<TaskWritable>
	// Completing a task keeps it visible (dimmed) so it can be undone; the lists catch up later.
	keepInLists?: boolean
}

// Merge patch (RFC 7396): only the given fields change.
export const updateTaskMutationOptions = () => mutationOptions({
	mutationFn: async ({id, patch}: UpdateTaskInput) => (await patchTasksRead({
		path: {task: id},
		body: patch as never,
		headers: {'Content-Type': 'application/merge-patch+json'},
	})).data,
	onMutate: async ({id, patch}, {client}) => {
		await client.cancelQueries({queryKey: taskKeys.lists()})
		const snapshot = snapshotLists(client)
		patchInLists(client, id, patch as Partial<Task>)
		return {snapshot}
	},
	onError: (_err, _input, onMutateResult, {client}) => restoreLists(client, onMutateResult?.snapshot),
	onSuccess: (task, {id, keepInLists}, _result, {client}) => {
		patchInLists(client, id, task)
		if (keepInLists && task.done) {
			setTimeout(() => client.setQueriesData<Task[]>({
				queryKey: taskKeys.lists(),
				// Lists that show completed tasks keep it.
				predicate: q => !q.queryKey.includes('with-done'),
			}, current =>
				current?.filter(t => !(t.id === id && t.done))), COMPLETED_VISIBLE_MS)
		}
	},
	onSettled: (_data, _err, {id, keepInLists}, _result, {client}) => Promise.all([
		client.invalidateQueries({queryKey: taskKeys.lists(), refetchType: keepInLists ? 'none' : 'active'}),
		client.invalidateQueries({queryKey: taskKeys.detail(id), refetchType: 'none'}),
	]),
})

export const deleteTaskMutationOptions = () => mutationOptions({
	mutationFn: async (id: number) => {
		await tasksDelete({path: {task: id}})
	},
	onMutate: async (id, {client}) => {
		await client.cancelQueries({queryKey: taskKeys.lists()})
		const snapshot = snapshotLists(client)
		removeFromLists(client, id)
		return {snapshot}
	},
	onError: (_err, _id, onMutateResult, {client}) => restoreLists(client, onMutateResult?.snapshot),
	onSettled: (_data, _err, _id, _result, {client}) => client.invalidateQueries({queryKey: taskKeys.lists()}),
})

export const restoreTaskMutationOptions = () => mutationOptions({
	mutationFn: async (id: number) => (await tasksRestore({path: {task: id}})).data,
	onSettled: (_data, _err, _id, _result, {client}) => client.invalidateQueries({queryKey: taskKeys.lists()}),
})

export const duplicateTaskMutationOptions = () => mutationOptions({
	mutationFn: async (id: number) => (await tasksDuplicate({path: {task: id}})).data,
	onSettled: (_data, _err, _id, _result, {client}) => client.invalidateQueries({queryKey: taskKeys.lists()}),
})

export interface CreateTaskInput {
	result: QuickAddResult
	labels: Label[]
	// Create the task directly in this section (bucket of the project's Kanban view).
	bucketId?: number
}

// Two quick adds in a row may both name a label that does not exist yet; share one creation.
const pendingLabels = new Map<string, Promise<Label>>()

function ensureLabel(title: string, known: Label[]): Promise<Label> {
	const key = title.toLowerCase()
	const existing = known.find(l => l.title?.toLowerCase() === key)
	if (existing) {
		return Promise.resolve(existing)
	}
	let pending = pendingLabels.get(key)
	if (!pending) {
		pending = labelsCreate({body: {title}})
			.then(res => res.data)
			.finally(() => pendingLabels.delete(key))
		pendingLabels.set(key, pending)
	}
	return pending
}

// Vikunja puts new tasks first; like Todoist, a new task goes to the end of the manual order.
async function moveToEnd(client: QueryClient, projectId: number, task: Task): Promise<void> {
	try {
		const listView = (await client.ensureQueryData(projectViewsQuery(projectId))).find(v => v.view_kind === 'list')
		if (!listView) {
			return
		}
		const known = client.getQueryData<Task[]>(taskKeys.project(projectId)) ?? []
		const last = Math.max(0, ...known.map(t => t.position ?? 0))
		await tasksPositionUpdate({path: {task: task.id!}, body: {position: last + 65536, project_view_id: listView.id}})
	} catch {
		// The task exists either way; it just stays where Vikunja put it.
	}
}

// Creates the task, then resolves labels (creating unknown ones) and attaches them.
export const createTaskMutationOptions = () => mutationOptions({
	// Quick adds run one after another: later ones can reuse labels the earlier ones created.
	scope: {id: 'create-task'},
	mutationFn: async ({result, labels, bucketId}: CreateTaskInput, {client}) => {
		const body: TaskWritable = {
			title: result.title,
			project_id: result.projectId,
			...(bucketId ? {bucket_id: bucketId} : {}),
			...(result.dueDate ? {due_date: result.dueDate.toISOString()} : {}),
			...(result.priority ? {priority: result.priority} : {}),
			...(result.repeat ?? {}),
		}
		const task = (await tasksCreate({path: {project: result.projectId}, body})).data
		await moveToEnd(client, result.projectId, task)
		const attached: Label[] = []
		for (const title of result.labels) {
			const label = await ensureLabel(title, labels)
			// Visible to the next quick add right away, before the labels list refetches.
			client.setQueryData<Label[]>(labelKeys.list(), current =>
				current && !current.some(l => l.id === label.id) ? [...current, label] : current)
			await taskLabelsCreate({path: {task: task.id!}, body: {label_id: label.id}})
			attached.push(label)
		}
		return {...task, labels: attached.length ? attached : task.labels}
	},
	onSettled: (_data, _err, _input, _result, {client}) => Promise.all([
		client.invalidateQueries({queryKey: taskKeys.lists()}),
		client.invalidateQueries({queryKey: labelKeys.all, refetchType: 'none'}),
	]),
})

export const clearedDueDate = NO_DATE

export const addLabelMutationOptions = () => mutationOptions({
	mutationFn: async ({taskId, title, labels}: {taskId: number, title: string, labels: Label[]}) => {
		const label = await ensureLabel(title, labels)
		await taskLabelsCreate({path: {task: taskId}, body: {label_id: label.id}})
		return label
	},
	onSuccess: (label, {taskId}, _result, {client}) => {
		const add = (task: Task) => task.labels?.some(l => l.id === label.id) ? task : {...task, labels: [...(task.labels ?? []), label]}
		client.setQueriesData<Task[]>({queryKey: taskKeys.lists()}, current => current?.map(t => t.id === taskId ? add(t) : t))
		client.setQueryData<Task>(taskKeys.detail(taskId), current => current ? add(current) : current)
	},
	onSettled: (_data, _err, {taskId}, _result, {client}) => Promise.all([
		client.invalidateQueries({queryKey: taskKeys.lists(), refetchType: 'none'}),
		client.invalidateQueries({queryKey: taskKeys.detail(taskId), refetchType: 'none'}),
		client.invalidateQueries({queryKey: labelKeys.all, refetchType: 'none'}),
	]),
})

export const removeLabelMutationOptions = () => mutationOptions({
	mutationFn: async ({taskId, labelId}: {taskId: number, labelId: number}) => {
		await taskLabelsDelete({path: {task: taskId, label: labelId}})
	},
	onSuccess: (_data, {taskId, labelId}, _result, {client}) => {
		const drop = (task: Task) => ({...task, labels: (task.labels ?? []).filter(l => l.id !== labelId)})
		client.setQueriesData<Task[]>({queryKey: taskKeys.lists()}, current => current?.map(t => t.id === taskId ? drop(t) : t))
		client.setQueryData<Task>(taskKeys.detail(taskId), current => current ? drop(current) : current)
	},
	onSettled: (_data, _err, {taskId}, _result, {client}) => Promise.all([
		client.invalidateQueries({queryKey: taskKeys.lists(), refetchType: 'none'}),
		client.invalidateQueries({queryKey: taskKeys.detail(taskId), refetchType: 'none'}),
	]),
})

export const useAddLabel = () => useMutation(addLabelMutationOptions())
export const useRemoveLabel = () => useMutation(removeLabelMutationOptions())

export const useUpdateTask = () => useMutation(updateTaskMutationOptions())
export const useDeleteTask = () => useMutation(deleteTaskMutationOptions())
export const useRestoreTask = () => useMutation(restoreTaskMutationOptions())
export const useDuplicateTask = () => useMutation(duplicateTaskMutationOptions())
export const useCreateTask = () => useMutation(createTaskMutationOptions())
