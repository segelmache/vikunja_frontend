<script setup lang="ts">
import {useLocaleSetting} from '@/api/queries/locale'
import {LOCALE_SETTINGS, type LocaleSetting} from '@/i18n'
import FieldSection from './FieldSection.vue'

// The app's own language lives with the account too (frontend_settings), next to the schema-driven fields.
const {setting: language, set: setLanguage} = useLocaleSetting()
</script>

<template>
	<FieldSection section="general">
		<div class="field">
			<label for="app-language">{{ $t('language.heading') }}</label>
			<select
				id="app-language"
				:value="language"
				@change="setLanguage(($event.target as HTMLSelectElement).value as LocaleSetting)"
			>
				<option
					v-for="l in LOCALE_SETTINGS"
					:key="l"
					:value="l"
				>
					{{ $t(`language.${l}`) }}
				</option>
			</select>
		</div>
	</FieldSection>
</template>

<style scoped>
.field { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: 0.8rem 0; border-bottom: 1px solid var(--border); }
label { font-weight: 600; }
select { max-width: 55%; border: 1px solid var(--border); border-radius: 8px; padding: 0.4rem 0.55rem; background: var(--bg); color: var(--text); font: inherit; }
</style>
