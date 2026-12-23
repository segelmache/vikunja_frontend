<script setup lang="ts">
import {computed} from 'vue'
import {useFilterTasks, type AppFilter} from '@/api/queries/filters'
import {cssColor} from '@/domain/colors'
import {openItemMenu} from '@/features/menus/itemMenus'
import NavRow from '@/features/shell/NavRow.vue'

const props = defineProps<{filter: AppFilter}>()
const {data: tasks} = useFilterTasks(() => props.filter)
const count = computed(() => tasks.value?.filter(t => !t.done).length)
</script>

<template>
	<NavRow
		:to="{name: 'filter', params: {id: filter.id}}"
		icon="drop"
		fillActive
		:color="cssColor(filter.color)"
		:title="filter.title ?? ''"
		:count="count"
		hasMenu
		@menu="openItemMenu($event, 'filter', filter)"
	/>
</template>
