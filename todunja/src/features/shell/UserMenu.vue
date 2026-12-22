<script setup lang="ts">
import {computed, ref} from 'vue'
import {useCurrentUser} from '@/api/queries/user'
import Icon from '@/ui/Icon.vue'
import UserAvatar from '@/ui/UserAvatar.vue'
import {useSignOut} from './useSignOut'

const {data: user} = useCurrentUser()
const {signOut} = useSignOut()
const open = ref(false)
const name = computed(() => user.value?.name || user.value?.username || '')
</script>

<template>
	<div
		class="menu"
		@keydown.esc.stop="open = false"
	>
		<button
			class="trigger"
			:aria-expanded="open"
			:aria-label="$t('nav.account', {name})"
			@click="open = !open"
		>
			<UserAvatar :name="name" />
			<strong>{{ name }}</strong>
			<Icon name="chevron" />
		</button>
		<template v-if="open">
			<div
				class="outside"
				@click="open = false"
			/>
			<div class="popup">
				<RouterLink
					:to="{name: 'settings'}"
					@click="open = false"
				>
					<Icon name="settings" />{{ $t('settings.title') }}
				</RouterLink>
				<button @click="signOut">
					<Icon name="signOut" />{{ $t('nav.signOut') }}
				</button>
			</div>
		</template>
	</div>
</template>

<style scoped>
.menu { position: relative; min-width: 0; flex: 1; }
.trigger { display: flex; align-items: center; gap: 0.5rem; max-width: 100%; padding: 0.3rem 0.4rem; border: 0; border-radius: 6px; background: none; cursor: pointer; }
.trigger:hover { background: var(--bg-hover); }
.trigger strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
.trigger > :deep(.icon) { width: 1rem; height: 1rem; transform: rotate(90deg); color: var(--text-muted); }
.outside { position: fixed; inset: 0; z-index: 29; }
.popup { position: absolute; top: 100%; left: 0; z-index: 30; min-width: 13rem; margin-top: 0.3rem; padding: 0.35rem; border: 1px solid var(--border); border-radius: 10px; background: var(--bg); box-shadow: 0 8px 28px rgb(0 0 0 / 0.16); }
.popup > * { display: flex; align-items: center; gap: 0.6rem; width: 100%; padding: 0.45rem 0.5rem; border: 0; border-radius: 6px; background: none; color: inherit; text-decoration: none; cursor: pointer; }
.popup > *:hover { background: var(--bg-hover); }
.popup :deep(.icon) { width: 1.2rem; height: 1.2rem; color: var(--text-muted); }
</style>
