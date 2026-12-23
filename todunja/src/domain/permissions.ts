import type {Project} from '@/api/generated'

export const PERMISSION = {read: 0, write: 1, admin: 2} as const

// Missing until the project list was loaded with permissions; then nothing is offered that could fail.
const level = (project: Project | undefined) => project?.max_permission ?? PERMISSION.read

export const canWrite = (project: Project | undefined) => level(project) >= PERMISSION.write
export const canAdmin = (project: Project | undefined) => level(project) >= PERMISSION.admin
