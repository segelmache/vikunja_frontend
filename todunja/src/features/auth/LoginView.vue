<script setup lang="ts">
import {t} from '@/i18n'
import {nextTick, ref, useTemplateRef} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import {useQueryClient} from '@tanstack/vue-query'
import {login} from '@/api/auth'
import AppLogo from '@/ui/AppLogo.vue'

const route = useRoute()
const router = useRouter()
const queryClient = useQueryClient()

const username = ref('')
const password = ref('')
const totp = ref('')
const needsTotp = ref(false)
const totpInput = useTemplateRef<HTMLInputElement>('totpInput')
const busy = ref(false)
const error = ref('')

async function submit() {
	busy.value = true
	error.value = ''
	try {
		await login(username.value, password.value, totp.value || undefined)
		queryClient.clear()
		await router.replace(typeof route.query.redirect === 'string' ? route.query.redirect : '/')
	} catch (e) {
		const problem = e as {status?: number, detail?: string, code?: number}
		// Vikunja answers with a dedicated error when 2FA is on and no passcode was sent.
		if (/totp|passcode/i.test(problem.detail ?? '')) {
			needsTotp.value = true
			error.value = totp.value ? t('login.badCode') : ''
			// Password managers offer the one-time code once its field has focus.
			await nextTick()
			totpInput.value?.focus()
		} else if (problem.status === 412 || problem.status === 401) {
			error.value = t('login.badCredentials')
		} else {
			error.value = problem.detail ?? t('login.failed')
		}
	} finally {
		busy.value = false
	}
}
</script>

<template>
	<main class="login">
		<form
			class="card"
			method="post"
			action="/login"
			@submit.prevent="submit"
		>
			<h1><AppLogo /></h1>
			<label>
				{{ $t('login.username') }}
				<input
					id="username"
					v-model="username"
					name="username"
					type="text"
					autocomplete="username"
					autocapitalize="none"
					spellcheck="false"
					required
					autofocus
				>
			</label>
			<label>
				{{ $t('login.password') }}
				<input
					id="password"
					v-model="password"
					name="password"
					type="password"
					autocomplete="current-password"
					required
				>
			</label>
			<label v-if="needsTotp">
				{{ $t('login.totp') }}
				<input
					id="totp"
					ref="totpInput"
					v-model="totp"
					name="totp"
					type="text"
					inputmode="numeric"
					autocomplete="one-time-code"
					required
				>
			</label>
			<p
				v-if="error"
				class="error"
				role="alert"
			>
				{{ error }}
			</p>
			<button
				type="submit"
				class="btn"
				:disabled="busy"
			>
				{{ $t('login.submit') }}
			</button>
		</form>
	</main>
</template>

<style scoped>
.login { min-height: 100%; display: grid; place-items: center; padding: 1rem; background: var(--bg-sidebar); }
.card { width: min(360px, 100%); display: grid; gap: 0.9rem; background: var(--bg); padding: 2rem; border: 1px solid var(--border); border-radius: 12px; }
h1 { width: 132px; margin: 0 auto 0.75rem; }
label { display: grid; gap: 0.3rem; font-size: 0.85rem; color: var(--text-muted); }
input { padding: 0.55rem 0.7rem; border: 1px solid var(--border); border-radius: var(--radius); background: var(--bg); }
.error { margin: 0; color: var(--danger); font-size: 0.85rem; }
</style>
