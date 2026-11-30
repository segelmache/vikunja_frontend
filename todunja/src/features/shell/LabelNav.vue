<script setup lang="ts">
import {ref} from 'vue'
import {useLabels} from '@/api/queries/labels'
import {labelColor} from '@/domain/labels'
import LabelDialog from '@/features/labels/LabelDialog.vue'
import Icon from '@/ui/Icon.vue'

const {data: labels} = useLabels()
const creating = ref(false)
</script>

<template>
	<div>
		<div class="heading">
			<h2>{{ $t('label.heading') }}</h2>
			<button
				class="add"
				:aria-label="$t('label.add')"
				:title="$t('label.add')"
				@click="creating = true"
			>
				<Icon name="plus" />
			</button>
		</div>
		<LabelDialog
			:open="creating"
			@close="creating = false"
		/>
		<ul
			v-if="labels?.length"
			class="list"
		>
			<li
				v-for="label in labels"
				:key="label.id"
			>
				<RouterLink
					:to="{name: 'label', params: {id: label.id}}"
					class="item"
				>
					<span
						class="dot"
						:style="{background: labelColor(label) ?? 'var(--text-muted)'}"
					/>
					<span class="title">{{ label.title }}</span>
				</RouterLink>
			</li>
		</ul>
	</div>
</template>

<style scoped>
h2 { margin: 0; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); }
.heading { display: flex; align-items: center; justify-content: space-between; margin: 1.4rem 0.6rem 0.4rem; }
.add { background: none; border: 0; cursor: pointer; color: var(--text-muted); padding: 0.2rem; border-radius: 6px; display: grid; }
.add:hover { background: var(--bg-hover); color: var(--text); }
.add :deep(.icon) { width: 1rem; height: 1rem; }
.list { list-style: none; margin: 0; padding: 0; }
.item { display: flex; align-items: center; gap: 0.6rem; padding: 0.35rem 0.6rem; border-radius: 6px; color: inherit; text-decoration: none; }
.item:hover { background: var(--bg-hover); }
.item.router-link-active { background: var(--bg-active); font-weight: 600; }
.dot { width: 10px; height: 10px; border-radius: 50%; flex: none; }
.title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
