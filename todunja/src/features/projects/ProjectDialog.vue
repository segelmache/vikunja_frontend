<script setup lang="ts">
import {computed, ref, watch} from 'vue'
import {useRouter} from 'vue-router'
import type {Project} from '@/api/generated'
import {useCreateProject, useDeleteProject, useProjects, useRestoreProject, useUpdateProject} from '@/api/queries/projects'
import {useCurrentUser} from '@/api/queries/user'
import {buildProjectTree, descendantIds, flattenTree} from '@/domain/projectTree'
import Icon from '@/ui/Icon.vue'
import Sheet from '@/ui/Sheet.vue'
import {showToast} from '@/ui/toast'

// Creates a project, or edits `project` when given.
const props = defineProps<{open: boolean, project?: Project, parentId?: number}>()
const emit = defineEmits<{close: []}>()

const COLORS = ['e8453c', 'f5841f', 'e7b416', '7bc86c', '2ca4a0', '4a90e2', '7b61ff', 'd1478b', '8c8c8c']

const router = useRouter()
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
		void router.push({name: 'inbox'})
		showToast(`„${props.project.title}“ archiviert`, {action: {label: 'Rückgängig', run: () => update.mutate({project: props.project!, changes: {is_archived: false}})}})
	}
}

function remove() {
	const project = props.project
	if (project) {
		del.mutate(project.id!, {
			onSuccess: () => showToast(`„${project.title}“ gelöscht`, {action: {label: 'Rückgängig', run: () => restore.mutate(project.id!)}}),
		})
		emit('close')
		void router.push({name: 'inbox'})
	}
}
</script>

<template>
	<Sheet
		:open="open"
		:label="project ? 'Projekt bearbeiten' : 'Neues Projekt'"
		@close="emit('close')"
	>
		<form
			class="form"
			@submit.prevent="save"
		>
			<header>
				<h2>{{ project ? 'Projekt bearbeiten' : 'Neues Projekt' }}</h2>
				<button
					type="submit"
					class="round primary"
					:disabled="!valid"
					:aria-label="project ? 'Speichern' : 'Anlegen'"
				>
					<Icon name="check" />
				</button>
			</header>
			<div class="body">
				<label>
					<span>Name</span>
					<input
						v-model="title"
						aria-label="Projektname"
						maxlength="250"
						autofocus
					>
				</label>
				<div>
					<span class="lbl">Farbe</span>
					<div
						class="swatches"
						role="radiogroup"
						aria-label="Farbe"
					>
						<button
							type="button"
							class="swatch none"
							role="radio"
							:aria-checked="!color"
							aria-label="Keine Farbe"
							@click="color = ''"
						/>
						<button
							v-for="c in COLORS"
							:key="c"
							type="button"
							class="swatch"
							role="radio"
							:aria-checked="color === c"
							:aria-label="`Farbe #${c}`"
							:style="{background: `#${c}`}"
							@click="color = c"
						/>
					</div>
				</div>
				<label v-if="!isInbox">
					<span>Übergeordnetes Projekt</span>
					<select
						v-model="parent"
						aria-label="Übergeordnetes Projekt"
					>
						<option :value="0">Keines</option>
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
					<span>Favorit</span>
				</label>
				<div
					v-if="project && !isInbox"
					class="danger-zone"
				>
					<template v-if="!confirming">
						<button
							type="button"
							@click="archive"
						>
							Archivieren
						</button>
						<button
							type="button"
							class="danger"
							@click="confirming = true"
						>
							Löschen …
						</button>
					</template>
					<template v-else>
						<p>Projekt samt Aufgaben in den Papierkorb legen?</p>
						<button
							type="button"
							class="danger"
							@click="remove"
						>
							Wirklich löschen
						</button>
						<button
							type="button"
							@click="confirming = false"
						>
							Abbrechen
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
.round.primary { background: var(--accent); color: #fff; }
.round:disabled { opacity: 0.4; cursor: default; }
.body { padding: 1rem; display: grid; gap: 1rem; overflow-y: auto; }
label { display: grid; gap: 0.3rem; }
label span, .lbl { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); }
input:not([type=checkbox]), select { border: 1px solid var(--border); border-radius: 8px; padding: 0.5rem 0.6rem; background: var(--bg); color: var(--text); font: inherit; width: 100%; }
label.check { display: flex; align-items: center; gap: 0.6rem; }
label.check span { font-size: 0.95rem; text-transform: none; letter-spacing: 0; color: inherit; }
.swatches { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.4rem; }
.swatch { width: 1.8rem; height: 1.8rem; border-radius: 50%; border: 2px solid transparent; cursor: pointer; padding: 0; }
.swatch[aria-checked=true] { box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--text); }
.swatch.none { background: transparent; border: 2px dashed var(--border); }
.danger-zone { display: flex; flex-wrap: wrap; gap: 0.6rem; align-items: center; border-top: 1px solid var(--border); padding-top: 0.8rem; }
.danger-zone p { flex-basis: 100%; margin: 0; color: var(--text-muted); font-size: 0.85rem; }
.danger-zone button { background: none; border: 0; padding: 0.3rem 0; cursor: pointer; font: inherit; color: var(--text-muted); }
.danger-zone .danger { color: var(--danger); }
</style>
