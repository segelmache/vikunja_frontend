<script setup lang="ts">
import AppSidebar from './AppSidebar.vue'
</script>

<template>
  <div class="shell">
    <AppSidebar />
    <main class="content">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.shell { display: grid; grid-template-columns: var(--sidebar-width) 1fr; height: 100%; }
.content { overflow-y: auto; padding: 2rem 1.5rem; }
.content > :deep(*) { max-width: 720px; margin-inline: auto; }
@media (max-width: 800px) {
	.shell { grid-template-columns: 1fr; }
}
</style>
