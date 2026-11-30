<script setup lang="ts">
import {ref} from 'vue'
import {useI18n} from 'vue-i18n'
import {useChangeEmail, useChangePassword} from '@/api/queries/settings'
import {useCurrentUser} from '@/api/queries/user'
import {useSignOut} from '@/features/shell/useSignOut'
import {showToast} from '@/ui/toast'
import {errorMessage} from './errorMessage'
import FieldSection from './FieldSection.vue'

const {t} = useI18n()
const {data: user} = useCurrentUser()
const {signOut} = useSignOut()
const changeEmail = useChangeEmail()
const changePassword = useChangePassword()

const newEmail = ref('')
const emailPassword = ref('')
const oldPassword = ref('')
const newPassword = ref('')

function submitEmail() {
	changeEmail.mutate({newEmail: newEmail.value, password: emailPassword.value}, {
		onSuccess: () => {
			showToast(t('settings.account.emailRequested'))
			newEmail.value = emailPassword.value = ''
		},
		onError: e => showToast(errorMessage(e), {kind: 'error'}),
	})
}

function submitPassword() {
	changePassword.mutate({oldPassword: oldPassword.value, newPassword: newPassword.value}, {
		onSuccess: () => {
			showToast(t('settings.account.passwordChanged'))
			oldPassword.value = newPassword.value = ''
		},
		onError: e => showToast(errorMessage(e), {kind: 'error'}),
	})
}
</script>

<template>
	<FieldSection section="account">
		<div class="row">
			<strong>{{ $t('settings.account.email') }}</strong>
			<span class="muted">{{ user?.email }}</span>
		</div>

		<details>
			<summary>{{ $t('settings.account.changeEmail') }}</summary>
			<form @submit.prevent="submitEmail">
				<input
					v-model="newEmail"
					type="email"
					required
					autocomplete="email"
					:placeholder="$t('settings.account.newEmail')"
					:aria-label="$t('settings.account.newEmail')"
				>
				<input
					v-model="emailPassword"
					type="password"
					required
					autocomplete="current-password"
					:placeholder="$t('settings.account.currentPassword')"
					:aria-label="$t('settings.account.currentPassword')"
				>
				<button
					type="submit"
					:disabled="changeEmail.isPending.value"
				>
					{{ $t('common.save') }}
				</button>
			</form>
		</details>

		<details>
			<summary>{{ $t('settings.account.changePassword') }}</summary>
			<form @submit.prevent="submitPassword">
				<input
					v-model="oldPassword"
					type="password"
					required
					autocomplete="current-password"
					:placeholder="$t('settings.account.currentPassword')"
					:aria-label="$t('settings.account.currentPassword')"
				>
				<input
					v-model="newPassword"
					type="password"
					required
					minlength="8"
					autocomplete="new-password"
					:placeholder="$t('settings.account.newPassword')"
					:aria-label="$t('settings.account.newPassword')"
				>
				<button
					type="submit"
					:disabled="changePassword.isPending.value"
				>
					{{ $t('common.save') }}
				</button>
			</form>
		</details>

		<button
			class="signout"
			@click="signOut"
		>
			{{ $t('settings.account.signOut') }}
		</button>
	</FieldSection>
</template>

<style scoped>
.row { display: flex; justify-content: space-between; gap: 1rem; padding: 0.8rem 0; border-bottom: 1px solid var(--border); }
.muted { color: var(--text-muted); }
details { padding: 0.8rem 0; border-bottom: 1px solid var(--border); }
summary { cursor: pointer; font-weight: 600; }
form { display: flex; flex-direction: column; gap: 0.5rem; margin-top: 0.7rem; max-width: 22rem; }
input { border: 1px solid var(--border); border-radius: 8px; padding: 0.45rem 0.6rem; background: var(--bg); color: var(--text); font: inherit; }
button { align-self: flex-start; border: 0; border-radius: 8px; padding: 0.45rem 0.9rem; background: var(--accent); color: var(--accent-contrast); font: inherit; font-weight: 600; cursor: pointer; }
button:disabled { opacity: 0.6; cursor: default; }
.signout { margin-top: 1.2rem; background: none; border: 1px solid var(--border); color: var(--danger); }
</style>
