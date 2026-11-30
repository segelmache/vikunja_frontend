<script setup lang="ts">
import {ref} from 'vue'
import {useI18n} from 'vue-i18n'
import {BOT_ACTIVE, BOT_DISABLED, useBots, useCreateBot, useDeleteBot, useSetBotStatus} from '@/api/queries/account'
import {showToast} from '@/ui/toast'
import {errorMessage} from './errorMessage'

const {t} = useI18n()
const {data: bots} = useBots()
const create = useCreateBot()
const setStatus = useSetBotStatus()
const remove = useDeleteBot()

const username = ref('bot-')
const name = ref('')

const failed = (e: unknown) => showToast(errorMessage(e), {kind: 'error'})

function submit() {
	create.mutate({username: username.value, name: name.value}, {
		onSuccess: () => {
			username.value = 'bot-'
			name.value = ''
		},
		onError: failed,
	})
}

function confirmDelete(id: number | undefined, label: string) {
	if (id !== undefined && confirm(t('settings.bots.confirmDelete', {name: label}))) {
		remove.mutate(id, {onError: failed})
	}
}
</script>

<template>
	<div>
		<p class="note">
			{{ $t('settings.bots.hint') }}
		</p>
		<ul>
			<li
				v-for="b in bots"
				:key="b.id"
			>
				<div>
					<strong>{{ b.name || b.username }}</strong>
					<p class="muted">
						{{ b.username }}<template v-if="b.status === BOT_DISABLED">
							· {{ $t('settings.bots.disabled') }}
						</template>
					</p>
				</div>
				<span class="actions">
					<button
						:disabled="setStatus.isPending.value"
						@click="setStatus.mutate({id: b.id!, status: b.status === BOT_DISABLED ? BOT_ACTIVE : BOT_DISABLED}, {onError: failed})"
					>
						{{ b.status === BOT_DISABLED ? $t('settings.bots.enable') : $t('settings.bots.disable') }}
					</button>
					<button
						class="danger"
						@click="confirmDelete(b.id, b.name || b.username || '')"
					>
						{{ $t('settings.bots.delete') }}
					</button>
				</span>
			</li>
		</ul>
		<p
			v-if="bots && !bots.length"
			class="note"
		>
			{{ $t('settings.bots.empty') }}
		</p>

		<form @submit.prevent="submit">
			<input
				v-model="username"
				required
				pattern="bot-.+"
				autocapitalize="none"
				:placeholder="$t('settings.bots.username')"
				:aria-label="$t('settings.bots.username')"
			>
			<input
				v-model="name"
				:placeholder="$t('settings.bots.name')"
				:aria-label="$t('settings.bots.name')"
			>
			<button
				type="submit"
				class="primary"
				:disabled="create.isPending.value"
			>
				{{ $t('settings.bots.create') }}
			</button>
		</form>
	</div>
</template>

<style scoped>
.note { margin: 0 0 0.6rem; font-size: 0.85rem; color: var(--text-muted); }
.muted { margin: 0.2rem 0 0; font-size: 0.82rem; color: var(--text-muted); }
ul { list-style: none; margin: 0 0 1rem; padding: 0; }
li { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: 0.8rem 0; border-bottom: 1px solid var(--border); }
.actions { display: flex; gap: 0.4rem; flex: none; }
form { display: flex; flex-direction: column; gap: 0.5rem; max-width: 22rem; }
input { border: 1px solid var(--border); border-radius: 8px; padding: 0.45rem 0.6rem; background: var(--bg); color: var(--text); font: inherit; }
button { background: none; border: 1px solid var(--border); border-radius: 8px; padding: 0.35rem 0.7rem; color: inherit; font: inherit; cursor: pointer; }
button.danger { color: var(--danger); }
button.primary { align-self: flex-start; border: 0; padding: 0.45rem 0.9rem; background: var(--accent); color: var(--accent-contrast); font-weight: 600; }
button:disabled { opacity: 0.6; cursor: default; }
</style>
