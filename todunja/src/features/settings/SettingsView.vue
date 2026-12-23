<script setup lang="ts">
import {computed} from 'vue'
import {useRoute} from 'vue-router'
import {useInstance, useNativeUrl} from '@/api/queries/account'
import {usePushKey} from '@/api/queries/push'
import {useSettingsFields} from '@/api/queries/settings'
import type {SectionId} from '@/domain/settingsSchema'
import Icon from '@/ui/Icon.vue'
import AccountSection from './AccountSection.vue'
import BotsSection from './BotsSection.vue'
import CaldavSection from './CaldavSection.vue'
import DataSection from './DataSection.vue'
import FieldSection from './FieldSection.vue'
import GeneralSection from './GeneralSection.vue'
import LinkedAccountsSection from './LinkedAccountsSection.vue'
import NotificationsSection from './NotificationsSection.vue'
import SecuritySection from './SecuritySection.vue'
import SessionsSection from './SessionsSection.vue'
import TokensSection from './TokensSection.vue'
import WebhooksSection from './WebhooksSection.vue'

type PageId = SectionId | 'notifications' | 'security' | 'tokens' | 'caldav' | 'webhooks' | 'bots' | 'linked' | 'sessions' | 'data'

const route = useRoute()
const {data: schema} = useSettingsFields()
const {data: instance} = useInstance()
const {data: nativeUrl} = useNativeUrl()
const {data: pushKey} = usePushKey()

// Sections that have nothing to show stay out of the menu, so a server without new settings has no "more".
const pages = computed<PageId[]>(() => {
	const placed = schema.value?.placed
	const optional: SectionId[] = ['reminders', 'privacy']
	return [
		'account', 'general',
		...(pushKey.value ? ['notifications' as const] : []),
		...optional.filter(s => placed?.[s].length),
		'security', 'tokens', 'caldav', 'webhooks', 'bots',
		...(instance.value?.auth?.openid_connect?.enabled ? ['linked' as const] : []),
		'sessions', 'data',
		...(placed?.more.length ? ['more' as const] : []),
	]
})

const current = computed<PageId>(() => {
	const wanted = route.params.section
	return pages.value.find(p => p === wanted) ?? 'account'
})
</script>

<template>
	<section class="settings">
		<h1>{{ $t('settings.title') }}</h1>
		<div class="layout">
			<nav :aria-label="$t('settings.navLabel')">
				<RouterLink
					v-for="p in pages"
					:key="p"
					:to="{name: 'settings', params: {section: p}}"
					class="entry"
					:class="{active: current === p}"
					:aria-current="current === p ? 'page' : undefined"
				>
					{{ $t(`settings.sections.${p}`) }}
				</RouterLink>
				<a
					v-if="nativeUrl"
					:href="nativeUrl"
					:title="nativeUrl"
					target="_blank"
					rel="noopener noreferrer"
					class="entry external"
				>
					{{ $t('settings.openNative') }}
					<Icon name="external" />
				</a>
			</nav>
			<div class="panel">
				<h2>{{ $t(`settings.sections.${current}`) }}</h2>
				<AccountSection v-if="current === 'account'" />
				<GeneralSection v-else-if="current === 'general'" />
				<NotificationsSection
					v-else-if="current === 'notifications' && pushKey"
					:publicKey="pushKey"
				/>
				<SecuritySection v-else-if="current === 'security'" />
				<TokensSection v-else-if="current === 'tokens'" />
				<CaldavSection v-else-if="current === 'caldav'" />
				<WebhooksSection v-else-if="current === 'webhooks'" />
				<BotsSection v-else-if="current === 'bots'" />
				<LinkedAccountsSection v-else-if="current === 'linked'" />
				<SessionsSection v-else-if="current === 'sessions'" />
				<DataSection v-else-if="current === 'data'" />
				<FieldSection
					v-else-if="current !== 'notifications'"
					:section="current"
				/>
			</div>
		</div>
	</section>
</template>

<style scoped>
h1 { margin: 0 0 1rem; font-size: 1.9rem; }
h2 { margin: 0 0 0.5rem; font-size: 1.2rem; }
.layout { display: grid; grid-template-columns: 12rem 1fr; gap: 2rem; align-items: start; max-width: 52rem; }
nav { display: flex; flex-direction: column; gap: 0.15rem; position: sticky; top: 1rem; }
.entry { padding: 0.4rem 0.6rem; border-radius: 6px; color: inherit; text-decoration: none; }
.external { display: flex; align-items: center; gap: 0.4rem; }
.external .icon { width: 1rem; height: 1rem; flex: none; }
.entry:hover { background: var(--bg-hover); }
.entry.active { background: var(--bg-active); font-weight: 600; }
@media (max-width: 700px) {
	.layout { grid-template-columns: 1fr; gap: 1rem; }
	nav { flex-direction: row; overflow-x: auto; position: static; }
	.entry { white-space: nowrap; }
}
</style>
