import type {InjectionKey} from 'vue'
import type {ProjectMove} from './projectDrop'

export const projectMoveKey: InjectionKey<ProjectMove> = Symbol('project-move')
