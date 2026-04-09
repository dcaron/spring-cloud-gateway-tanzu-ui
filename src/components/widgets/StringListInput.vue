<script setup lang="ts">
import { computed, ref } from "vue";

const props = defineProps<{
  modelValue: unknown;
  placeholder?: string;
}>();
const emit = defineEmits<{ "update:modelValue": [string[]] }>();

const values = computed<string[]>(() =>
  Array.isArray(props.modelValue) ? (props.modelValue as string[]) : [],
);

const draft = ref("");

function add() {
  const v = draft.value.trim();
  if (!v) return;
  emit("update:modelValue", [...values.value, v]);
  draft.value = "";
}

function remove(i: number) {
  const next = values.value.slice();
  next.splice(i, 1);
  emit("update:modelValue", next);
}
</script>

<template>
  <div>
    <div v-if="values.length > 0" class="tag-list" style="margin-bottom: 0.4rem">
      <span v-for="(v, i) in values" :key="i" class="tag">
        {{ v }}
        <button type="button" @click="remove(i)">×</button>
      </span>
    </div>
    <input
      v-model="draft"
      type="text"
      :placeholder="placeholder"
      @keydown.enter.prevent="add"
      @blur="add"
    />
  </div>
</template>
