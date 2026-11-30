<script setup lang="ts">
import {computed, ref} from 'vue'
import {useQuery} from '@tanstack/vue-query'
import {useI18n} from 'vue-i18n'
import {totpQrcodeQuery, useDisableTotp, useEnableTotp, useEnrollTotp, useTotp} from '@/api/queries/settings'
import {showToast} from '@/ui/toast'
import {errorMessage} from './errorMessage'

const {t} = useI18n()
const {data: totp} = useTotp()
const enroll = useEnrollTotp()
const enable = useEnableTotp()
const disable = useDisableTotp()

// Enrolled but not confirmed yet: the secret exists and the user still has to prove the app works.
const pending = computed(() => !!totp.value && !totp.value.enabled)
const active = computed(() => totp.value?.enabled === true)
const {data: qr} = useQuery(totpQrcodeQuery(() => pending.value))

const password = ref('')
const passcode = ref('')

const done = (message: string) => () => {
	showToast(message)
	password.value = passcode.value = ''
}
const failed = (e: unknown) => showToast(errorMessage(e), {kind: 'error'})

const startSetup = () => enroll.mutate(password.value, {onSuccess: () => {
	password.value = ''
}, onError: failed})
const confirmSetup = () => enable.mutate({passcode: passcode.value, password: password.value}, {onSuccess: done(t('settings.security.enabled')), onError: failed})
const turnOff = () => disable.mutate({password: password.value, totp_passcode: passcode.value}, {onSuccess: done(t('settings.security.disabled')), onError: failed})
</script>

<template>
	<div>
		<p class="note">
			{{ $t('settings.security.hint') }}
		</p>

		<template v-if="active">
			<p><strong>{{ $t('settings.security.on') }}</strong></p>
			<form @submit.prevent="turnOff">
				<input
					v-model="password"
					type="password"
					required
					autocomplete="current-password"
					:placeholder="$t('settings.security.confirmPassword')"
					:aria-label="$t('settings.security.confirmPassword')"
				>
				<input
					v-model="passcode"
					inputmode="numeric"
					required
					autocomplete="one-time-code"
					:placeholder="$t('settings.security.passcode')"
					:aria-label="$t('settings.security.passcode')"
				>
				<button
					class="danger"
					type="submit"
					:disabled="disable.isPending.value"
				>
					{{ $t('settings.security.disable') }}
				</button>
			</form>
		</template>

		<template v-else-if="pending">
			<p>{{ $t('settings.security.scan') }}</p>
			<img
				v-if="qr"
				class="qr"
				:src="qr"
				alt=""
			>
			<p class="secret">
				{{ $t('settings.security.secret') }}: <code>{{ totp?.secret }}</code>
			</p>
			<form @submit.prevent="confirmSetup">
				<input
					v-model="password"
					type="password"
					required
					autocomplete="current-password"
					:placeholder="$t('settings.security.confirmPassword')"
					:aria-label="$t('settings.security.confirmPassword')"
				>
				<input
					v-model="passcode"
					inputmode="numeric"
					required
					autocomplete="one-time-code"
					:placeholder="$t('settings.security.passcode')"
					:aria-label="$t('settings.security.passcode')"
				>
				<button
					type="submit"
					:disabled="enable.isPending.value"
				>
					{{ $t('settings.security.enable') }}
				</button>
			</form>
		</template>

		<template v-else>
			<p>{{ $t('settings.security.off') }}</p>
			<form @submit.prevent="startSetup">
				<input
					v-model="password"
					type="password"
					required
					autocomplete="current-password"
					:placeholder="$t('settings.security.confirmPassword')"
					:aria-label="$t('settings.security.confirmPassword')"
				>
				<button
					type="submit"
					:disabled="enroll.isPending.value"
				>
					{{ $t('settings.security.setup') }}
				</button>
			</form>
			<p class="note">
				{{ $t('settings.security.localOnly') }}
			</p>
		</template>
	</div>
</template>

<style scoped>
.note { margin: 0.6rem 0; font-size: 0.85rem; color: var(--text-muted); }
form { display: flex; flex-direction: column; gap: 0.5rem; max-width: 22rem; }
input { border: 1px solid var(--border); border-radius: 8px; padding: 0.45rem 0.6rem; background: var(--bg); color: var(--text); font: inherit; }
button { align-self: flex-start; border: 0; border-radius: 8px; padding: 0.45rem 0.9rem; background: var(--accent); color: var(--accent-contrast); font: inherit; font-weight: 600; cursor: pointer; }
button:disabled { opacity: 0.6; cursor: default; }
button.danger { background: none; border: 1px solid var(--border); color: var(--danger); }
.qr { width: 11rem; height: 11rem; border: 1px solid var(--border); border-radius: 8px; }
.secret code { overflow-wrap: anywhere; }
</style>
