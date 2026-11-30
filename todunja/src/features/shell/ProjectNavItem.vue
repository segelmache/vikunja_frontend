<script setup lang="ts">
import type {ProjectNode} from '@/domain/projectTree'

defineProps<{node: ProjectNode}>()
</script>

<template>
  <li>
    <RouterLink
      :to="{name: 'project', params: {id: node.project.id}}"
      class="item"
    >
      <span
        class="dot"
        :style="{background: node.project.hex_color ? `#${node.project.hex_color}` : 'var(--text-muted)'}"
      />
      <span class="title">{{ node.project.title }}</span>
    </RouterLink>
    <ul
      v-if="node.children.length"
      class="nested"
    >
      <ProjectNavItem
        v-for="child in node.children"
        :key="child.project.id"
        :node="child"
      />
    </ul>
  </li>
</template>

<style scoped>
.item { display: flex; align-items: center; gap: 0.6rem; padding: 0.35rem 0.6rem; border-radius: 6px; color: inherit; text-decoration: none; }
.item:hover { background: var(--bg-hover); }
.item.router-link-active { background: var(--bg-active); font-weight: 600; }
.dot { width: 10px; height: 10px; border-radius: 50%; flex: none; }
.title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nested { list-style: none; margin: 0; padding-left: 1rem; }
</style>
