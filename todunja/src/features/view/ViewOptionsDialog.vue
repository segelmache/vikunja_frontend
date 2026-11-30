<script setup lang="ts">
import {useViewOptions} from '@/api/queries/viewOptions'
import {
	DATE_FILTERS,
	GROUPS,
	LAYOUTS,
	ORDER_LABELS,
	sortsFor,
	type DateFilter,
	type GroupBy,
	type Layout,
	type SortBy,
} from '@/domain/viewOptions'
import {computed} from 'vue'
import Icon from '@/ui/Icon.vue'
import Sheet from '@/ui/Sheet.vue'

const props = defineProps<{open: boolean, viewKey: string, hasSections?: boolean}>()
const emit = defineEmits<{close: []}>()

const {options, customized, update, reset} = useViewOptions(() => props.viewKey)

// Layout and section grouping only exist for projects that have sections.
const groups = computed(() => GROUPS.filter(g => g !== 'section' || props.hasSections))
const LAYOUT_LABELS: Record<Layout, string> = {list: 'Liste', board: 'Board'}
const GROUP_LABELS: Record<GroupBy, string> = {date: 'Datum', section: 'Abschnitt', none: 'Keine', priority: 'Priorität', project: 'Projekt', label: 'Etikett'}
const SORT_LABELS: Record<SortBy, string> = {date: 'Datum', priority: 'Priorität', name: 'Name', created: 'Erstellt', manual: 'Manuell'}
const DATE_LABELS: Record<DateFilter, string> = {all: 'Alle', overdue: 'Überfällig', today: 'Heute', week: 'Nächste 7 Tage', none: 'Ohne Datum'}
const PRIORITY_FILTERS = [
	{value: 'all', label: 'Alle'},
	{value: 1, label: 'Priorität 1'},
	{value: 2, label: 'Priorität 2'},
	{value: 3, label: 'Priorität 3'},
	{value: 4, label: 'Ohne Priorität'},
]

const num = (v: string) => v === 'all' ? 'all' : Number(v)
</script>

<template>
	<Sheet
		:open="open"
		label="Anzeige"
		@close="emit('close')"
	>
		<header>
			<span />
			<h2>Anzeige</h2>
			<button
				type="button"
				class="round primary"
				aria-label="Fertig"
				@click="emit('close')"
			>
				<Icon name="check" />
			</button>
		</header>

		<div class="body">
			<template v-if="hasSections">
				<h3>Layout</h3>
				<div
					class="layouts"
					role="radiogroup"
					aria-label="Layout"
				>
					<button
						v-for="l in LAYOUTS"
						:key="l"
						type="button"
						role="radio"
						class="layout"
						:class="{active: options.layout === l}"
						:aria-checked="options.layout === l"
						@click="update({layout: l})"
					>
						<span
							class="glyph"
							:class="l"
						><i /><i /><i /></span>
						{{ LAYOUT_LABELS[l] }}
					</button>
				</div>
			</template>

			<div class="group spaced">
				<label class="row">
					<span class="name">Erledigte Aufgaben</span>
					<input
						type="checkbox"
						class="switch"
						role="switch"
						:checked="options.showCompleted"
						aria-label="Erledigte Aufgaben anzeigen"
						@change="update({showCompleted: ($event.target as HTMLInputElement).checked})"
					>
				</label>
			</div>

			<h3>Sortieren</h3>
			<div class="group">
				<label class="row">
					<span class="name">Gruppierung</span>
					<select
						:value="options.groupBy"
						@change="update({groupBy: ($event.target as HTMLSelectElement).value as GroupBy})"
					>
						<option
							v-for="g in groups"
							:key="g"
							:value="g"
						>{{ GROUP_LABELS[g] }}</option>
					</select>
				</label>
				<label class="row">
					<span class="name">Sortierung</span>
					<select
						:value="options.sortBy"
						@change="update({sortBy: ($event.target as HTMLSelectElement).value as SortBy})"
					>
						<option
							v-for="s in sortsFor(viewKey)"
							:key="s"
							:value="s"
						>{{ SORT_LABELS[s] }}</option>
					</select>
				</label>
				<label
					v-if="options.sortBy !== 'manual'"
					class="row"
				>
					<span class="name">Reihenfolge</span>
					<select
						:value="options.order"
						@change="update({order: ($event.target as HTMLSelectElement).value as 'asc' | 'desc'})"
					>
						<option value="asc">{{ ORDER_LABELS[options.sortBy].asc }}</option>
						<option value="desc">{{ ORDER_LABELS[options.sortBy].desc }}</option>
					</select>
				</label>
			</div>

			<h3>Filter</h3>
			<div class="group">
				<label class="row">
					<span class="name">Datum</span>
					<select
						:value="options.dateFilter"
						@change="update({dateFilter: ($event.target as HTMLSelectElement).value as DateFilter})"
					>
						<option
							v-for="d in DATE_FILTERS"
							:key="d"
							:value="d"
						>{{ DATE_LABELS[d] }}</option>
					</select>
				</label>
				<label class="row">
					<span class="name">Priorität</span>
					<select
						:value="options.priorityFilter"
						@change="update({priorityFilter: num(($event.target as HTMLSelectElement).value) as never})"
					>
						<option
							v-for="p in PRIORITY_FILTERS"
							:key="p.value"
							:value="p.value"
						>{{ p.label }}</option>
					</select>
				</label>
			</div>

			<button
				v-if="customized"
				type="button"
				class="reset"
				@click="reset"
			>
				Zurücksetzen
			</button>
		</div>
	</Sheet>
</template>

<style scoped>
header { display: grid; grid-template-columns: 2.4rem 1fr 2.4rem; align-items: center; gap: 0.6rem; padding: 0.8rem 1rem; }
h2 { margin: 0; text-align: center; font-size: 1rem; }
.round { width: 2.4rem; height: 2.4rem; display: grid; place-items: center; border-radius: 50%; border: 1px solid var(--border); background: var(--bg); cursor: pointer; padding: 0; color: var(--text); }
.round.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-contrast); }
.round :deep(.icon) { width: 1.2rem; height: 1.2rem; }
.body { overflow-y: auto; padding: 0 1rem 1.2rem; }
h3 { margin: 1.2rem 0.2rem 0.4rem; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); }
.group { border: 1px solid var(--border); border-radius: 12px; overflow: hidden; background: var(--bg); }
.row { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.7rem 0.9rem; border-bottom: 1px solid var(--border); cursor: pointer; }
.row:last-child { border-bottom: 0; }
.name { font-weight: 500; }
select { border: 0; background: transparent; color: var(--text-muted); font: inherit; text-align: right; cursor: pointer; max-width: 55%; }
.switch { appearance: none; width: 2.7rem; height: 1.6rem; border-radius: 999px; background: var(--border); position: relative; cursor: pointer; transition: background 0.15s; flex: none; }
.switch::after { content: ''; position: absolute; top: 0.15rem; left: 0.15rem; width: 1.3rem; height: 1.3rem; border-radius: 50%; background: #fff; transition: transform 0.15s; box-shadow: 0 1px 3px rgb(0 0 0 / 0.3); }
.switch:checked { background: #058527; }
.switch:checked::after { transform: translateX(1.1rem); }
.layouts { display: flex; gap: 0.8rem; justify-content: center; margin-bottom: 0.4rem; }
.layout { display: grid; justify-items: center; gap: 0.4rem; background: none; border: 0; cursor: pointer; font: inherit; color: var(--text-muted); padding: 0.2rem; }
.layout.active { color: var(--text); font-weight: 600; }
.glyph { width: 3.4rem; height: 4.4rem; border: 2px solid var(--border); border-radius: 10px; display: flex; flex-direction: column; gap: 0.25rem; padding: 0.5rem 0.4rem; background: var(--bg-sidebar); }
.glyph.board { flex-direction: row; }
.glyph i { flex: 1; border-radius: 3px; background: var(--border); }
.glyph.list i { flex: none; height: 0.35rem; }
.layout.active .glyph { border-color: var(--text); }
.layout.active .glyph i { background: var(--text-muted); }
.spaced { margin-top: 1rem; }
.reset { margin-top: 1rem; background: none; border: 0; color: var(--accent); cursor: pointer; font: inherit; }
</style>
