import {computed, type Ref} from 'vue'
import type {Task} from '@/api/generated'
import {useProjects} from '@/api/queries/projects'
import {filterTasks, groupTasks, sortTasksBy, type ViewOptions} from '@/domain/viewOptions'

// Applies a view's display options (filter, sort, grouping) to its loaded tasks.
// The options come first because they decide what the view loads (completed tasks or not).
export function useTaskView(tasks: () => Task[] | undefined, options: Ref<ViewOptions>) {
	const {data: projects} = useProjects()

	const visible = computed(() => sortTasksBy(filterTasks(tasks() ?? [], options.value), options.value))
	const sections = computed(() => groupTasks(visible.value, options.value.groupBy, {projects: projects.value ?? []}))
	const openCount = computed(() => (tasks() ?? []).filter(t => !t.done).length)
	const sorter = (list: Task[]) => sortTasksBy(list, options.value)

	return {visible, sections, openCount, sorter}
}
