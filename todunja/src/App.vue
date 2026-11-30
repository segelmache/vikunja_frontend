<script setup lang="ts">
import {useApplyLocale} from '@/api/queries/locale'
import ToastHost from '@/ui/ToastHost.vue'

useApplyLocale()
</script>

<template>
	<RouterView />
	<ToastHost />
</template>
