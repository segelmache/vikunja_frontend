import {computed, ref, watch, type Ref} from 'vue'
import {useAppFilters} from '@/api/queries/filters'
import {useLabels} from '@/api/queries/labels'
import {useProjects} from '@/api/queries/projects'
import {useSearchTasks} from '@/api/queries/search'
import {matches, normalizeQuery} from '@/domain/search'

// Projects, labels and filters are matched here; tasks are searched on the server after a short
// pause in typing.
export function useSearch(text: Ref<string>) {
	const debounced = ref('')
	let timer: ReturnType<typeof setTimeout> | undefined
	watch(text, value => {
		clearTimeout(timer)
		timer = setTimeout(() => debounced.value = normalizeQuery(value), 250)
	})

	const query = computed(() => normalizeQuery(text.value))
	const {data: allProjects} = useProjects()
	const {data: allLabels} = useLabels()
	const {filters: allFilters} = useAppFilters()
	const {data: found, isFetching} = useSearchTasks(() => debounced.value)

	const settled = computed(() => debounced.value === query.value)
	const projects = computed(() => (allProjects.value ?? []).filter(p => (p.id ?? 0) > 0 && matches(p.title, query.value)))
	const labels = computed(() => (allLabels.value ?? []).filter(l => matches(l.title, query.value)))
	const filters = computed(() => (allFilters.value ?? []).filter(f => matches(f.title, query.value)))
	const tasks = computed(() => settled.value ? found.value ?? [] : [])
	const searching = computed(() => query.value.length >= 2)
	const empty = computed(() => searching.value && !isFetching.value && settled.value
		&& ![projects, labels, filters, tasks].some(list => list.value.length))
	const projectTitle = (id: number | undefined) => allProjects.value?.find(p => p.id === id)?.title

	return {searching, empty, projects, labels, filters, tasks, projectTitle}
}
