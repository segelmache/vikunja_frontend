// The palette offered for projects, labels and filters (hex without "#", as Vikunja stores it).
// Names are translated under `color.<name>`.
export const COLORS = [
	['berry', 'b8255f'], ['red', 'dc4c3e'], ['orange', 'c77100'], ['yellow', 'b29104'], ['olive', '949c31'],
	['lime', '65a33a'], ['green', '369307'], ['mint', '42a393'], ['teal', '148fad'], ['sky', '319dc0'],
	['lightBlue', '6988a4'], ['blue', '4180ff'], ['grape', '692ec2'], ['violet', 'ca3fee'], ['lavender', 'a4698c'],
	['magenta', 'e05095'], ['salmon', 'c9766f'], ['charcoal', '808080'], ['grey', '999999'], ['taupe', '8f7a69'],
] as const

export type ColorName = typeof COLORS[number][0]

export const colorName = (hex: string): ColorName | undefined => COLORS.find(([, h]) => h === hex.toLowerCase())?.[0]

// A stored colour as CSS, or null without a (valid) one.
export function cssColor(hex: string | undefined): string | null {
	const value = hex?.replace(/^#/, '')
	return value && /^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(value) ? `#${value}` : null
}

// Black or white, whichever is easier to read on the given colour (WCAG relative luminance).
export function textOn(css: string): '#000000' | '#ffffff' {
	const hex = css.replace(/^#/, '')
	const full = hex.length === 3 ? [...hex].map(c => c + c).join('') : hex
	const [r, g, b] = [0, 2, 4].map(i => {
		const channel = parseInt(full.slice(i, i + 2), 16) / 255
		return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
	}) as [number, number, number]
	// 0.179 is where both have the same contrast. The palette's mid tones sit just above it and look
	// better with white, which there still reaches the 3:1 large text needs.
	return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? '#000000' : '#ffffff'
}
