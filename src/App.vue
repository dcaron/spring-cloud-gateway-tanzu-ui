<script setup lang="ts">
import { onMounted } from "vue";
import JsonPreview from "./components/JsonPreview.vue";
import RouteEditor from "./components/RouteEditor.vue";
import RoutesList from "./components/RoutesList.vue";
import { useRoutesStore } from "./stores/routes";

const store = useRoutesStore();

onMounted(() => {
  void store.init();
});
</script>

<template>
  <div class="app">
    <div class="topbar">
      <h1>SCG-UI</h1>
      <span style="color: var(--fg-muted); font-size: 0.8rem">
        Spring Cloud Gateway on Tanzu — route editor
      </span>
      <div class="spacer" />
    </div>
    <div v-if="store.ready" class="main">
      <div class="pane"><RoutesList /></div>
      <div class="pane"><RouteEditor /></div>
      <div class="pane"><JsonPreview /></div>
    </div>
    <div v-else class="pane empty">Loading…</div>
  </div>
</template>
