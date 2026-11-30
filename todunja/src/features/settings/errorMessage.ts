import {t} from '@/i18n'

// The API throws its error body ({detail, ...}); anything else gets a generic text.
export function errorMessage(e: unknown): string {
	if (typeof e === 'object' && e !== null && 'detail' in e && typeof e.detail === 'string' && e.detail) {
		return e.detail
	}
	return t('settings.saveFailed')
}
