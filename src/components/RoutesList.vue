<script setup lang="ts">
import { computed } from "vue";
import { useRoutesStore } from "../stores/routes";

const store = useRoutesStore();

const rows = computed(() =>
  store.doc.routes.map((r) => ({
    id: r.id,
    label: r.path || r.uri || "(new route)",
  })),
);
</script>

<template>
  <div class="routes-list">
    <div style="display: flex; align-items: center; margin-bottom: 0.5rem">
      <strong style="font-size: 0.85rem">Routes</strong>
      <div style="flex: 1" />
      <button type="button" @click="store.addRoute()">+ New</button>
    </div>
    <ul v-if="rows.length > 0">
      <li
        v-for="r in rows"
        :key="r.id"
        :class="{ active: r.id === store.selectedRouteId }"
        @click="store.selectRoute(r.id)"
      >
        {{ r.label }}
      </li>
    </ul>
    <div v-else class="empty">No routes yet. Click "+ New".</div>
  </div>
</template>
