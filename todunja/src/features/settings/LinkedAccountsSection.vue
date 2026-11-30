<script setup lang="ts">
import {computed, ref} from 'vue'
import {useI18n} from 'vue-i18n'
import {useIdentities, useInstance, useUnlinkIdentity} from '@/api/queries/account'
import {useTotp} from '@/api/queries/settings'
import {redirectUrlFor, startLinking} from '@/domain/openid'
import {showToast} from '@/ui/toast'
import {errorMessage} from './errorMessage'

const {t, locale} = useI18n()
const {data: instance} = useInstance()
const {data: identities} = useIdentities()
const {data: totp} = useTotp()
const unlink = useUnlinkIdentity()

const providers = computed(() => instance.value?.auth?.openid_connect?.providers ?? [])
const unlinked = computed(() => {
	const linked = new Set((identities.value ?? []).map(i => i.provider_key))
	return providers.value.filter(p => !linked.has(p.key))
})
const needsTotp = computed(() => totp.value?.enabled === true)

const when = (iso?: string) => iso ? new Intl.DateTimeFormat(locale.value, {dateStyle: 'medium'}).format(new Date(iso)) : ''

const target = ref<number | null>(null)
const password = ref('')
const passcode = ref('')

function submit(id: number) {
	unlink.mutate({id, password: password.value, totpPasscode: needsTotp.value ? passcode.value : undefined}, {
		onSuccess: () => {
			target.value = null
			password.value = passcode.value = ''
			showToast(t('settings.linked.unlinked'))
		},
		onError: e => showToast(errorMessage(e), {kind: 'error'}),
	})
}
</script>

<template>
	<div>
		<p class="note">
			{{ $t('settings.linked.hint') }}
		</p>

		<ul>
			<li
				v-for="i in identities"
				:key="i.id"
			>
				<div class="line">
					<div>
						<strong>{{ i.provider_name || i.issuer }}</strong>
						<p class="muted">
							{{ $t('settings.linked.since', {when: when(i.created)}) }}
						</p>
					</div>
					<button
						class="danger"
						:aria-label="$t('settings.linked.unlinkFor', {provider: i.provider_name || i.issuer})"
						@click="target = target === i.id ? null : i.id!"
					>
						{{ $t('settings.linked.unlink') }}
					</button>
				</div>
				<form
					v-if="target === i.id"
					@submit.prevent="submit(i.id!)"
				>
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
						class="primary"
						:disabled="unlink.isPending.value"
					>
						{{ $t('settings.linked.unlink') }}
					</button>
				</form>
			</li>
		</ul>
		<p
			v-if="identities && !identities.length"
			class="note"
		>
			{{ $t('settings.linked.none') }}
		</p>

		<div
			v-for="p in unlinked"
			:key="p.key"
			class="link"
		>
			<button
				class="primary"
				@click="startLinking(p)"
			>
				{{ $t('settings.linked.link', {provider: p.name || p.key}) }}
			</button>
			<p class="muted">
				{{ $t('settings.linked.redirectHint', {url: redirectUrlFor(p.key ?? '')}) }}
			</p>
		</div>
	</div>
</template>

<style scoped>
.note { margin: 0 0 0.6rem; font-size: 0.85rem; color: var(--text-muted); }
.muted { margin: 0.2rem 0 0; font-size: 0.82rem; color: var(--text-muted); overflow-wrap: anywhere; }
ul { list-style: none; margin: 0 0 1rem; padding: 0; }
li { padding: 0.8rem 0; border-bottom: 1px solid var(--border); }
.line { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
form { display: flex; flex-direction: column; gap: 0.5rem; max-width: 22rem; margin-top: 0.7rem; }
input { border: 1px solid var(--border); border-radius: 8px; padding: 0.45rem 0.6rem; background: var(--bg); color: var(--text); font: inherit; }
.link { margin-top: 1rem; }
button { background: none; border: 1px solid var(--border); border-radius: 8px; padding: 0.35rem 0.7rem; color: inherit; font: inherit; cursor: pointer; }
button.danger { color: var(--danger); }
button.primary { align-self: flex-start; border: 0; padding: 0.45rem 0.9rem; background: var(--accent); color: var(--accent-contrast); font-weight: 600; }
button:disabled { opacity: 0.6; cursor: default; }
</style>
