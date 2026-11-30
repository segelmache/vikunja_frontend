<script setup lang="ts">
import {computed, ref} from 'vue'
import {useI18n} from 'vue-i18n'
import {useCancelDeletion, useDownloadExport, useExportStatus, useRequestDeletion, useRequestExport} from '@/api/queries/account'
import {useCurrentUser} from '@/api/queries/user'
import {showToast} from '@/ui/toast'
import {errorMessage} from './errorMessage'

const {t, locale} = useI18n()
const {data: user} = useCurrentUser()
const {data: exported} = useExportStatus()
const requestExport = useRequestExport()
const download = useDownloadExport()
const requestDeletion = useRequestDeletion()
const cancelDeletion = useCancelDeletion()

const exportPassword = ref('')
const deletePassword = ref('')

const date = (iso?: string) => iso ? new Intl.DateTimeFormat(locale.value, {dateStyle: 'medium'}).format(new Date(iso)) : ''
const megabytes = (bytes = 0) => `${(bytes / 1_048_576).toFixed(1)} MB`
const scheduled = computed(() => user.value?.deletion_scheduled_at)

const failed = (e: unknown) => showToast(errorMessage(e), {kind: 'error'})

function submitExport() {
	const done = () => {
		exportPassword.value = ''
	}
	if (exported.value) {
		download.mutate(exportPassword.value, {onSuccess: done, onError: failed})
	} else {
		requestExport.mutate(exportPassword.value, {onSuccess: () => {
			done()
			showToast(t('settings.data.requested'))
		}, onError: failed})
	}
}

function submitDeletion() {
	const done = (message: string) => () => {
		deletePassword.value = ''
		showToast(message)
	}
	if (scheduled.value) {
		cancelDeletion.mutate(deletePassword.value, {onSuccess: done(t('settings.data.cancelled')), onError: failed})
	} else {
		requestDeletion.mutate(deletePassword.value, {onSuccess: done(t('settings.data.deleteRequested')), onError: failed})
	}
}
</script>

<template>
	<div>
		<h3>{{ $t('settings.data.exportTitle') }}</h3>
		<p class="note">
			{{ $t('settings.data.exportHint') }}
		</p>
		<p v-if="exported">
			<strong>{{ $t('settings.data.ready', {when: date(exported.created), size: megabytes(exported.size)}) }}</strong><br>
			<span class="note">{{ $t('settings.data.expires', {when: date(exported.expires)}) }}</span>
		</p>
		<form @submit.prevent="submitExport">
			<input
				v-model="exportPassword"
				type="password"
				required
				autocomplete="current-password"
				:placeholder="$t('settings.data.password')"
				:aria-label="$t('settings.data.password')"
			>
			<div class="buttons">
				<button
					type="submit"
					:disabled="download.isPending.value || requestExport.isPending.value"
				>
					{{ exported ? $t('settings.data.download') : $t('settings.data.request') }}
				</button>
			</div>
		</form>

		<h3>{{ $t('settings.data.deleteTitle') }}</h3>
		<p class="note">
			{{ $t('settings.data.deleteHint') }}
		</p>
		<p v-if="scheduled">
			<strong>{{ $t('settings.data.scheduled', {when: date(scheduled)}) }}</strong>
		</p>
		<form @submit.prevent="submitDeletion">
			<input
				v-model="deletePassword"
				type="password"
				required
				autocomplete="current-password"
				:placeholder="$t('settings.data.password')"
				:aria-label="$t('settings.data.password')"
			>
			<div class="buttons">
				<button
					type="submit"
					:class="{danger: !scheduled}"
					:disabled="requestDeletion.isPending.value || cancelDeletion.isPending.value"
				>
					{{ scheduled ? $t('settings.data.cancel') : $t('settings.data.deleteRequest') }}
				</button>
			</div>
		</form>
	</div>
</template>

<style scoped>
h3 { margin: 1.5rem 0 0.3rem; font-size: 1rem; }
h3:first-child { margin-top: 0; }
.note { margin: 0 0 0.6rem; font-size: 0.85rem; color: var(--text-muted); }
form { display: flex; flex-direction: column; gap: 0.5rem; max-width: 22rem; }
input { border: 1px solid var(--border); border-radius: 8px; padding: 0.45rem 0.6rem; background: var(--bg); color: var(--text); font: inherit; }
button { border: 0; border-radius: 8px; padding: 0.45rem 0.9rem; background: var(--accent); color: var(--accent-contrast); font: inherit; font-weight: 600; cursor: pointer; }
button:disabled { opacity: 0.6; cursor: default; }
button.danger { background: none; border: 1px solid var(--border); color: var(--danger); }
</style>
