<script setup lang="ts">
import {computed} from 'vue'
import {useRoute} from 'vue-router'
import {useProjects} from '@/api/queries/projects'

const route = useRoute()
const {data: projects} = useProjects()
const project = computed(() => projects.value?.find(p => String(p.id) === route.params.id))
</script>

<template>
  <section>
    <h1>{{ project?.title ?? '…' }}</h1>
    <p class="muted">
      Aufgaben folgen in Phase 1.
    </p>
  </section>
</template>

<style scoped>
h1 { margin-top: 0; font-size: 1.6rem; }
.muted { color: var(--text-muted); }
</style>
