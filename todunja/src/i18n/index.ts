import {createI18n} from 'vue-i18n'
import {de} from './de'
import {en} from './en'

export type Locale = 'de' | 'en'
// What the user picks; "auto" follows the browser.
export type LocaleSetting = 'auto' | Locale

export const LOCALES: Locale[] = ['de', 'en']
export const LOCALE_SETTINGS: LocaleSetting[] = ['auto', 'de', 'en']

const KEY = 'todunja.locale'

export const resolveLocale = (setting: unknown, browser: string | undefined = typeof navigator === 'undefined' ? undefined : navigator.language): Locale =>
	setting === 'de' || setting === 'en' ? setting : (browser ?? '').toLowerCase().startsWith('de') ? 'de' : 'en'

// Remembered between visits so the first paint (and the login page) is already in the right language.
function remembered(): LocaleSetting {
	try {
		const value = localStorage.getItem(KEY)
		return value === 'de' || value === 'en' ? value : 'auto'
	} catch {
		return 'auto'
	}
}

export const i18n = createI18n({
	legacy: false,
	locale: resolveLocale(remembered()),
	fallbackLocale: 'de',
	messages: {de, en},
})

export const currentLocale = (): Locale => i18n.global.locale.value as Locale

// Reads the active locale, so anything rendering it updates when the language changes.
export const t = i18n.global.t

export function applyLocaleSetting(setting: LocaleSetting): void {
	const locale = resolveLocale(setting)
	i18n.global.locale.value = locale
	if (typeof document !== 'undefined') {
		document.documentElement.lang = locale
	}
	try {
		localStorage.setItem(KEY, setting)
	} catch {
		// Not remembered in private mode; the setting is still stored with the account.
	}
}

// Translate in an explicit locale (pure helpers take one so they stay testable).
export const tIn = (locale: string, key: string, params: Record<string, unknown> = {}, count?: number): string =>
	count === undefined
		? i18n.global.t(key, params, {locale: locale as Locale})
		: i18n.global.t(key, params, {locale: locale as Locale, plural: count})
