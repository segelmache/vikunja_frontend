<script setup lang="ts">
import {t} from '@/i18n'
import {computed, ref, watch} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import type {Project} from '@/api/generated'
import {useCreateProject, useDeleteProject, useProjects, useRestoreProject, useUpdateProject} from '@/api/queries/projects'
import {useCurrentUser} from '@/api/queries/user'
import {buildProjectTree, descendantIds, flattenTree} from '@/domain/projectTree'
import ColorSelect from '@/ui/ColorSelect.vue'
import ProjectShares from './ProjectShares.vue'
import Icon from '@/ui/Icon.vue'
import Sheet from '@/ui/Sheet.vue'
import {showToast} from '@/ui/toast'

// Creates a project, or edits `project` when given.
const props = defineProps<{open: boolean, project?: Project, parentId?: number}>()
const emit = defineEmits<{close: []}>()

const route = useRoute()
const router = useRouter()

// Only leaves the page if it is the one of the project that just went away.
function leave() {
	if (route.name === 'project') {
		void router.push({name: 'inbox'})
	}
}

const {data: projects} = useProjects()
const {data: user} = useCurrentUser()
const create = useCreateProject()
const update = useUpdateProject()
const del = useDeleteProject()
const restore = useRestoreProject()

const title = ref('')
const color = ref('')
const parent = ref<number>(0)
const favorite = ref(false)
const confirming = ref(false)

watch(() => props.open, open => {
	if (open) {
		title.value = props.project?.title ?? ''
		color.value = props.project?.hex_color ?? ''
		parent.value = props.project?.parent_project_id ?? props.parentId ?? 0
		favorite.value = !!props.project?.is_favorite
		confirming.value = false
	}
}, {immediate: true})

const isInbox = computed(() => !!props.project && props.project.id === user.value?.settings?.default_project_id)

const parentOptions = computed(() => {
	const blocked = props.project?.id ? descendantIds(projects.value ?? [], props.project.id) : new Set<number>()
	return flattenTree(buildProjectTree(projects.value ?? [])).filter(f => !blocked.has(f.project.id!))
})

// Only project admins may manage shares (2 = admin); the API enforces it as well.
const canShare = computed(() => !!props.project?.id && props.project.max_permission === 2)

const indent = (depth: number) => '\u2003'.repeat(depth)
const valid = computed(() => title.value.trim().length > 0)

async function save() {
	if (!valid.value) {
		return
	}
	const fields = {
		title: title.value.trim(),
		hex_color: color.value,
		parent_project_id: parent.value || null,
		is_favorite: favorite.value,
	}
	if (props.project) {
		update.mutate({project: props.project, changes: fields})
		emit('close')
	} else {
		const created = await create.mutateAsync(fields)
		emit('close')
		void router.push({name: 'project', params: {id: created.id}})
	}
}

function archive() {
	if (props.project) {
		update.mutate({project: props.project, changes: {is_archived: true}})
		emit('close')
		leave()
		showToast(t('project.archived', {title: props.project.title}), {action: {label: t('common.undo'), run: () => update.mutate({project: props.project!, changes: {is_archived: false}})}})
	}
}

function remove() {
	const project = props.project
	if (project) {
		del.mutate(project.id!, {
			onSuccess: () => showToast(t('project.deleted', {title: project.title}), {action: {label: t('common.undo'), run: () => restore.mutate(project.id!)}}),
		})
		emit('close')
		leave()
	}
}
</script>

<template>
	<Sheet
		:open="open"
		:label="project ? $t('project.edit') : $t('project.new')"
		@close="emit('close')"
	>
		<form
			class="form"
			@submit.prevent="save"
		>
			<header>
				<h2>{{ project ? $t('project.edit') : $t('project.new') }}</h2>
				<button
					type="submit"
					class="round primary"
					:disabled="!valid"
					:aria-label="project ? $t('common.save') : $t('common.create')"
				>
					<Icon name="check" />
				</button>
			</header>
			<div class="body">
				<label>
					<span>{{ $t('common.name') }}</span>
					<input
						v-model="title"
						:aria-label="$t('project.name')"
						maxlength="250"
						autofocus
					>
				</label>
				<div>
					<span class="lbl">{{ $t('common.color') }}</span>
					<ColorSelect v-model="color" />
				</div>
				<label v-if="!isInbox">
					<span>{{ $t('project.parent') }}</span>
					<select
						v-model="parent"
						:aria-label="$t('project.parent')"
					>
						<option :value="0">
							{{ $t('project.noParent') }}
						</option>
						<option
							v-for="f in parentOptions"
							:key="f.project.id"
							:value="f.project.id"
						>
							{{ indent(f.depth) }}{{ f.project.title }}
						</option>
					</select>
				</label>
				<label class="check">
					<input
						v-model="favorite"
						type="checkbox"
					>
					<span>{{ $t('project.favorite') }}</span>
				</label>
				<ProjectShares
					v-if="canShare"
					:projectId="project!.id!"
				/>
				<div
					v-if="project && !isInbox"
					class="danger-zone"
				>
					<template v-if="!confirming">
						<button
							type="button"
							@click="archive"
						>
							{{ $t('project.archiveAction') }}
						</button>
						<button
							type="button"
							class="danger"
							@click="confirming = true"
						>
							{{ $t('common.delete') }} …
						</button>
					</template>
					<template v-else>
						<p>{{ $t('project.trashNote') }}</p>
						<button
							type="button"
							class="danger"
							@click="remove"
						>
							{{ $t('common.deleteConfirm') }}
						</button>
						<button
							type="button"
							@click="confirming = false"
						>
							{{ $t('common.cancel') }}
						</button>
					</template>
				</div>
			</div>
		</form>
	</Sheet>
</template>

<style scoped>
.form { display: flex; flex-direction: column; min-height: 0; }
header { display: flex; align-items: center; justify-content: space-between; padding: 0.8rem 1rem; border-bottom: 1px solid var(--border); }
h2 { margin: 0; font-size: 1rem; }
.round { width: 2.2rem; height: 2.2rem; border-radius: 50%; border: 0; cursor: pointer; display: grid; place-items: center; background: var(--bg-hover); color: inherit; }
.round.primary { background: var(--accent); color: var(--accent-contrast); }
.round:disabled { opacity: 0.4; cursor: default; }
.body { padding: 1rem; display: grid; gap: 1rem; overflow-y: auto; }
label { display: grid; gap: 0.3rem; }
label span, .lbl { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); }
input:not([type=checkbox]), select { border: 1px solid var(--border); border-radius: 8px; padding: 0.5rem 0.6rem; background: var(--bg); color: var(--text); font: inherit; width: 100%; }
label.check { display: flex; align-items: center; gap: 0.6rem; }
label.check span { font-size: 0.95rem; text-transform: none; letter-spacing: 0; color: inherit; }
.danger-zone { display: flex; flex-wrap: wrap; gap: 0.6rem; align-items: center; border-top: 1px solid var(--border); padding-top: 0.8rem; }
.danger-zone p { flex-basis: 100%; margin: 0; color: var(--text-muted); font-size: 0.85rem; }
.danger-zone button { background: none; border: 0; padding: 0.3rem 0; cursor: pointer; font: inherit; color: var(--text-muted); }
.danger-zone .danger { color: var(--danger); }
</style>
