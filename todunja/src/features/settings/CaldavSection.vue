<script setup lang="ts">
import {ref} from 'vue'
import {useI18n} from 'vue-i18n'
import {useCaldavTokens, useCreateCaldavToken, useDeleteCaldavToken} from '@/api/queries/account'
import {useCurrentUser} from '@/api/queries/user'
import {showToast} from '@/ui/toast'
import {errorMessage} from './errorMessage'

const {t, locale} = useI18n()
const {data: user} = useCurrentUser()
const {data: tokens} = useCaldavTokens()
const create = useCreateCaldavToken()
const remove = useDeleteCaldavToken()

const created = ref('')
const url = () => `${location.origin}/dav/principals/${user.value?.username ?? ''}/`
const when = (iso?: string) => iso ? new Intl.DateTimeFormat(locale.value, {dateStyle: 'medium'}).format(new Date(iso)) : ''

const failed = (e: unknown) => showToast(errorMessage(e), {kind: 'error'})

async function copy(text: string) {
	try {
		await navigator.clipboard.writeText(text)
		showToast(t('settings.caldav.copied'), {timeout: 1500})
	} catch {
		// The text stays selectable on screen.
	}
}
</script>

<template>
	<div>
		<p class="note">
			{{ $t('settings.caldav.hint') }}
		</p>
		<div class="row">
			<strong>{{ $t('settings.caldav.url') }}</strong>
			<code>{{ url() }}</code>
		</div>

		<div
			v-if="created"
			class="created"
			role="status"
		>
			<p>{{ $t('settings.caldav.created') }}</p>
			<code>{{ created }}</code>
			<button @click="copy(created)">
				{{ $t('settings.caldav.copy') }}
			</button>
		</div>

		<ul>
			<li
				v-for="tk in tokens"
				:key="tk.id"
			>
				<span>{{ $t('settings.caldav.token', {when: when(tk.created)}) }}</span>
				<button
					class="danger"
					:disabled="remove.isPending.value"
					@click="remove.mutate(tk.id!, {onError: failed})"
				>
					{{ $t('settings.caldav.delete') }}
				</button>
			</li>
		</ul>
		<p
			v-if="tokens && !tokens.length"
			class="note"
		>
			{{ $t('settings.caldav.empty') }}
		</p>
		<button
			:disabled="create.isPending.value"
			@click="create.mutate(undefined, {onSuccess: tk => created = tk.token ?? '', onError: failed})"
		>
			{{ $t('settings.caldav.create') }}
		</button>
	</div>
</template>

<style scoped>
.note { margin: 0 0 0.6rem; font-size: 0.85rem; color: var(--text-muted); }
.row { display: flex; justify-content: space-between; gap: 1rem; padding: 0.8rem 0; border-bottom: 1px solid var(--border); }
code { overflow-wrap: anywhere; user-select: all; }
ul { list-style: none; margin: 0 0 1rem; padding: 0; }
li { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: 0.7rem 0; border-bottom: 1px solid var(--border); }
.created { margin: 1rem 0; padding: 0.8rem; border: 1px solid var(--accent); border-radius: 8px; }
.created code { display: block; margin: 0.4rem 0; }
button { border: 0; border-radius: 8px; padding: 0.45rem 0.9rem; background: var(--accent); color: var(--accent-contrast); font: inherit; font-weight: 600; cursor: pointer; }
button:disabled { opacity: 0.6; cursor: default; }
button.danger { background: none; border: 1px solid var(--border); color: var(--danger); font-weight: 400; }
</style>
