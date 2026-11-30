<script setup lang="ts">
import {computed} from 'vue'
import {useI18n} from 'vue-i18n'
import {useProjects} from '@/api/queries/projects'
import {useSaveSetting, useTimezones} from '@/api/queries/settings'
import {humanize, parseValue, type PlacedField} from '@/domain/settingsSchema'
import {showToast} from '@/ui/toast'
import {errorMessage} from './errorMessage'

const props = defineProps<{field: PlacedField, value: unknown}>()

const {t, te, locale} = useI18n()
const save = useSaveSetting()
const {data: projects} = useProjects()
const {data: timezones} = useTimezones()

const label = computed(() => te(`settings.fields.${props.field.key}`) ? t(`settings.fields.${props.field.key}`) : humanize(props.field.key))
const hint = computed(() => te(`settings.hints.${props.field.key}`) ? t(`settings.hints.${props.field.key}`) : props.field.description)
const id = computed(() => `setting-${props.field.key}`)

// 0 = Sunday … 6 = Saturday, named in the current language.
const weekdays = computed(() => Array.from({length: 7}, (_, i) => ({
	value: i,
	label: new Intl.DateTimeFormat(locale.value, {weekday: 'long', timeZone: 'UTC'}).format(new Date(Date.UTC(2023, 0, 1 + i))),
})))

const languages = computed(() => {
	const known = ['de-DE', 'en']
	const current = typeof props.value === 'string' && props.value ? props.value : ''
	return current && !known.includes(current) ? [...known, current] : known
})

const zones = computed(() => {
	const all = timezones.value ?? []
	const current = typeof props.value === 'string' ? props.value : ''
	return current && !all.includes(current) ? [current, ...all] : all
})

const text = computed(() => props.value === null || props.value === undefined ? '' : String(props.value))

function commit(raw: string | boolean) {
	// "None" for the default project is 0; an emptied number or time has no valid value to send.
	const value = props.field.widget === 'project' && raw === '' ? 0 : parseValue(props.field, raw)
	if (value === null || value === (props.value ?? (props.field.widget === 'project' ? 0 : undefined))) {
		return
	}
	save.mutate({key: props.field.key, value}, {
		onSuccess: () => showToast(t('settings.saved'), {timeout: 1500}),
		onError: e => showToast(errorMessage(e), {kind: 'error'}),
	})
}

const onSelect = (e: Event) => commit((e.target as HTMLSelectElement).value)
const onInput = (e: Event) => commit((e.target as HTMLInputElement).value)
</script>

<template>
	<div class="field">
		<div class="meta">
			<label :for="id">{{ label }}</label>
			<p
				v-if="hint"
				class="hint"
			>
				{{ hint }}
			</p>
		</div>

		<input
			v-if="field.widget === 'switch'"
			:id="id"
			type="checkbox"
			role="switch"
			:checked="value === true"
			@change="commit(($event.target as HTMLInputElement).checked)"
		>
		<select
			v-else-if="field.widget === 'weekday'"
			:id="id"
			:value="value ?? 1"
			@change="onSelect"
		>
			<option
				v-for="d in weekdays"
				:key="d.value"
				:value="d.value"
			>
				{{ d.label }}
			</option>
		</select>
		<select
			v-else-if="field.widget === 'timezone'"
			:id="id"
			:value="text"
			@change="onSelect"
		>
			<option
				v-for="z in zones"
				:key="z"
				:value="z"
			>
				{{ z }}
			</option>
		</select>
		<select
			v-else-if="field.widget === 'project'"
			:id="id"
			:value="text"
			@change="onSelect"
		>
			<option value="">
				{{ $t('settings.none') }}
			</option>
			<option
				v-for="p in (projects ?? []).filter(p => !p.is_archived)"
				:key="p.id"
				:value="p.id"
			>
				{{ p.title }}
			</option>
		</select>
		<select
			v-else-if="field.widget === 'language'"
			:id="id"
			:value="text"
			@change="onSelect"
		>
			<option
				v-if="!text"
				value=""
			>
				{{ $t('settings.none') }}
			</option>
			<option
				v-for="l in languages"
				:key="l"
				:value="l"
			>
				{{ l }}
			</option>
		</select>
		<select
			v-else-if="field.widget === 'select'"
			:id="id"
			:value="text"
			@change="onSelect"
		>
			<option
				v-for="o in field.enum"
				:key="o"
				:value="o"
			>
				{{ o }}
			</option>
		</select>
		<input
			v-else-if="field.widget === 'time'"
			:id="id"
			type="time"
			:value="text"
			@change="onInput"
		>
		<input
			v-else-if="field.widget === 'number'"
			:id="id"
			type="number"
			:min="field.min"
			:max="field.max"
			:step="field.kind === 'integer' ? 1 : 'any'"
			:value="text"
			@change="onInput"
		>
		<input
			v-else
			:id="id"
			type="text"
			:value="text"
			@change="onInput"
		>
	</div>
</template>

<style scoped>
.field { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: 0.8rem 0; border-bottom: 1px solid var(--border); }
.meta { min-width: 0; }
label { font-weight: 600; }
.hint { margin: 0.2rem 0 0; font-size: 0.82rem; color: var(--text-muted); }
input[type='text'], input[type='number'], input[type='time'], select { max-width: 55%; border: 1px solid var(--border); border-radius: 8px; padding: 0.4rem 0.55rem; background: var(--bg); color: var(--text); font: inherit; }
input[type='checkbox'] { appearance: none; flex: none; width: 2.5rem; height: 1.4rem; border-radius: 1rem; background: var(--border); position: relative; cursor: pointer; transition: background 0.15s; }
input[type='checkbox']::after { content: ''; position: absolute; top: 0.15rem; left: 0.15rem; width: 1.1rem; height: 1.1rem; border-radius: 50%; background: #fff; transition: transform 0.15s; }
input[type='checkbox']:checked { background: var(--accent); }
input[type='checkbox']:checked::after { transform: translateX(1.1rem); }
input:focus-visible, select:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
</style>
