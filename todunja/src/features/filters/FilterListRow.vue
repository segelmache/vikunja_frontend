<script setup lang="ts">
import {computed} from 'vue'
import {useFilterTasks, type AppFilter} from '@/api/queries/filters'
import {openItemMenu} from '@/features/menus/itemMenus'
import ListRow from './ListRow.vue'

const props = defineProps<{filter: AppFilter}>()
const emit = defineEmits<{edit: []}>()
const {data: tasks} = useFilterTasks(() => props.filter)
const count = computed(() => tasks.value?.filter(t => !t.done).length)
</script>

<template>
	<ListRow
		:to="{name: 'filter', params: {id: filter.id}}"
		icon="drop"
		:color="filter.color"
		:title="filter.title ?? ''"
		:count="count"
		:editLabel="$t('filter.edit')"
		@edit="emit('edit')"
		@menu="openItemMenu($event, 'filter', filter)"
	/>
</template>
