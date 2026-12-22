<script setup lang="ts">
import {computed, ref} from 'vue'
import {useRoute} from 'vue-router'
import {useAppFilters, useFavoriteFilter, useFilterTasks} from '@/api/queries/filters'
import {useViewOptions} from '@/api/queries/viewOptions'
import {cssColor} from '@/domain/colors'
import DayGroupedTasks from '@/features/tasks/DayGroupedTasks.vue'
import TaskList from '@/features/tasks/TaskList.vue'
import TaskSections from '@/features/view/TaskSections.vue'
import {useTaskView} from '@/features/view/useTaskView'
import ViewHeader from '@/features/view/ViewHeader.vue'
import Icon from '@/ui/Icon.vue'
import FilterDialog from './FilterDialog.vue'

const route = useRoute()
const id = computed(() => Number(route.params.id))
const viewKey = computed(() => `filter:${id.value}`)
const {filters} = useAppFilters()
const filter = computed(() => filters.value?.find(f => f.id === id.value))
const missing = computed(() => !!filters.value && !filter.value)

const {options} = useViewOptions(() => viewKey.value)
const {data: tasks, isPending} = useFilterTasks(() => filter.value, () => options.value.showCompleted)
const {visible, sections, openCount, sorter} = useTaskView(() => tasks.value, options)
const favorite = useFavoriteFilter()
const editing = ref(false)
</script>

<template>
	<section>
		<p
			v-if="missing"
			class="muted empty"
		>
			{{ $t('filter.missing') }}
		</p>
		<template v-else>
			<ViewHeader
				:title="filter?.title ?? '…'"
				:viewKey="viewKey"
				:count="tasks ? openCount : undefined"
			>
				<template #lead>
					<Icon
						name="drop"
						:style="{color: cssColor(filter?.color) ?? 'var(--text-muted)'}"
					/>
				</template>
				<template
					v-if="filter"
					#actions
				>
					<button
						class="act"
						:class="{on: filter.is_favorite}"
						:aria-pressed="!!filter.is_favorite"
						:aria-label="filter.is_favorite ? $t('project.unfavorite') : $t('project.favoriteAdd')"
						:disabled="favorite.isPending.value"
						@click="favorite.mutate({filter, favorite: !filter.is_favorite})"
					>
						<Icon name="star" />
					</button>
					<button
						class="act"
						:aria-label="$t('filter.edit')"
						:title="$t('filter.edit')"
						@click="editing = true"
					>
						<Icon name="edit" />
					</button>
					<FilterDialog
						:open="editing"
						:filter="filter"
						@close="editing = false"
					/>
				</template>
			</ViewHeader>
			<p
				v-if="filter?.description"
				class="muted description"
			>
				{{ filter.description }}
			</p>
			<p
				v-if="isPending"
				class="muted"
			>
				{{ $t('common.loading') }}
			</p>
			<template v-else>
				<DayGroupedTasks
					v-if="options.groupBy === 'date'"
					:tasks="visible"
					:sorter="sorter"
					showUndated
					showProject
				/>
				<TaskList
					v-else-if="options.groupBy === 'none'"
					:tasks="visible"
				/>
				<TaskSections
					v-else
					:sections="sections"
					:showProject="options.groupBy !== 'project'"
				/>
				<p
					v-if="!visible.length"
					class="muted empty"
				>
					{{ $t('filter.none') }}
				</p>
			</template>
		</template>
	</section>
</template>

<style scoped>
.act { background: none; border: 0; cursor: pointer; color: var(--text-muted); padding: 0.4rem; border-radius: 8px; margin-top: 0.3rem; display: grid; }
.act:hover { background: var(--bg-hover); color: var(--text); }
.act.on { color: #e7b416; }
.act.on :deep(.icon) { fill: currentcolor; }
.muted { color: var(--text-muted); }
.description { margin: -0.6rem 0 1.2rem; white-space: pre-line; }
.empty { text-align: center; padding: 1.5rem 0; }
</style>
