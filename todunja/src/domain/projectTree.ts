import type {Project} from '@/api/generated'

export interface ProjectNode {
	project: Project
	children: ProjectNode[]
}

// Pseudo projects (favorites = -1, saved filters < -1) are not part of the tree.
const isReal = (p: Project) => (p.id ?? 0) > 0

const byPosition = (a: ProjectNode, b: ProjectNode) =>
	(a.project.position ?? 0) - (b.project.position ?? 0) ||
	(a.project.id ?? 0) - (b.project.id ?? 0)

export function buildProjectTree(projects: Project[]): ProjectNode[] {
	const nodes = new Map<number, ProjectNode>()
	for (const project of projects.filter(isReal)) {
		nodes.set(project.id!, {project, children: []})
	}

	const roots: ProjectNode[] = []
	for (const node of nodes.values()) {
		const parent = node.project.parent_project_id ? nodes.get(node.project.parent_project_id) : undefined
		// An orphan (parent archived or not shared) is shown at the top level.
		;(parent ?? {children: roots}).children.push(node)
	}

	const sort = (list: ProjectNode[]) => {
		list.sort(byPosition)
		list.forEach(n => sort(n.children))
	}
	sort(roots)
	return roots
}

export const favoriteProjects = (projects: Project[]) =>
	projects.filter(p => isReal(p) && p.is_favorite && !p.is_archived)
