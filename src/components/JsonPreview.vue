<script setup lang="ts">
import { computed } from "vue";
import { useRoutesStore } from "../stores/routes";

const store = useRoutesStore();
const json = computed(() => store.jsonPreview);

async function copy() {
  await navigator.clipboard.writeText(json.value);
}

function download() {
  const blob = new Blob([json.value], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "routes.json";
  a.click();
  URL.revokeObjectURL(url);
}

async function copyCfCommand() {
  const cmd = `cf bind-service <app> <gateway-service> -c '${json.value.replace(/\n/g, "")}'`;
  await navigator.clipboard.writeText(cmd);
}
</script>

<template>
  <div>
    <div style="display: flex; align-items: center; margin-bottom: 0.5rem">
      <strong style="font-size: 0.85rem">JSON preview</strong>
      <div style="flex: 1" />
      <button type="button" @click="copy">Copy</button>
      <button type="button" @click="download" style="margin-left: 0.25rem">Download</button>
      <button type="button" @click="copyCfCommand" style="margin-left: 0.25rem">Copy cf cmd</button>
    </div>
    <pre class="json-preview">{{ json }}</pre>
  </div>
</template>
