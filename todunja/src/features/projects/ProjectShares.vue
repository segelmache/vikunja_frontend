<script setup lang="ts">
import {computed, ref} from 'vue'
import {PERMISSION, useAddShare, useProjectShares, useRemoveShare, useUpdateShare, useUserSearch} from '@/api/queries/projectShares'
import {showToast} from '@/ui/toast'
import {t} from '@/i18n'

// Lets a project admin share the project with other users, who can then work on it with them.
const props = defineProps<{projectId: number}>()

const {data: shares} = useProjectShares(() => props.projectId)
const add = useAddShare()
const update = useUpdateShare()
const remove = useRemoveShare()

const query = ref('')
const permission = ref<number>(PERMISSION.write)
const {data: found} = useUserSearch(() => props.projectId, () => query.value.trim())

const suggestions = computed(() => {
	const taken = new Set((shares.value ?? []).map(s => s.username))
	return (found.value ?? []).filter(u => u.username && !taken.has(u.username))
})

function share(username: string) {
	add.mutate({projectId: props.projectId, username, permission: permission.value}, {
		onSuccess: () => {
			query.value = ''
			showToast(t('share.added', {name: username}))
		},
		onError: () => showToast(t('share.failed')),
	})
}

function change(username: string, value: number) {
	update.mutate({projectId: props.projectId, username, permission: value})
}

function unshare(username: string) {
	remove.mutate({projectId: props.projectId, username})
}
</script>

<template>
	<section class="shares">
		<span class="lbl">{{ $t('share.heading') }}</span>
		<ul
			v-if="shares?.length"
			class="list"
		>
			<li
				v-for="s in shares"
				:key="s.username"
			>
				<span class="who">{{ s.name || s.username }} <small v-if="s.name">@{{ s.username }}</small></span>
				<select
					:value="s.permission"
					:aria-label="$t('share.permission')"
					@change="change(s.username!, Number(($event.target as HTMLSelectElement).value))"
				>
					<option :value="PERMISSION.read">
						{{ $t('share.read') }}
					</option>
					<option :value="PERMISSION.write">
						{{ $t('share.write') }}
					</option>
					<option :value="PERMISSION.admin">
						{{ $t('share.admin') }}
					</option>
				</select>
				<button
					type="button"
					class="x"
					:aria-label="$t('share.remove', {name: s.username})"
					@click="unshare(s.username!)"
				>
					×
				</button>
			</li>
		</ul>
		<p
			v-else
			class="hint"
		>
			{{ $t('share.none') }}
		</p>
		<div class="add">
			<input
				v-model="query"
				:aria-label="$t('share.search')"
				:placeholder="$t('share.search')"
				autocomplete="off"
			>
			<select
				v-model="permission"
				:aria-label="$t('share.permission')"
			>
				<option :value="PERMISSION.read">
					{{ $t('share.read') }}
				</option>
				<option :value="PERMISSION.write">
					{{ $t('share.write') }}
				</option>
				<option :value="PERMISSION.admin">
					{{ $t('share.admin') }}
				</option>
			</select>
		</div>
		<ul
			v-if="suggestions.length"
			class="list suggestions"
		>
			<li
				v-for="u in suggestions"
				:key="u.username"
			>
				<button
					type="button"
					class="pick"
					@click="share(u.username!)"
				>
					{{ u.name || u.username }} <small v-if="u.name">@{{ u.username }}</small>
				</button>
			</li>
		</ul>
		<p
			v-else-if="query.trim().length >= 2"
			class="hint"
		>
			{{ $t('share.noUser') }}
		</p>
	</section>
</template>

<style scoped>
.shares { display: grid; gap: 0.5rem; border-top: 1px solid var(--border); padding-top: 0.8rem; }
.lbl { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); }
.list { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.3rem; }
.list li { display: flex; align-items: center; gap: 0.5rem; }
.who { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
small { color: var(--text-muted); }
.hint { margin: 0; color: var(--text-muted); font-size: 0.85rem; }
.add { display: flex; gap: 0.5rem; }
.add input { flex: 1; min-width: 0; }
input, select { border: 1px solid var(--border); border-radius: 8px; padding: 0.4rem 0.6rem; background: var(--bg); color: var(--text); font: inherit; }
.x { background: none; border: 0; cursor: pointer; color: var(--text-muted); font-size: 1.2rem; line-height: 1; }
.pick { width: 100%; text-align: left; background: var(--bg-hover); border: 0; border-radius: 8px; padding: 0.5rem 0.6rem; cursor: pointer; font: inherit; color: inherit; }
</style>
