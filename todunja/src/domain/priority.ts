// Vikunja: 0 unset, 1 low, 2 medium, 3 high, 4 urgent, 5 do now.
// Todunja shows four levels: P1 (red) .. P4 (none).
export type UiPriority = 1 | 2 | 3 | 4

export function toUiPriority(vikunja: number | undefined): UiPriority {
	const value = vikunja ?? 0
	if (value >= 4) {
		return 1
	}
	if (value === 3) {
		return 2
	}
	if (value === 2) {
		return 3
	}
	return 4
}

export function toVikunjaPriority(ui: UiPriority): number {
	return {1: 4, 2: 3, 3: 2, 4: 0}[ui]
}

export const PRIORITY_COLORS: Record<UiPriority, string> = {
	1: '#d1453b',
	2: '#eb8909',
	3: '#246fe0',
	4: 'var(--text-muted)',
}
