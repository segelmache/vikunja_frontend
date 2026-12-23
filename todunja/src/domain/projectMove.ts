import type {Project} from '@/api/generated'
import {positionBetween} from './ordering'
import {buildProjectTree, descendantIds, type ProjectNode} from './projectTree'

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

// Where a new project goes so that it lands directly above or below an existing one.
export function planProjectInsert(projects: Project[], siblingId: number, side: 'above' | 'below'): {parentId: number, position: number} {
	const find = (nodes: ProjectNode[], parentId: number): {siblings: ProjectNode[], parentId: number} | undefined => {
		if (nodes.some(n => n.project.id === siblingId)) {
			return {siblings: nodes, parentId}
		}
		for (const node of nodes) {
			const found = find(node.children, node.project.id!)
			if (found) {
				return found
			}
		}
	}
	const {siblings, parentId} = find(buildProjectTree(projects), 0) ?? {siblings: [], parentId: 0}
	const index = siblings.findIndex(n => n.project.id === siblingId) + (side === 'below' ? 1 : 0)
	return {parentId, position: positionBetween(siblings[index - 1]?.project.position, siblings[index]?.project.position)}
}
