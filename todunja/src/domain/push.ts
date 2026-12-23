export type PushSupport =
	| 'ok'
	| 'install'      // iPhone and iPad: only as an app on the home screen
	| 'unsupported'

export interface PushEnvironment {
	hasPush: boolean
	userAgent: string
	maxTouchPoints: number
	standalone: boolean
}

// iPads call themselves Macs; only they have a touch screen.
const isIos = ({userAgent, maxTouchPoints}: PushEnvironment) =>
	/iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)

export function pushSupport(env: PushEnvironment): PushSupport {
	if (isIos(env) && !env.standalone) {
		return 'install'
	}
	return env.hasPush ? 'ok' : 'unsupported'
}

// The push manager takes the server's public key as bytes, not as the base64url text it is sent in.
export function decodeKey(base64url: string): Uint8Array<ArrayBuffer> {
	const binary = atob(base64url.replace(/-/g, '+').replace(/_/g, '/'))
	return Uint8Array.from(binary, c => c.charCodeAt(0))
}

export function isSameKey(a: ArrayBuffer | null | undefined, b: Uint8Array): boolean {
	const bytes = a ? new Uint8Array(a) : new Uint8Array()
	return bytes.length === b.length && bytes.every((byte, i) => byte === b[i])
}
