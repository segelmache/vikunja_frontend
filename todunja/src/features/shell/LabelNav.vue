<script setup lang="ts">
import {useLabels} from '@/api/queries/labels'
import {labelColor} from '@/domain/labels'

const {data: labels} = useLabels()
</script>

<template>
	<div v-if="labels?.length">
		<h2>Etiketten</h2>
		<ul class="list">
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
h2 { margin: 1.4rem 0.6rem 0.4rem; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); }
.list { list-style: none; margin: 0; padding: 0; }
.item { display: flex; align-items: center; gap: 0.6rem; padding: 0.35rem 0.6rem; border-radius: 6px; color: inherit; text-decoration: none; }
.item:hover { background: var(--bg-hover); }
.item.router-link-active { background: var(--bg-active); font-weight: 600; }
.dot { width: 10px; height: 10px; border-radius: 50%; flex: none; }
.title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
