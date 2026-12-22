// Vikunja lists saved filters among the projects under negative ids: filter 1 is project -2
// (-1 is its favourites list). 0 means the project is not a filter.
export const savedFilterId = (projectId: number | undefined): number =>
	(projectId ?? 0) < -1 ? -projectId! - 1 : 0

export const filterProjectId = (filterId: number): number => -filterId - 1

// Text in Vikunja's own filter language ("priority >= 3") rather than a Todoist-style query.
export const isVikunjaFilter = (text: string): boolean =>
	/[\w]\s*(!=|>=|<=|=|<|>)|\w\s(not in|in|like)\s/.test(text) && !/^\s*[@#!(]*[@#]/.test(text)
