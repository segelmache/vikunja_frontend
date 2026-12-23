<script setup lang="ts">
import {computed, ref, watch} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import {t} from '@/i18n'
import {useCreateFilter, useDeleteFilter, useFilterContext, useUpdateFilter, type AppFilter} from '@/api/queries/filters'
import {FilterQueryError, parseFilterQuery, type FilterNode} from '@/domain/filterQuery'
import {isVikunjaFilter} from '@/domain/filters'
import ColorSelect from '@/ui/ColorSelect.vue'
import Icon from '@/ui/Icon.vue'
import Sheet from '@/ui/Sheet.vue'
import ToggleSwitch from '@/ui/ToggleSwitch.vue'

// Creates a filter, or edits `filter` when given.
const props = defineProps<{open: boolean, filter?: AppFilter}>()
const emit = defineEmits<{close: []}>()

const MAX_TITLE = 60
const MAX_QUERY = 1024

const route = useRoute()
const router = useRouter()
const context = useFilterContext()
const create = useCreateFilter()
const update = useUpdateFilter()
const del = useDeleteFilter()

const title = ref('')
const description = ref('')
const color = ref('')
const favorite = ref(false)
const query = ref('')
const help = ref(false)
const confirming = ref(false)
// Errors in the query only show once the user tried to save, not while typing.
const checked = ref(false)

watch(() => props.open, open => {
	if (open) {
		title.value = props.filter?.title ?? ''
		description.value = props.filter?.description ?? ''
		color.value = props.filter?.color ?? ''
		favorite.value = !!props.filter?.is_favorite
		query.value = props.filter?.query ?? ''
		help.value = false
		confirming.value = false
		checked.value = false
	}
}, {immediate: true})

const parsed = computed<{node?: FilterNode, error?: string}>(() => {
	if (isVikunjaFilter(query.value)) {
		return {}
	}
	try {
		return {node: parseFilterQuery(query.value, context.value ?? {labels: [], projects: []})}
	} catch (e) {
		if (e instanceof FilterQueryError) {
			return {error: t(`filter.error.${e.code}`, {term: e.term})}
		}
		throw e
	}
})
const busy = computed(() => create.isPending.value || update.isPending.value)
const valid = computed(() => title.value.trim().length > 0 && query.value.trim().length > 0 && !!context.value)

async function save() {
	checked.value = true
	if (!valid.value || busy.value || parsed.value.error) {
		return
	}
	const fields = {
		title: title.value.trim(),
		description: description.value.trim(),
		is_favorite: favorite.value,
		color: color.value,
		query: query.value.trim(),
		node: parsed.value.node,
	}
	try {
		if (props.filter) {
			await update.mutateAsync({filter: props.filter, fields})
			emit('close')
		} else {
			const created = await create.mutateAsync(fields)
			emit('close')
			void router.push({name: 'filter', params: {id: created.id}})
		}
	} catch {
		// The message is shown by the global error handler; the dialog keeps the input.
	}
}

function remove() {
	if (props.filter) {
		del.mutate(props.filter.id)
		emit('close')
		if (route.name === 'filter' && Number(route.params.id) === props.filter.id) {
			void router.push({name: 'filters-labels'})
		}
	}
}
</script>

<template>
	<Sheet
		:open="open"
		:label="filter ? $t('filter.edit') : $t('filter.new')"
		@close="emit('close')"
	>
		<form
			class="form"
			@submit.prevent="save"
		>
			<header>
				<h2>{{ filter ? $t('filter.edit') : $t('filter.new') }}</h2>
				<button
					type="button"
					class="icon-btn"
					:aria-label="$t('filter.help')"
					:aria-expanded="help"
					@click="help = !help"
				>
					<Icon name="help" />
				</button>
				<span class="space" />
				<button
					type="button"
					class="icon-btn"
					:aria-label="$t('common.close')"
					@click="emit('close')"
				>
					<Icon name="close" />
				</button>
			</header>
			<div class="body">
				<div
					v-if="help"
					class="help"
				>
					<p>{{ $t('filter.helpIntro') }}</p>
					<dl>
						<template
							v-for="n in 7"
							:key="n"
						>
							<dt><code>{{ $t(`filter.syntax.s${n}`) }}</code></dt>
							<dd>{{ $t(`filter.syntax.d${n}`) }}</dd>
						</template>
					</dl>
				</div>
				<label>
					<span class="lbl">{{ $t('common.name') }}</span>
					<span class="counted">
						<input
							v-model="title"
							:maxlength="MAX_TITLE"
							autofocus
						>
						<small>{{ title.length }}/{{ MAX_TITLE }}</small>
					</span>
				</label>
				<label>
					<span class="lbl">{{ $t('filter.description') }}</span>
					<textarea
						v-model="description"
						rows="3"
						:placeholder="$t('filter.descriptionPlaceholder')"
					/>
				</label>
				<div>
					<span class="lbl">{{ $t('common.color') }}</span>
					<ColorSelect v-model="color" />
				</div>
				<ToggleSwitch
					v-model="favorite"
					:label="$t('filter.favorite')"
				/>
				<label>
					<span class="lbl">{{ $t('filter.query') }}</span>
					<textarea
						v-model="query"
						class="query"
						rows="2"
						:maxlength="MAX_QUERY"
						:placeholder="$t('filter.queryPlaceholder')"
						:aria-invalid="checked && !!parsed.error"
						spellcheck="false"
						autocapitalize="off"
						@keydown.enter.exact.prevent="save"
					/>
					<span class="below">
						<span
							class="error"
							role="alert"
						>{{ checked ? parsed.error : '' }}</span>
						<small>{{ query.length }}/{{ MAX_QUERY }}</small>
					</span>
				</label>
			</div>
			<footer>
				<template v-if="filter">
					<button
						type="button"
						class="danger"
						@click="confirming ? remove() : confirming = true"
					>
						{{ confirming ? $t('common.deleteConfirm') : `${$t('common.delete')} …` }}
					</button>
				</template>
				<span class="space" />
				<button
					type="button"
					class="btn secondary"
					@click="emit('close')"
				>
					{{ $t('common.cancel') }}
				</button>
				<button
					type="submit"
					class="btn"
					:disabled="!valid || busy"
				>
					{{ filter ? $t('common.save') : $t('common.add') }}
				</button>
			</footer>
		</form>
	</Sheet>
</template>

<style scoped>
.form { display: flex; flex-direction: column; min-height: 0; }
header, footer { display: flex; align-items: center; gap: 0.5rem; padding: 0.8rem 1rem; }
header { border-bottom: 1px solid var(--border); }
footer { border-top: 1px solid var(--border); }
h2 { margin: 0; font-size: 1.05rem; }
.space { flex: 1; }
.icon-btn { display: grid; padding: 0.2rem; border: 0; border-radius: 6px; background: none; color: var(--text-muted); cursor: pointer; }
.icon-btn:hover { background: var(--bg-hover); color: var(--text); }
.icon-btn :deep(.icon) { width: 1.3rem; height: 1.3rem; }
.body { display: grid; gap: 1.1rem; padding: 1rem; overflow-y: auto; }
.lbl { display: block; margin-bottom: 0.35rem; font-weight: 600; }
input, textarea { width: 100%; padding: 0.5rem 0.7rem; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); color: var(--text); font: inherit; }
textarea { display: block; resize: vertical; }
textarea[aria-invalid=true] { border-color: var(--danger); }
.counted { position: relative; display: block; }
.counted input { padding-right: 3.6rem; }
.counted small { position: absolute; right: 0.7rem; top: 50%; translate: 0 -50%; }
small { color: var(--text-muted); font-size: 0.8rem; }
.below { display: flex; justify-content: space-between; gap: 1rem; margin-top: 0.3rem; }
.error { color: var(--danger); font-size: 0.85rem; }
.btn.secondary { background: var(--bg-hover); color: var(--text); }
.danger { padding: 0.3rem 0; border: 0; background: none; color: var(--danger); cursor: pointer; }
.help { padding: 0.8rem; border-radius: 8px; background: var(--bg-sidebar); font-size: 0.85rem; }
.help p { margin: 0 0 0.5rem; }
.help dl { display: grid; grid-template-columns: auto 1fr; gap: 0.3rem 0.8rem; margin: 0; }
.help dd { margin: 0; color: var(--text-muted); }
</style>
