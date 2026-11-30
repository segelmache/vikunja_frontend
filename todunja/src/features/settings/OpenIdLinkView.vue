<script setup lang="ts">
import {computed, onMounted, ref} from 'vue'
import {useI18n} from 'vue-i18n'
import {useRoute, useRouter} from 'vue-router'
import {useLinkIdentity, usePreviewIdentity} from '@/api/queries/account'
import {useTotp} from '@/api/queries/settings'
import {consumeLinkingState, redirectUrlFor} from '@/domain/openid'
import {showToast} from '@/ui/toast'
import {errorMessage} from './errorMessage'

// Where the provider sends the user back to after "Link <provider>" in the settings.
const {t} = useI18n()
const route = useRoute()
const router = useRouter()
const preview = usePreviewIdentity()
const link = useLinkIdentity()
const {data: totp} = useTotp()

const provider = String(route.params.provider)
const code = typeof route.query.code === 'string' ? route.query.code : ''
const error = ref('')
const account = ref('')
const password = ref('')
const passcode = ref('')
const needsTotp = computed(() => totp.value?.enabled === true)

const callback = () => ({provider, code, redirectUrl: redirectUrlFor(provider)})
const toSettings = () => router.replace({name: 'settings', params: {section: 'linked'}})

onMounted(() => {
	if (route.query.error !== undefined) {
		consumeLinkingState(route.query.state)
		error.value = typeof route.query.message === 'string' ? route.query.message : t('settings.linked.providerError')
		return
	}
	if (!consumeLinkingState(route.query.state) || !code) {
		error.value = t('settings.linked.stateError')
		return
	}
	preview.mutate(callback(), {
		onSuccess: data => {
			account.value = data.account ?? ''
		},
		onError: e => {
			error.value = errorMessage(e)
		},
	})
})

function confirmLink() {
	link.mutate({...callback(), password: password.value, totpPasscode: needsTotp.value ? passcode.value : undefined}, {
		onSuccess: () => {
			showToast(t('settings.linked.linkedOk'))
			void toSettings()
		},
		onError: e => showToast(errorMessage(e), {kind: 'error'}),
	})
}
</script>

<template>
	<section class="link">
		<h1>{{ $t('settings.linked.confirmTitle') }}</h1>
		<p
			v-if="error"
			class="error"
			role="alert"
		>
			{{ error }}
		</p>
		<form
			v-else-if="account"
			@submit.prevent="confirmLink"
		>
			<p><strong>{{ $t('settings.linked.confirmAccount', {account}) }}</strong></p>
			<input
				v-model="password"
				type="password"
				required
				autocomplete="current-password"
				:placeholder="$t('settings.linked.password')"
				:aria-label="$t('settings.linked.password')"
			>
			<input
				v-if="needsTotp"
				v-model="passcode"
				inputmode="numeric"
				required
				autocomplete="one-time-code"
				:placeholder="$t('settings.linked.totp')"
				:aria-label="$t('settings.linked.totp')"
			>
			<button
				type="submit"
				:disabled="link.isPending.value"
			>
				{{ $t('settings.linked.confirm') }}
			</button>
		</form>
		<p v-else>
			{{ $t('common.loading') }}
		</p>
		<RouterLink :to="{name: 'settings', params: {section: 'linked'}}">
			{{ $t('settings.linked.back') }}
		</RouterLink>
	</section>
</template>

<style scoped>
h1 { margin: 0 0 1rem; font-size: 1.6rem; }
form { display: flex; flex-direction: column; gap: 0.5rem; max-width: 22rem; margin-bottom: 1rem; }
input { border: 1px solid var(--border); border-radius: 8px; padding: 0.45rem 0.6rem; background: var(--bg); color: var(--text); font: inherit; }
button { align-self: flex-start; border: 0; border-radius: 8px; padding: 0.45rem 0.9rem; background: var(--accent); color: var(--accent-contrast); font: inherit; font-weight: 600; cursor: pointer; }
button:disabled { opacity: 0.6; cursor: default; }
.error { color: var(--danger); }
a { color: var(--accent); }
</style>
