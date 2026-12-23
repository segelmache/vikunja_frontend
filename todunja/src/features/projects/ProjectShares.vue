<script setup lang="ts">
import {computed, ref} from 'vue'
import {PERMISSION, linkShareUrl, useAddLinkShare, useAddShare, useAddTeamShare, useMyTeams, useProjectLinkShares, useProjectShares, useProjectTeamShares, useRemoveLinkShare, useRemoveShare, useRemoveTeamShare, useUpdateShare, useUpdateTeamShare, useUserSearch} from '@/api/queries/projectShares'
import {useCurrentUser} from '@/api/queries/user'
import {copyLink} from '@/ui/copyLink'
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
const {data: found} = useUserSearch(() => query.value.trim())
const {data: me} = useCurrentUser()

const suggestions = computed(() => {
	const taken = new Set([me.value?.username, ...(shares.value ?? []).map(s => s.username)])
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

// --- teams ---
const {data: teamShares} = useProjectTeamShares(() => props.projectId)
const {data: myTeams} = useMyTeams()
const addTeam = useAddTeamShare()
const updateTeam = useUpdateTeamShare()
const removeTeam = useRemoveTeamShare()
const teamPermission = ref<number>(PERMISSION.write)
const availableTeams = computed(() => {
	const taken = new Set((teamShares.value ?? []).map(x => x.id))
	return (myTeams.value ?? []).filter(x => !taken.has(x.id))
})

function shareTeam(event: Event) {
	const select = event.target as HTMLSelectElement
	const teamId = Number(select.value)
	select.value = ''
	if (teamId) {
		addTeam.mutate({projectId: props.projectId, teamId, permission: teamPermission.value}, {
			onSuccess: () => showToast(t('share.teamAdded')),
			onError: () => showToast(t('share.failed')),
		})
	}
}

// --- links ---
const {data: links} = useProjectLinkShares(() => props.projectId)
const addLink = useAddLinkShare()
const removeLink = useRemoveLinkShare()
const linkName = ref('')
const linkPermission = ref<number>(PERMISSION.read)

function createLink() {
	addLink.mutate({projectId: props.projectId, name: linkName.value.trim(), permission: linkPermission.value}, {
		onSuccess: () => {
			linkName.value = ''
		},
		onError: () => showToast(t('share.failed')),
	})
}

function unshare(username: string) {
	remove.mutate({projectId: props.projectId, username})
}
</script>

<template>
	<section class="shares">
		<span class="lbl">{{ $t('share.users') }}</span>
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
				autofocus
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
			v-else-if="found && query.trim().length >= 2"
			class="hint"
		>
			{{ $t('share.noUser') }}
		</p>

		<template v-if="myTeams?.length || teamShares?.length">
			<span class="lbl">{{ $t('share.teams') }}</span>
			<ul
				v-if="teamShares?.length"
				class="list"
			>
				<li
					v-for="team in teamShares"
					:key="team.id"
				>
					<span class="who">{{ team.name }}</span>
					<select
						:value="team.permission"
						:aria-label="$t('share.permission')"
						@change="updateTeam.mutate({projectId, teamId: team.id!, permission: Number(($event.target as HTMLSelectElement).value)})"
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
						:aria-label="$t('share.remove', {name: team.name})"
						@click="removeTeam.mutate({projectId, teamId: team.id!})"
					>
						×
					</button>
				</li>
			</ul>
			<div class="add">
				<select
					:aria-label="$t('share.addTeam')"
					@change="shareTeam"
				>
					<option value="">
						{{ availableTeams.length ? $t('share.addTeam') : $t('share.noTeams') }}
					</option>
					<option
						v-for="team in availableTeams"
						:key="team.id"
						:value="team.id"
					>
						{{ team.name }}
					</option>
				</select>
				<select
					v-model="teamPermission"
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
		</template>

		<span class="lbl">{{ $t('share.links') }}</span>
		<ul
			v-if="links?.length"
			class="list"
		>
			<li
				v-for="link in links"
				:key="link.id"
			>
				<span class="who">{{ link.name || $t('share.link') }} <small>{{ $t(link.permission === PERMISSION.admin ? 'share.admin' : link.permission === PERMISSION.write ? 'share.write' : 'share.read') }}</small></span>
				<button
					type="button"
					class="copy"
					@click="copyLink(linkShareUrl(link.hash!))"
				>
					{{ $t('share.copy') }}
				</button>
				<button
					type="button"
					class="x"
					:aria-label="$t('share.removeLink')"
					@click="removeLink.mutate({projectId, shareId: link.id!})"
				>
					×
				</button>
			</li>
		</ul>
		<form
			class="add"
			@submit.prevent="createLink"
		>
			<input
				v-model="linkName"
				:aria-label="$t('share.linkName')"
				:placeholder="$t('share.linkName')"
			>
			<select
				v-model="linkPermission"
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
			<button type="submit">
				{{ $t('share.createLink') }}
			</button>
		</form>
	</section>
</template>

<style scoped>
.shares { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.5rem; }
.lbl:not(:first-child) { margin-top: 0.8rem; }
.lbl { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); }
.list { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.3rem; }
.list li { display: flex; align-items: center; gap: 0.5rem; }
.who { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
small { color: var(--text-muted); }
.hint { margin: 0; color: var(--text-muted); font-size: 0.85rem; }
.add { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.add input { flex: 1; min-width: 10rem; }
select { max-width: 100%; }
input, select { border: 1px solid var(--border); border-radius: 8px; padding: 0.4rem 0.6rem; background: var(--bg); color: var(--text); font: inherit; }
.copy, form button { background: var(--bg-hover); border: 0; border-radius: 8px; padding: 0.4rem 0.7rem; cursor: pointer; font: inherit; color: inherit; }
.x { background: none; border: 0; cursor: pointer; color: var(--text-muted); font-size: 1.2rem; line-height: 1; }
.pick { width: 100%; text-align: left; background: var(--bg-hover); border: 0; border-radius: 8px; padding: 0.5rem 0.6rem; cursor: pointer; font: inherit; color: inherit; }
</style>
