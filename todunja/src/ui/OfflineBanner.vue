<script setup lang="ts">
import {useOnline} from './useOnline'

const online = useOnline()
</script>

<template>
	<p
		v-if="!online"
		class="offline"
		role="status"
	>
		{{ $t('offline.banner') }}
	</p>
</template>

<style scoped>
.offline { position: fixed; top: env(safe-area-inset-top); left: 50%; transform: translateX(-50%); z-index: 90; margin: 0.4rem 0 0; padding: 0.3rem 0.9rem; border-radius: 999px; background: #444; color: #fff; font-size: 0.8rem; box-shadow: 0 4px 14px rgb(0 0 0 / 0.25); max-width: calc(100% - 1.5rem); text-align: center; }
</style>
