// The deployment may name the address of Vikunja's own interface; anything but a web address is ignored.
export function parseNativeUrl(config: unknown): string | null {
	const value = (config as {nativeUrl?: unknown} | null)?.nativeUrl
	if (typeof value !== 'string' || !/^https?:\/\//i.test(value) || !URL.canParse(value)) {
		return null
	}
	return value
}
