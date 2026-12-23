import {t} from '@/i18n'
import {showToast} from './toast'

// Without clipboard access (no HTTPS) the link is shown instead, so it can be copied by hand.
export async function copyLink(url: string): Promise<void> {
	try {
		await navigator.clipboard.writeText(url)
		showToast(t('share.copied'))
	} catch {
		showToast(url)
	}
}
