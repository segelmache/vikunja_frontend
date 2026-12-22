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
