import type {Task} from '@/api/generated'
import {useCreateSection, useDeleteSection, useMoveSection, useMoveTask, useRenameSection} from '@/api/queries/sections'
import {bucketIdOf, positionAfterMove, type Section} from '@/domain/sections'
import {showToast} from '@/ui/toast'

export interface SectionContext {
	projectId: number
	viewId: number | undefined
	sections: Section[]
	tasks?: Task[]
}

export function useSectionActions(ctx: () => SectionContext) {
	const create = useCreateSection()
	const rename = useRenameSection()
	const remove = useDeleteSection()
	const move = useMoveTask()
	const moveSectionMutation = useMoveSection()

	function moveTask(task: Task, toSectionId: number) {
		const {projectId, viewId, sections} = ctx()
		if (!viewId || !task.id) {
			return
		}
		const to = sections.find(s => s.id === toSectionId)
		const currentId = bucketIdOf(task, viewId) ?? sections.find(s => s.isDefault)?.id
		if (!to || currentId === toSectionId) {
			return
		}
		move.mutate({
			projectId,
			viewId,
			taskId: task.id,
			bucketId: toSectionId,
			toDone: to.isDone,
			fromDone: sections.find(s => s.id === currentId)?.isDone ?? false,
		})
	}

	function dropTask(taskId: number, toSectionId: number) {
		const task = ctx().tasks?.find(t => t.id === taskId)
		if (task) {
			moveTask(task, toSectionId)
		}
	}

	function addSection(title: string) {
		const {projectId, viewId} = ctx()
		if (viewId && title.trim()) {
			create.mutate({projectId, viewId, title: title.trim()})
		}
	}

	function renameSection(section: Section, title: string) {
		const {projectId, viewId} = ctx()
		const next = title.trim()
		if (viewId && next && next !== section.title) {
			// The bucket is sent whole (PUT), so only title, position and id need to be right.
			rename.mutate({projectId, viewId, bucket: {id: section.id, title: section.title, position: section.position}, title: next})
		}
	}

	function canMoveSection(section: Section, direction: 'up' | 'down'): boolean {
		return positionAfterMove(ctx().sections, section, direction) !== null
	}

	function moveSection(section: Section, direction: 'up' | 'down') {
		const {projectId, viewId, sections} = ctx()
		const position = positionAfterMove(sections, section, direction)
		if (viewId && position !== null) {
			moveSectionMutation.mutate({projectId, viewId, bucket: {id: section.id, title: section.title, position: section.position}, position})
		}
	}

	function deleteSection(section: Section) {
		const {projectId, viewId} = ctx()
		if (viewId) {
			remove.mutate({projectId, viewId, bucketId: section.id}, {
				onSuccess: () => showToast(`Abschnitt „${section.title}“ gelöscht. Seine Aufgaben liegen jetzt im Standard-Abschnitt.`),
			})
		}
	}

	return {moveTask, dropTask, addSection, renameSection, deleteSection, moveSection, canMoveSection}
}
