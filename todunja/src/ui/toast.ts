import {ref} from 'vue'

export interface Toast {
	id: number
	message: string
	kind: 'info' | 'error'
	action?: {label: string, run: () => void}
}

export const toasts = ref<Toast[]>([])
let nextId = 1

export function dismissToast(id: number): void {
	toasts.value = toasts.value.filter(t => t.id !== id)
}

export function showToast(message: string, opts: {kind?: Toast['kind'], action?: Toast['action'], timeout?: number} = {}): void {
	const id = nextId++
	toasts.value = [...toasts.value, {id, message, kind: opts.kind ?? 'info', action: opts.action}]
	setTimeout(() => dismissToast(id), opts.timeout ?? 6000)
}
