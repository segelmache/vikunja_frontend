import type {QueryClient} from '@tanstack/vue-query'
import {persistQueryClient} from '@tanstack/query-persist-client-core'
import {createSyncStoragePersister} from '@tanstack/query-sync-storage-persister'
import {projectKeys} from './queries/projects'
import {isShareView} from './session'

const KEY = 'todunja.queryCache'
const WEEK = 7 * 24 * 60 * 60 * 1000
// Bump when the shape of cached data changes; older caches are then dropped.
const BUSTER = '1'

// Only data that makes the app useful offline; search results and the like stay out.
const PERSISTED = new Set(['tasks', 'projects', 'labels', 'filters', 'user', 'project-views', 'buckets', 'comments', 'settings'])

const storage = (): Storage | undefined => {
	try {
		return window.localStorage
	} catch {
		return undefined
	}
}

// The last known data is shown right away (also offline) and refreshed in the background.
export function persistQueries(client: QueryClient): void {
	const store = storage()
	if (!store || isShareView()) {
		return
	}
	const [, restored] = persistQueryClient({
		// vue-query bundles its own copy of the core types; the object is the same QueryClient.
		queryClient: client as never,
		persister: createSyncStoragePersister({storage: store, key: KEY, throttleTime: 1000}),
		maxAge: WEEK,
		buster: BUSTER,
		dehydrateOptions: {
			shouldDehydrateQuery: q => q.state.status === 'success' && PERSISTED.has(String(q.queryKey[0])),
		},
	})
	// Projects count as fresh for a while, but someone may just have shared one or changed what we may do in it.
	void restored.then(() => client.invalidateQueries({queryKey: projectKeys.all}))
}

// Tasks must not outlive the session on a shared device.
export function clearPersistedQueries(): void {
	try {
		storage()?.removeItem(KEY)
	} catch {
		// Nothing stored, nothing to clear.
	}
}
