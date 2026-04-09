<script setup lang="ts">
import { computed, ref } from "vue";
import type { FactorySpec } from "../catalog/types";

const props = defineProps<{
  label: string;
  factories: FactorySpec[];
}>();

const emit = defineEmits<{ pick: [string] }>();

const open = ref(false);
const query = ref("");

const byCategory = computed(() => {
  const q = query.value.trim().toLowerCase();
  const filtered = q
    ? props.factories.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          f.description.toLowerCase().includes(q),
      )
    : props.factories;
  const map = new Map<string, FactorySpec[]>();
  for (const f of filtered) {
    if (!map.has(f.category)) map.set(f.category, []);
    map.get(f.category)!.push(f);
  }
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
});

function pick(name: string) {
  emit("pick", name);
  open.value = false;
  query.value = "";
}
</script>

<template>
  <div style="position: relative; display: inline-block">
    <button type="button" @click="open = !open">{{ label }}</button>
    <div
      v-if="open"
      style="
        position: absolute;
        top: 100%;
        right: 0;
        z-index: 10;
        background: var(--bg-panel);
        border: 1px solid var(--border);
        border-radius: 4px;
        width: 340px;
        max-height: 400px;
        overflow-y: auto;
        padding: 0.5rem;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
      "
    >
      <input
        v-model="query"
        type="text"
        placeholder="Search..."
        style="margin-bottom: 0.5rem"
        @keydown.escape="open = false"
      />
      <div v-for="[cat, facs] in byCategory" :key="cat" style="margin-bottom: 0.5rem">
        <div
          style="
            font-size: 0.7rem;
            text-transform: uppercase;
            color: var(--fg-muted);
            padding: 0.25rem 0.5rem;
          "
        >
          {{ cat }}
        </div>
        <button
          v-for="f in facs"
          :key="f.name"
          type="button"
          style="
            display: block;
            width: 100%;
            text-align: left;
            border: none;
            background: transparent;
            padding: 0.4rem 0.5rem;
            border-radius: 3px;
          "
          @mouseover="($event.target as HTMLElement).style.background = '#eef2ff'"
          @mouseleave="($event.target as HTMLElement).style.background = 'transparent'"
          @click="pick(f.name)"
        >
          <div style="font-family: var(--mono); font-size: 0.85rem">{{ f.name }}</div>
          <div style="font-size: 0.75rem; color: var(--fg-muted)">{{ f.description }}</div>
        </button>
      </div>
    </div>
  </div>
</template>
