import type {Label} from '@/api/generated'

// Vikunja stores label colors as hex without "#".
export function labelColor(label: Pick<Label, 'hex_color'>): string | null {
	const hex = label.hex_color?.replace(/^#/, '')
	return hex && /^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(hex) ? `#${hex}` : null
}
