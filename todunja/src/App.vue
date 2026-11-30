<script setup lang="ts">
import {useApplyLocale} from '@/api/queries/locale'
import OfflineBanner from '@/ui/OfflineBanner.vue'
import ToastHost from '@/ui/ToastHost.vue'

useApplyLocale()
</script>

<template>
	<RouterView />
	<ToastHost />
	<OfflineBanner />
</template>
