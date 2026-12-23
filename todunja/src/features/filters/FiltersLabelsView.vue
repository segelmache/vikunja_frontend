<script setup lang="ts">
import {computed, ref} from 'vue'
import type {Label} from '@/api/generated'
import {useAppFilters, type AppFilter} from '@/api/queries/filters'
import {useLabels} from '@/api/queries/labels'
import {useTaskCounts} from '@/api/queries/tasks'
import {useCurrentUser} from '@/api/queries/user'
import LabelDialog from '@/features/labels/LabelDialog.vue'
import {openItemMenu} from '@/features/menus/itemMenus'
import UserAvatar from '@/ui/UserAvatar.vue'
import FilterDialog from './FilterDialog.vue'
import FilterListRow from './FilterListRow.vue'
import ListGroup from './ListGroup.vue'
import ListRow from './ListRow.vue'

const {data: user} = useCurrentUser()
const {filters} = useAppFilters()
const {data: labels} = useLabels()
const counts = useTaskCounts()
const name = computed(() => user.value?.name || user.value?.username || '')

// "new" opens the dialog empty.
const filter = ref<AppFilter | 'new' | null>(null)
const label = ref<Label | 'new' | null>(null)
</script>

<template>
	<section>
		<h1>{{ $t('nav.filtersLabels') }}</h1>
		<ListGroup
			:title="$t('filter.mine')"
			:addLabel="$t('filter.add')"
			@add="filter = 'new'"
		>
			<template #lead>
				<UserAvatar
					:name="name"
					square
				/>
			</template>
			<FilterListRow
				v-for="f in filters"
				:key="f.id"
				:filter="f"
				@edit="filter = f"
			/>
			<li
				v-if="filters && !filters.length"
				class="muted"
			>
				{{ $t('filter.empty') }}
			</li>
		</ListGroup>
		<ListGroup
			:title="$t('label.heading')"
			:addLabel="$t('label.add')"
			@add="label = 'new'"
		>
			<ListRow
				v-for="l in labels"
				:key="l.id"
				:to="{name: 'label', params: {id: l.id}}"
				icon="tag"
				:color="l.hex_color"
				:title="l.title ?? ''"
				:count="counts.labels.get(l.id!)"
				:editLabel="$t('label.edit')"
				@edit="label = l"
				@menu="openItemMenu($event, 'label', l)"
			/>
			<li
				v-if="labels && !labels.length"
				class="muted"
			>
				{{ $t('label.empty') }}
			</li>
		</ListGroup>
		<FilterDialog
			:open="filter !== null"
			:filter="filter === 'new' ? undefined : filter ?? undefined"
			@close="filter = null"
		/>
		<LabelDialog
			:open="label !== null"
			:label="label === 'new' ? undefined : label ?? undefined"
			@close="label = null"
		/>
	</section>
</template>

<style scoped>
h1 { margin: 0 0 1.4rem; font-size: 1.7rem; }
.muted { padding: 0.8rem 0.2rem; color: var(--text-muted); }
</style>
