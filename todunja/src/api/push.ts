import {decodeKey, isSameKey, pushSupport, type PushSupport} from '@/domain/push'
import {i18n} from '@/i18n'
import {client} from './generated/client.gen'
import {isLoggedIn, isShareView} from './session'

// Talks to Todunja's own push service (`push/`), which sits next to Vikunja on the same origin.
// The shared API client is used for its session handling.
const request = {baseUrl: '', throwOnError: true} as const

// Whether this device wants the daily overdue message. The push service keeps the choice, but does not hand it out.
const OVERDUE_KEY = 'todunja.push.overdue'

export interface PushState {
	support: PushSupport
	permission: NotificationPermission
	subscribed: boolean
	overdue: boolean
}

function wantsOverdue(): boolean {
	return localStorage.getItem(OVERDUE_KEY) !== 'false'
}

export function detectSupport(): PushSupport {
	return pushSupport({
		hasPush: 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
		userAgent: navigator.userAgent,
		maxTouchPoints: navigator.maxTouchPoints,
		standalone: window.matchMedia('(display-mode: standalone)').matches,
	})
}

async function currentSubscription(): Promise<PushSubscription | null> {
	if (detectSupport() !== 'ok') {
		return null
	}
	const registration = await navigator.serviceWorker.getRegistration()
	return await registration?.pushManager.getSubscription() ?? null
}

// Null when the server runs without the push service (its nginx or the app's HTML answers instead).
export async function fetchPushKey(): Promise<string | null> {
	const response = await fetch('/push/config')
	const config = response.ok ? await response.json().catch(() => null) as {publicKey?: unknown} | null : null
	return typeof config?.publicKey === 'string' ? config.publicKey : null
}

export async function readPushState(): Promise<PushState> {
	const support = detectSupport()
	return {
		support,
		permission: support === 'ok' ? Notification.permission : 'default',
		subscribed: await currentSubscription() !== null,
		overdue: wantsOverdue(),
	}
}

async function register(subscription: PushSubscription): Promise<void> {
	await client.put({
		...request,
		url: '/push/subscription',
		headers: {'Content-Type': 'application/json'},
		body: {
			subscription: subscription.toJSON(),
			locale: i18n.global.locale.value,
			timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
			overdue: wantsOverdue(),
		},
	})
}

async function subscribe(publicKey: string): Promise<PushSubscription> {
	const {pushManager} = await navigator.serviceWorker.ready
	const key = decodeKey(publicKey)
	const existing = await pushManager.getSubscription()
	if (existing && isSameKey(existing.options.applicationServerKey, key)) {
		return existing
	}
	// Made for another key (the push service was set up anew): it would never receive anything.
	await existing?.unsubscribe()
	return pushManager.subscribe({userVisibleOnly: true, applicationServerKey: key})
}

// Has to be called from a tap: browsers only show the permission question then.
export async function enablePush(publicKey: string): Promise<void> {
	if (await Notification.requestPermission() !== 'granted') {
		return
	}
	const subscription = await subscribe(publicKey)
	try {
		await register(subscription)
	} catch (e) {
		// Otherwise the switch would be on without the server knowing this device.
		await subscription.unsubscribe()
		throw e
	}
}

export async function disablePush(): Promise<void> {
	const subscription = await currentSubscription()
	if (!subscription) {
		return
	}
	// First here: once unsubscribed, the push service drops the device even if the server call fails.
	await subscription.unsubscribe()
	await client.delete({
		...request,
		url: '/push/subscription',
		headers: {'Content-Type': 'application/json'},
		body: {endpoint: subscription.endpoint},
	})
}

export async function setPushOverdue(value: boolean): Promise<void> {
	const before = wantsOverdue()
	localStorage.setItem(OVERDUE_KEY, String(value))
	try {
		const subscription = await currentSubscription()
		if (subscription) {
			await register(subscription)
		}
	} catch (e) {
		localStorage.setItem(OVERDUE_KEY, String(before))
		throw e
	}
}

export async function sendTestPush(): Promise<void> {
	const subscription = await currentSubscription()
	await client.post({
		...request,
		url: '/push/test',
		headers: {'Content-Type': 'application/json'},
		body: {endpoint: subscription?.endpoint},
	})
}

// On every start: browsers replace subscriptions now and then, and the language or time zone may have changed.
export async function refreshPush(): Promise<void> {
	if (!isLoggedIn() || isShareView() || detectSupport() !== 'ok' || Notification.permission !== 'granted') {
		return
	}
	if (!await currentSubscription()) {
		return
	}
	const publicKey = await fetchPushKey()
	if (publicKey) {
		await register(await subscribe(publicKey))
	}
}
