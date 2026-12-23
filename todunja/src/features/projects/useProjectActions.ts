import {useRoute, useRouter} from 'vue-router'
import type {Project} from '@/api/generated'
import {useDeleteProject, useDuplicateProject, useRestoreProject, useUpdateProject} from '@/api/queries/projects'
import {t} from '@/i18n'
import {showToast} from '@/ui/toast'

// User-facing project operations, with an undo toast where it makes sense.
export function useProjectActions() {
	const route = useRoute()
	const router = useRouter()
	const update = useUpdateProject()
	const del = useDeleteProject()
	const restore = useRestoreProject()
	const copy = useDuplicateProject()

	// Only leaves the page if it is the one of the project that just went away.
	function leave(project: Project) {
		if (route.name === 'project' && Number(route.params.id) === project.id) {
			void router.push({name: 'inbox'})
		}
	}

	function setFavorite(project: Project, favorite: boolean) {
		update.mutate({project, changes: {is_favorite: favorite}})
	}

	function archive(project: Project) {
		update.mutate({project, changes: {is_archived: true}})
		leave(project)
		showToast(t('project.archived', {title: project.title}), {action: {label: t('common.undo'), run: () => update.mutate({project, changes: {is_archived: false}})}})
	}

	function remove(project: Project) {
		del.mutate(project.id!, {
			onSuccess: () => showToast(t('project.deleted', {title: project.title}), {action: {label: t('common.undo'), run: () => restore.mutate(project.id!)}}),
		})
		leave(project)
	}

	// The copy lands next to the original if its parent is one we may write to.
	function duplicate(project: Project, parentId: number | undefined) {
		copy.mutate({id: project.id!, parentId}, {
			onSuccess: created => showToast(t('project.duplicated', {title: project.title}), created
				? {action: {label: t('share.open'), run: () => void router.push({name: 'project', params: {id: created.id}})}}
				: {}),
		})
	}

	return {setFavorite, archive, remove, duplicate}
}
