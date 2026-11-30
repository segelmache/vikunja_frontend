<script setup lang="ts">
import {ref} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import {useQueryClient} from '@tanstack/vue-query'
import {login} from '@/api/auth'

const route = useRoute()
const router = useRouter()
const queryClient = useQueryClient()

const username = ref('')
const password = ref('')
const totp = ref('')
const needsTotp = ref(false)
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
			error.value = totp.value ? 'Code ungültig.' : ''
		} else if (problem.status === 412 || problem.status === 401) {
			error.value = 'Benutzername oder Passwort falsch.'
		} else {
			error.value = problem.detail ?? 'Anmeldung fehlgeschlagen.'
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
      @submit.prevent="submit"
    >
      <h1>Todunja</h1>
      <label>
        Benutzername
        <input
          v-model="username"
          autocomplete="username"
          required
          autofocus
        >
      </label>
      <label>
        Passwort
        <input
          v-model="password"
          type="password"
          autocomplete="current-password"
          required
        >
      </label>
      <label v-if="needsTotp">
        Zwei-Faktor-Code
        <input
          v-model="totp"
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
        class="btn"
        :disabled="busy"
      >
        Anmelden
      </button>
    </form>
  </main>
</template>

<style scoped>
.login { min-height: 100%; display: grid; place-items: center; padding: 1rem; background: var(--bg-sidebar); }
.card { width: min(360px, 100%); display: grid; gap: 0.9rem; background: var(--bg); padding: 2rem; border: 1px solid var(--border); border-radius: 12px; }
h1 { margin: 0 0 0.5rem; font-size: 1.5rem; color: var(--accent); }
label { display: grid; gap: 0.3rem; font-size: 0.85rem; color: var(--text-muted); }
input { padding: 0.55rem 0.7rem; border: 1px solid var(--border); border-radius: var(--radius); background: var(--bg); }
.error { margin: 0; color: var(--danger); font-size: 0.85rem; }
</style>
