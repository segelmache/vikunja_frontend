<script setup lang="ts">
import {onMounted, ref} from 'vue'
import {useRoute} from 'vue-router'
import {authLinkShare} from '@/api/generated'
import AppLogo from '@/ui/AppLogo.vue'
import {SHARED_PATH, setLinkShare} from '@/api/session'

// /share/<hash>/auth: trades the link's hash (and password, if it has one) for a token that only
// opens the shared project.
const route = useRoute()
const hash = String(route.params.hash)

const password = ref('')
const needsPassword = ref(false)
const busy = ref(true)
const error = ref('')

async function authenticate() {
	busy.value = true
	error.value = ''
	try {
		const {data} = await authLinkShare({
			path: {share: hash},
			body: password.value ? {password: password.value} : {},
		})
		if (!data.token || !data.project_id) {
			throw new Error('invalid')
		}
		setLinkShare({token: data.token, projectId: data.project_id, permission: data.permission ?? 0})
		// A full navigation: the shared area picks its token from the address on load.
		window.location.replace(SHARED_PATH)
	} catch (e) {
		const status = (e as {status?: number}).status
		needsPassword.value = status === 401 || status === 412 || needsPassword.value
		error.value = needsPassword.value && password.value ? 'wrong' : needsPassword.value ? '' : 'invalid'
		busy.value = false
	}
}

onMounted(authenticate)
</script>

<template>
	<main class="auth">
		<AppLogo class="logo" />
		<p v-if="busy">
			{{ $t('common.loading') }}
		</p>
		<form
			v-else-if="needsPassword"
			@submit.prevent="authenticate"
		>
			<h1>{{ $t('share.passwordHeading') }}</h1>
			<input
				v-model="password"
				type="password"
				:aria-label="$t('share.password')"
				:placeholder="$t('share.password')"
				autofocus
			>
			<p
				v-if="error"
				class="err"
			>
				{{ $t('share.wrongPassword') }}
			</p>
			<button type="submit">
				{{ $t('share.open') }}
			</button>
		</form>
		<p
			v-else
			class="err"
		>
			{{ $t('share.invalidLink') }}
		</p>
	</main>
</template>

<style scoped>
.auth { max-width: 340px; margin: 16vh auto 0; padding: 0 1.25rem; text-align: center; }
.logo { height: 7rem; margin: 0 auto 2rem; }
form { display: grid; gap: 0.8rem; }
h1 { font-size: 1.1rem; margin: 0; }
input { border: 1px solid var(--border); border-radius: 8px; padding: 0.5rem 0.6rem; background: var(--bg); color: var(--text); font: inherit; }
button { background: var(--accent); color: var(--accent-contrast); border: 0; border-radius: 8px; padding: 0.55rem; cursor: pointer; font: inherit; }
.err { color: var(--danger); margin: 0; }
</style>
