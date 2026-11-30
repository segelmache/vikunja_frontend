<script setup lang="ts">
import {computed} from 'vue'
import {useCurrentUser} from '@/api/queries/user'
import {useSettingsFields} from '@/api/queries/settings'
import type {SectionId} from '@/domain/settingsSchema'
import SettingField from './SettingField.vue'

// Renders whatever fields the server's description puts into this section.
const props = defineProps<{section: SectionId}>()

const {data: user} = useCurrentUser()
const {data: schema} = useSettingsFields()

const fields = computed(() => schema.value?.placed[props.section] ?? [])
const settings = computed(() => (user.value?.settings ?? {}) as Record<string, unknown>)
</script>

<template>
	<div>
		<p
			v-if="section === 'more'"
			class="note"
		>
			{{ $t('settings.moreHint') }}
		</p>
		<p
			v-if="schema && !schema.fromServer"
			class="note"
		>
			{{ $t('settings.offlineSchema') }}
		</p>
		<SettingField
			v-for="f in fields"
			:key="f.key"
			:field="f"
			:value="settings[f.key]"
		/>
		<slot />
	</div>
</template>

<style scoped>
.note { margin: 0 0 0.6rem; font-size: 0.85rem; color: var(--text-muted); }
</style>
