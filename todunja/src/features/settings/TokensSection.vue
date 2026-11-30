<script setup lang="ts">
import {computed, ref} from 'vue'
import {useI18n} from 'vue-i18n'
import {useBots} from '@/api/queries/account'
import {useCreateToken, useDeleteToken, useTokenRoutes, useTokens} from '@/api/queries/settings'
import {showToast} from '@/ui/toast'
import {errorMessage} from './errorMessage'

const {t, locale} = useI18n()
const {data: tokens} = useTokens()
const {data: routes} = useTokenRoutes()
const {data: bots} = useBots()
const create = useCreateToken()
const remove = useDeleteToken()

const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10)

const title = ref('')
const expires = ref(inDays(90))
// "group:permission" keys of everything ticked.
const chosen = ref(new Set<string>())
const created = ref('')
// 0 = the user's own token.
const owner = ref(0)

const groups = computed(() => Object.entries(routes.value ?? {})
	.map(([group, perms]) => [group, Object.keys(perms).sort()] as const)
	.sort(([a], [b]) => a.localeCompare(b)))

const key = (group: string, perm: string) => `${group}:${perm}`

function setPerms(group: string, perms: readonly string[], on: boolean) {
	const next = new Set(chosen.value)
	for (const p of perms) {
		if (on) {
			next.add(key(group, p))
		} else {
			next.delete(key(group, p))
		}
	}
	chosen.value = next
}

const allOn = (group: string, perms: readonly string[]) => perms.every(p => chosen.value.has(key(group, p)))

const when = (iso?: string) => iso ? new Intl.DateTimeFormat(locale.value, {dateStyle: 'medium'}).format(new Date(iso)) : ''

function submit() {
	const permissions: Record<string, string[]> = {}
	for (const entry of chosen.value) {
		const [group, perm] = entry.split(':')
		;(permissions[group] ??= []).push(perm)
	}
	if (!Object.keys(permissions).length) {
		showToast(t('settings.tokens.noPermissions'), {kind: 'error'})
		return
	}
	create.mutate({title: title.value, expiresAt: new Date(`${expires.value}T23:59:59`).toISOString(), permissions, ownerId: owner.value || undefined}, {
		onSuccess: token => {
			created.value = token.token ?? ''
			title.value = ''
			chosen.value = new Set()
		},
		onError: e => showToast(errorMessage(e), {kind: 'error'}),
	})
}

async function copy() {
	try {
		await navigator.clipboard.writeText(created.value)
		showToast(t('settings.tokens.copied'), {timeout: 1500})
	} catch {
		// The token stays selectable on screen.
	}
}
</script>

<template>
	<div>
		<p class="note">
			{{ $t('settings.tokens.hint') }}
		</p>

		<div
			v-if="created"
			class="created"
			role="status"
		>
			<p>{{ $t('settings.tokens.created') }}</p>
			<code>{{ created }}</code>
			<button @click="copy">
				{{ $t('settings.tokens.copy') }}
			</button>
		</div>

		<ul>
			<li
				v-for="tk in tokens"
				:key="tk.id"
			>
				<div>
					<strong>{{ tk.title }}</strong>
					<p class="muted">
						{{ $t('settings.tokens.expiresOn', {when: when(tk.expires_at)}) }}
					</p>
				</div>
				<button
					class="danger"
					:disabled="remove.isPending.value"
					@click="remove.mutate(tk.id!, {onError: e => showToast(errorMessage(e), {kind: 'error'})})"
				>
					{{ $t('settings.tokens.delete') }}
				</button>
			</li>
		</ul>
		<p
			v-if="tokens && !tokens.length"
			class="note"
		>
			{{ $t('settings.tokens.empty') }}
		</p>

		<details>
			<summary>{{ $t('settings.tokens.create') }}</summary>
			<form @submit.prevent="submit">
				<input
					v-model="title"
					required
					:placeholder="$t('settings.tokens.title')"
					:aria-label="$t('settings.tokens.title')"
				>
				<label
					v-if="bots?.length"
					class="inline"
				>
					{{ $t('settings.tokens.owner') }}
					<select v-model.number="owner">
						<option :value="0">
							{{ $t('settings.tokens.ownerMe') }}
						</option>
						<option
							v-for="b in bots"
							:key="b.id"
							:value="b.id"
						>
							{{ b.name || b.username }}
						</option>
					</select>
				</label>
				<label class="inline">
					{{ $t('settings.tokens.expires') }}
					<input
						v-model="expires"
						type="date"
						required
						:min="inDays(1)"
					>
				</label>
				<fieldset>
					<legend>{{ $t('settings.tokens.permissions') }}</legend>
					<div
						v-for="[group, perms] in groups"
						:key="group"
						class="group"
					>
						<label class="head">
							<input
								type="checkbox"
								:checked="allOn(group, perms)"
								@change="setPerms(group, perms, ($event.target as HTMLInputElement).checked)"
							>
							{{ group }}
						</label>
						<label
							v-for="p in perms"
							:key="p"
							class="perm"
						>
							<input
								type="checkbox"
								:checked="chosen.has(key(group, p))"
								@change="setPerms(group, [p], ($event.target as HTMLInputElement).checked)"
							>
							{{ p }}
						</label>
					</div>
				</fieldset>
				<button
					type="submit"
					:disabled="create.isPending.value"
				>
					{{ $t('settings.tokens.create') }}
				</button>
			</form>
		</details>
	</div>
</template>

<style scoped>
.note { margin: 0 0 0.6rem; font-size: 0.85rem; color: var(--text-muted); }
.muted { margin: 0.2rem 0 0; font-size: 0.82rem; color: var(--text-muted); }
ul { list-style: none; margin: 0 0 1rem; padding: 0; }
li { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: 0.8rem 0; border-bottom: 1px solid var(--border); }
details { padding: 0.8rem 0; }
summary { cursor: pointer; font-weight: 600; }
form { display: flex; flex-direction: column; gap: 0.7rem; margin-top: 0.7rem; max-width: 30rem; }
select { border: 1px solid var(--border); border-radius: 8px; padding: 0.4rem 0.55rem; background: var(--bg); color: var(--text); font: inherit; }
input:not([type='checkbox']) { border: 1px solid var(--border); border-radius: 8px; padding: 0.45rem 0.6rem; background: var(--bg); color: var(--text); font: inherit; }
label.inline { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
fieldset { border: 1px solid var(--border); border-radius: 8px; max-height: 18rem; overflow-y: auto; }
.group { padding: 0.3rem 0; }
.head { display: flex; gap: 0.4rem; align-items: center; font-weight: 600; }
.perm { display: flex; gap: 0.4rem; align-items: center; margin-left: 1.4rem; font-size: 0.9rem; }
.created { margin-bottom: 1rem; padding: 0.8rem; border: 1px solid var(--accent); border-radius: 8px; }
.created code { display: block; overflow-wrap: anywhere; margin: 0.4rem 0; user-select: all; }
button { border: 0; border-radius: 8px; padding: 0.45rem 0.9rem; background: var(--accent); color: var(--accent-contrast); font: inherit; font-weight: 600; cursor: pointer; align-self: flex-start; }
button:disabled { opacity: 0.6; cursor: default; }
button.danger { flex: none; background: none; border: 1px solid var(--border); color: var(--danger); font-weight: 400; }
</style>
