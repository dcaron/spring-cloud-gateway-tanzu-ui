<script setup lang="ts">
import { computed } from "vue";
import { FILTERS, FILTERS_BY_NAME } from "../catalog/filters";
import { PREDICATES, PREDICATES_BY_NAME } from "../catalog/predicates";
import { HTTP_METHODS } from "../model/routes";
import { useRoutesStore } from "../stores/routes";
import FactoryForm from "./FactoryForm.vue";
import FactoryPicker from "./FactoryPicker.vue";
import RouteNarrative from "./RouteNarrative.vue";
import StringListInput from "./widgets/StringListInput.vue";

const store = useRoutesStore();
const route = computed(() => store.selectedRoute);

function toggleMethod(m: string) {
  if (!route.value) return;
  const methods = route.value.method ?? [];
  const i = methods.indexOf(m as (typeof HTTP_METHODS)[number]);
  if (i >= 0) methods.splice(i, 1);
  else methods.push(m as (typeof HTTP_METHODS)[number]);
  route.value.method = methods.length > 0 ? methods : undefined;
  store.touch();
}

function ensureMetadata() {
  if (route.value && !route.value.metadata) route.value.metadata = {};
  return route.value!.metadata!;
}

function deleteCurrent() {
  if (route.value && confirm("Delete this route?")) {
    store.deleteRoute(route.value.id);
  }
}
</script>

<template>
  <div v-if="!route" class="empty">Select a route, or create a new one.</div>
  <div v-else>
    <div style="display: flex; align-items: center; margin-bottom: 1rem">
      <h2 style="margin: 0; font-size: 1rem; font-family: var(--mono)">
        {{ route.path || route.uri || "(new route)" }}
      </h2>
      <div style="flex: 1" />
      <button type="button" class="danger" @click="deleteCurrent">Delete</button>
    </div>

    <RouteNarrative :route="route" />

    <!-- Basic fields -->
    <div class="field">
      <label>URI (destination)</label>
      <input
        v-model="route.uri"
        type="text"
        placeholder="lb://service-name"
        @input="store.touch()"
      />
    </div>

    <div class="field-row">
      <div class="field">
        <label>Path shorthand</label>
        <input
          v-model="route.path"
          type="text"
          placeholder="/api/**"
          @input="store.touch()"
        />
        <small style="color: var(--fg-muted)">
          Adds Path predicate + StripPrefix=1 on export.
        </small>
      </div>
      <div class="field">
        <label>Order</label>
        <input
          type="number"
          :value="route.order ?? ''"
          @input="route.order = $event.target && ($event.target as HTMLInputElement).value !== '' ? Number(($event.target as HTMLInputElement).value) : undefined; store.touch()"
        />
      </div>
    </div>

    <div class="field">
      <label>HTTP methods</label>
      <div class="tag-list">
        <label
          v-for="m in HTTP_METHODS"
          :key="m"
          style="
            display: inline-flex;
            align-items: center;
            gap: 0.25rem;
            border: 1px solid var(--border);
            padding: 0.15rem 0.5rem;
            border-radius: 4px;
            cursor: pointer;
            font-size: 0.8rem;
            font-family: var(--mono);
            margin: 0;
          "
        >
          <input
            type="checkbox"
            style="width: auto"
            :checked="(route.method ?? []).includes(m)"
            @change="toggleMethod(m)"
          />
          {{ m }}
        </label>
      </div>
    </div>

    <!-- Predicates -->
    <div class="section">
      <h3>
        Predicates
        <div class="spacer" />
        <FactoryPicker
          label="+ Add predicate"
          :factories="PREDICATES"
          @pick="store.addPredicate(route.id, $event)"
        />
      </h3>
      <div v-if="route.predicates.length === 0" class="empty">No predicates.</div>
      <div
        v-for="p in route.predicates"
        :key="p.id"
        class="factory-instance"
      >
        <div class="header">
          <strong>{{ p.factory }}</strong>
          <div class="spacer" />
          <button
            type="button"
            class="danger"
            @click="store.removePredicate(route.id, p.id)"
          >
            Remove
          </button>
        </div>
        <FactoryForm :spec="PREDICATES_BY_NAME[p.factory]" :instance="p" />
      </div>
    </div>

    <!-- Filters -->
    <div class="section">
      <h3>
        Filters
        <div class="spacer" />
        <FactoryPicker
          label="+ Add filter"
          :factories="FILTERS"
          @pick="store.addFilter(route.id, $event)"
        />
      </h3>
      <div v-if="route.filters.length === 0" class="empty">No filters.</div>
      <div v-for="f in route.filters" :key="f.id" class="factory-instance">
        <div class="header">
          <strong>{{ f.factory }}</strong>
          <div class="spacer" />
          <button
            type="button"
            class="danger"
            @click="store.removeFilter(route.id, f.id)"
          >
            Remove
          </button>
        </div>
        <FactoryForm :spec="FILTERS_BY_NAME[f.factory]" :instance="f" />
      </div>
    </div>

    <!-- Metadata -->
    <div class="section">
      <h3>Metadata</h3>
      <div class="field-row">
        <div class="field">
          <label>Connect timeout (ms)</label>
          <input
            type="number"
            :value="route.metadata?.['connect-timeout'] ?? ''"
            @input="ensureMetadata()['connect-timeout'] = ($event.target as HTMLInputElement).value !== '' ? Number(($event.target as HTMLInputElement).value) : undefined; store.touch()"
          />
        </div>
        <div class="field">
          <label>Response timeout (ms)</label>
          <input
            type="number"
            :value="route.metadata?.['response-timeout'] ?? ''"
            @input="ensureMetadata()['response-timeout'] = ($event.target as HTMLInputElement).value !== '' ? Number(($event.target as HTMLInputElement).value) : undefined; store.touch()"
          />
        </div>
      </div>
    </div>

    <!-- SSO -->
    <div class="section">
      <h3>SSO &amp; Auth</h3>
      <div class="field">
        <label style="display: flex; align-items: center; gap: 0.5rem">
          <input
            type="checkbox"
            style="width: auto"
            :checked="route['sso-enabled'] ?? false"
            @change="route['sso-enabled'] = ($event.target as HTMLInputElement).checked; store.touch()"
          />
          sso-enabled
        </label>
      </div>
      <div class="field">
        <label style="display: flex; align-items: center; gap: 0.5rem">
          <input
            type="checkbox"
            style="width: auto"
            :checked="route['token-relay'] ?? false"
            @change="route['token-relay'] = ($event.target as HTMLInputElement).checked; store.touch()"
          />
          token-relay
        </label>
      </div>
      <div class="field">
        <label>Required roles</label>
        <StringListInput
          :model-value="route.roles"
          @update:model-value="route.roles = $event.length > 0 ? $event : undefined; store.touch()"
        />
      </div>
      <div class="field">
        <label>Required scopes</label>
        <StringListInput
          :model-value="route.scopes"
          @update:model-value="route.scopes = $event.length > 0 ? $event : undefined; store.touch()"
        />
      </div>
    </div>

    <!-- Tags -->
    <div class="section">
      <h3>Tags &amp; description</h3>
      <div class="field">
        <label>Tags (OpenAPI grouping)</label>
        <StringListInput
          :model-value="route.tags"
          @update:model-value="route.tags = $event.length > 0 ? $event : undefined; store.touch()"
        />
      </div>
      <div class="field">
        <label>Description</label>
        <textarea
          rows="2"
          :value="route.description ?? ''"
          @input="route.description = ($event.target as HTMLTextAreaElement).value || undefined; store.touch()"
        ></textarea>
      </div>
    </div>
  </div>
</template>
