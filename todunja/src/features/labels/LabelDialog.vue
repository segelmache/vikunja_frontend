<script setup lang="ts">
import {computed, ref, watch} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import type {Label} from '@/api/generated'
import {useCreateLabel, useDeleteLabel, useLabels, useUpdateLabel} from '@/api/queries/labels'
import ColorSelect from '@/ui/ColorSelect.vue'
import Icon from '@/ui/Icon.vue'
import Sheet from '@/ui/Sheet.vue'

// Creates a label, or edits `label` when given.
const props = defineProps<{open: boolean, label?: Label}>()
const emit = defineEmits<{close: []}>()

const route = useRoute()
const router = useRouter()
const {data: labels} = useLabels()
const create = useCreateLabel()
const update = useUpdateLabel()
const del = useDeleteLabel()

const title = ref('')
const color = ref('')
const confirming = ref(false)

watch(() => props.open, open => {
	if (open) {
		title.value = props.label?.title ?? ''
		color.value = props.label?.hex_color ?? ''
		confirming.value = false
	}
}, {immediate: true})

const taken = computed(() => (labels.value ?? []).some(l =>
	l.id !== props.label?.id && l.title?.toLowerCase() === title.value.trim().toLowerCase()))
const valid = computed(() => title.value.trim().length > 0 && !taken.value)

async function save() {
	if (!valid.value) {
		return
	}
	const fields = {title: title.value.trim(), hex_color: color.value}
	if (props.label) {
		update.mutate({label: props.label, changes: fields})
		emit('close')
	} else {
		const created = await create.mutateAsync(fields)
		emit('close')
		void router.push({name: 'label', params: {id: created.id}})
	}
}

function remove() {
	if (props.label) {
		del.mutate(props.label.id!)
		emit('close')
		if (route.name === 'label' && Number(route.params.id) === props.label.id) {
			void router.push({name: 'filters-labels'})
		}
	}
}
</script>

<template>
	<Sheet
		:open="open"
		:label="label ? $t('label.edit') : $t('label.new')"
		@close="emit('close')"
	>
		<form
			class="form"
			@submit.prevent="save"
		>
			<header>
				<h2>{{ label ? $t('label.edit') : $t('label.new') }}</h2>
				<button
					type="submit"
					class="round primary"
					:disabled="!valid"
					:aria-label="label ? $t('common.save') : $t('common.create')"
				>
					<Icon name="check" />
				</button>
			</header>
			<div class="body">
				<label>
					<span>{{ $t('common.name') }}</span>
					<input
						v-model="title"
						:aria-label="$t('label.name')"
						maxlength="250"
						autofocus
					>
					<small v-if="taken">{{ $t('label.taken') }}</small>
				</label>
				<div>
					<span class="lbl">{{ $t('common.color') }}</span>
					<ColorSelect v-model="color" />
				</div>
				<div
					v-if="label"
					class="danger-zone"
				>
					<template v-if="!confirming">
						<button
							type="button"
							class="danger"
							@click="confirming = true"
						>
							{{ $t('common.delete') }} …
						</button>
					</template>
					<template v-else>
						<p>{{ $t('label.deleteNote') }}</p>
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
small { color: var(--danger); }
input { border: 1px solid var(--border); border-radius: 8px; padding: 0.5rem 0.6rem; background: var(--bg); color: var(--text); font: inherit; width: 100%; }
.danger-zone { display: flex; flex-wrap: wrap; gap: 0.6rem; align-items: center; border-top: 1px solid var(--border); padding-top: 0.8rem; }
.danger-zone p { flex-basis: 100%; margin: 0; color: var(--text-muted); font-size: 0.85rem; }
.danger-zone button { background: none; border: 0; padding: 0.3rem 0; cursor: pointer; font: inherit; color: var(--text-muted); }
.danger-zone .danger { color: var(--danger); }
</style>
