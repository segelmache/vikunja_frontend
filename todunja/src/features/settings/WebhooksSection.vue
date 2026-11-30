<script setup lang="ts">
import {ref} from 'vue'
import {useI18n} from 'vue-i18n'
import {useCreateWebhook, useDeleteWebhook, useWebhookEvents, useWebhooks} from '@/api/queries/account'
import {showToast} from '@/ui/toast'
import {errorMessage} from './errorMessage'

const {t} = useI18n()
const {data: webhooks} = useWebhooks()
const {data: events} = useWebhookEvents()
const create = useCreateWebhook()
const remove = useDeleteWebhook()

const targetUrl = ref('')
const secret = ref('')
const chosen = ref<string[]>([])

const failed = (e: unknown) => showToast(errorMessage(e), {kind: 'error'})

function submit() {
	if (!chosen.value.length) {
		showToast(t('settings.webhooks.noEvents'), {kind: 'error'})
		return
	}
	create.mutate({targetUrl: targetUrl.value, events: chosen.value, secret: secret.value}, {
		onSuccess: () => {
			targetUrl.value = secret.value = ''
			chosen.value = []
		},
		onError: failed,
	})
}
</script>

<template>
	<div>
		<p class="note">
			{{ $t('settings.webhooks.hint') }}
		</p>
		<ul>
			<li
				v-for="w in webhooks"
				:key="w.id"
			>
				<div>
					<strong>{{ w.target_url }}</strong>
					<p class="muted">
						{{ (w.events ?? []).join(', ') }}
					</p>
				</div>
				<button
					class="danger"
					:disabled="remove.isPending.value"
					@click="remove.mutate(w.id!, {onError: failed})"
				>
					{{ $t('settings.webhooks.delete') }}
				</button>
			</li>
		</ul>
		<p
			v-if="webhooks && !webhooks.length"
			class="note"
		>
			{{ $t('settings.webhooks.empty') }}
		</p>

		<details>
			<summary>{{ $t('settings.webhooks.create') }}</summary>
			<form @submit.prevent="submit">
				<input
					v-model="targetUrl"
					type="url"
					required
					:placeholder="$t('settings.webhooks.url')"
					:aria-label="$t('settings.webhooks.url')"
				>
				<input
					v-model="secret"
					:placeholder="$t('settings.webhooks.secret')"
					:aria-label="$t('settings.webhooks.secret')"
				>
				<fieldset>
					<legend>{{ $t('settings.webhooks.events') }}</legend>
					<label
						v-for="e in events"
						:key="e"
					>
						<input
							v-model="chosen"
							type="checkbox"
							:value="e"
						>
						{{ e }}
					</label>
				</fieldset>
				<button
					type="submit"
					:disabled="create.isPending.value"
				>
					{{ $t('settings.webhooks.create') }}
				</button>
			</form>
		</details>
	</div>
</template>

<style scoped>
.note { margin: 0 0 0.6rem; font-size: 0.85rem; color: var(--text-muted); }
.muted { margin: 0.2rem 0 0; font-size: 0.82rem; color: var(--text-muted); overflow-wrap: anywhere; }
ul { list-style: none; margin: 0 0 1rem; padding: 0; }
li { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: 0.8rem 0; border-bottom: 1px solid var(--border); }
strong { overflow-wrap: anywhere; }
details { padding: 0.8rem 0; }
summary { cursor: pointer; font-weight: 600; }
form { display: flex; flex-direction: column; gap: 0.6rem; margin-top: 0.7rem; max-width: 30rem; }
input:not([type='checkbox']) { border: 1px solid var(--border); border-radius: 8px; padding: 0.45rem 0.6rem; background: var(--bg); color: var(--text); font: inherit; }
fieldset { border: 1px solid var(--border); border-radius: 8px; max-height: 14rem; overflow-y: auto; }
fieldset label { display: flex; gap: 0.4rem; align-items: center; font-size: 0.9rem; }
button { border: 0; border-radius: 8px; padding: 0.45rem 0.9rem; background: var(--accent); color: var(--accent-contrast); font: inherit; font-weight: 600; cursor: pointer; align-self: flex-start; }
button:disabled { opacity: 0.6; cursor: default; }
button.danger { flex: none; background: none; border: 1px solid var(--border); color: var(--danger); font-weight: 400; }
</style>
