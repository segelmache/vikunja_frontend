import type {Project} from '@/api/generated'
import {positionBetween} from './ordering'
import {descendantIds} from './projectTree'

export interface MovePlan {
	parent: number | null
	position: number
}

// Where a project dropped into `parentId` between its new siblings ends up, or null if that is not allowed
// (into itself or one of its own children) or nothing changes.
export function planProjectMove(projects: Project[], projectId: number, parentId: number, orderedIds: number[]): MovePlan | null {
	if (descendantIds(projects, projectId).has(parentId)) {
		return null
	}
	const i = orderedIds.indexOf(projectId)
	if (i < 0) {
		return null
	}
	const positionOf = (id: number | undefined) => id === undefined ? undefined : projects.find(p => p.id === id)?.position
	const position = positionBetween(positionOf(orderedIds[i - 1]), positionOf(orderedIds[i + 1]))
	return {parent: parentId || null, position}
}
