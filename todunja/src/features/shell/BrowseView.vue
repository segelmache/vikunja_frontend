<script setup lang="ts">
import {useLocaleSetting} from '@/api/queries/locale'
import {LOCALE_SETTINGS, type LocaleSetting} from '@/i18n'
import {useCurrentUser} from '@/api/queries/user'
import {useSignOut} from './useSignOut'
import SearchBox from './SearchBox.vue'
import FavoritesNav from './FavoritesNav.vue'
import NavRow from './NavRow.vue'
import ProjectNav from './ProjectNav.vue'

const {data: user} = useCurrentUser()
const {signOut} = useSignOut()
const {setting: language, set: setLanguage} = useLocaleSetting()
</script>

<template>
	<section>
		<h1>{{ $t('nav.browse') }}</h1>
		<SearchBox />
		<NavRow
			class="first"
			:to="{name: 'filters-labels'}"
			icon="grid"
			:title="$t('nav.filtersLabels')"
		/>
		<FavoritesNav />
		<ProjectNav />
		<label class="language">
			<span>{{ $t('language.heading') }}</span>
			<select
				:value="language"
				:aria-label="$t('language.heading')"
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
		</label>
		<RouterLink
			:to="{name: 'settings'}"
			class="settings"
		>
			{{ $t('settings.title') }}
		</RouterLink>
		<footer>
			<span>{{ user?.name || user?.username }}</span>
			<button
				class="link"
				@click="signOut"
			>
				{{ $t('nav.signOut') }}
			</button>
		</footer>
	</section>
</template>

<style scoped>
h1 { margin: 0 0 0.5rem; font-size: 1.9rem; }
.first { margin-top: 0.8rem; }
label.language { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-top: 2rem; padding: 0 0.6rem; color: var(--text-muted); }
label.language select { border: 1px solid var(--border); border-radius: 8px; padding: 0.35rem 0.5rem; background: var(--bg); color: var(--text); font: inherit; }
a.settings { display: block; margin-top: 1rem; padding: 0.5rem 0.6rem; border-radius: 6px; color: inherit; text-decoration: none; }
a.settings:hover { background: var(--bg-hover); }
footer { display: flex; justify-content: space-between; margin-top: 2rem; padding: 1rem 0.6rem; border-top: 1px solid var(--border); color: var(--text-muted); }
.link { background: none; border: 0; color: var(--accent); cursor: pointer; }
</style>
