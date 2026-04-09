<script setup lang="ts">
import type { ArgSpec, EnumArg, FactorySpec, NumberArg, StringArg, StringListArg } from "../catalog/types";
import type { FactoryInstance } from "../model/routes";
import StringListInput from "./widgets/StringListInput.vue";
import { useRoutesStore } from "../stores/routes";

const props = defineProps<{
  spec: FactorySpec;
  instance: FactoryInstance;
}>();

const store = useRoutesStore();

function setArg(key: string, value: unknown) {
  props.instance.args[key] = value;
  store.touch();
}

// Type-narrowing helpers used from the template. Vue's template compiler
// can't parse inline `(arg as X).y` assertions, so we expose them as fns.
const asString = (a: ArgSpec) => a as StringArg;
const asNumber = (a: ArgSpec) => a as NumberArg;
const asEnum = (a: ArgSpec) => a as EnumArg;
const asList = (a: ArgSpec) => a as StringListArg;
</script>

<template>
  <div v-if="spec.args.length === 0" class="empty">No arguments.</div>
  <div v-else>
    <div v-for="arg in spec.args" :key="arg.key" class="field">
      <label>
        {{ arg.label }}
        <span v-if="arg.required" style="color: var(--danger)">*</span>
      </label>

      <input
        v-if="arg.type === 'string'"
        type="text"
        :value="instance.args[arg.key] ?? ''"
        :placeholder="asString(arg).placeholder"
        @input="setArg(arg.key, ($event.target as HTMLInputElement).value)"
      />

      <input
        v-else-if="arg.type === 'number'"
        type="number"
        :value="instance.args[arg.key] ?? ''"
        :placeholder="asNumber(arg).placeholder"
        @input="setArg(arg.key, Number(($event.target as HTMLInputElement).value))"
      />

      <label v-else-if="arg.type === 'boolean'" style="display: flex; align-items: center; gap: 0.5rem">
        <input
          type="checkbox"
          style="width: auto"
          :checked="Boolean(instance.args[arg.key])"
          @change="setArg(arg.key, ($event.target as HTMLInputElement).checked)"
        />
        {{ arg.help ?? "Enabled" }}
      </label>

      <select
        v-else-if="arg.type === 'enum'"
        :value="instance.args[arg.key] ?? ''"
        @change="setArg(arg.key, ($event.target as HTMLSelectElement).value)"
      >
        <option v-for="opt in asEnum(arg).options" :key="opt" :value="opt">{{ opt }}</option>
      </select>

      <StringListInput
        v-else-if="arg.type === 'string[]'"
        :model-value="instance.args[arg.key]"
        :placeholder="asList(arg).placeholder"
        @update:model-value="setArg(arg.key, $event)"
      />

      <small v-if="arg.help && arg.type !== 'boolean'" style="color: var(--fg-muted)">{{ arg.help }}</small>
    </div>
  </div>
</template>
