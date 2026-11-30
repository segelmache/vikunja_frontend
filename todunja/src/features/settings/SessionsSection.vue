<script setup lang="ts">
import {useI18n} from 'vue-i18n'
import {useDeleteSession, useSessions} from '@/api/queries/settings'
import {showToast} from '@/ui/toast'
import {errorMessage} from './errorMessage'

const {t, locale} = useI18n()
const {data: sessions} = useSessions()
const remove = useDeleteSession()

const when = (iso?: string) => iso
	? new Intl.DateTimeFormat(locale.value, {dateStyle: 'medium', timeStyle: 'short'}).format(new Date(iso))
	: ''

function revoke(id?: string) {
	if (id) {
		remove.mutate(id, {onError: e => showToast(errorMessage(e), {kind: 'error'})})
	}
}
</script>

<template>
	<div>
		<p class="note">
			{{ $t('settings.sessions.hint') }}
		</p>
		<p
			v-if="sessions && !sessions.length"
			class="note"
		>
			{{ $t('settings.sessions.empty') }}
		</p>
		<ul>
			<li
				v-for="s in sessions"
				:key="s.id"
			>
				<div>
					<strong>{{ s.device_info || t('settings.sessions.unknownDevice') }}</strong>
					<p class="muted">
						{{ s.ip_address }} · {{ t('settings.sessions.lastActive', {when: when(s.last_active)}) }}
					</p>
				</div>
				<button
					:disabled="remove.isPending.value"
					@click="revoke(s.id)"
				>
					{{ $t('settings.sessions.revoke') }}
				</button>
			</li>
		</ul>
	</div>
</template>

<style scoped>
.note { margin: 0 0 0.6rem; font-size: 0.85rem; color: var(--text-muted); }
ul { list-style: none; margin: 0; padding: 0; }
li { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: 0.8rem 0; border-bottom: 1px solid var(--border); }
strong { overflow-wrap: anywhere; }
.muted { margin: 0.2rem 0 0; font-size: 0.82rem; color: var(--text-muted); }
button { flex: none; background: none; border: 1px solid var(--border); border-radius: 8px; padding: 0.35rem 0.7rem; color: var(--danger); font: inherit; cursor: pointer; }
</style>
