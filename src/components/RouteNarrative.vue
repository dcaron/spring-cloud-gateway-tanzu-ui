<script setup lang="ts">
import { computed, ref } from "vue";
import { describeStructured, describeTerse } from "../model/describe";
import type { Route } from "../model/routes";

const props = defineProps<{ route: Route }>();

type Mode = "terse" | "structured";
const mode = ref<Mode>("terse");

const terse = computed(() => describeTerse(props.route));
const structured = computed(() => describeStructured(props.route));

/**
 * Render a narrative phrase by replacing `backtick-wrapped` tokens with
 * <code> elements. We do not otherwise treat the string as HTML — the
 * catalog writes phrases deliberately, and inputs go through backticks.
 */
function renderPhrase(phrase: string): string {
  // Escape minimal HTML first to avoid any injection via user-entered args.
  const escaped = phrase
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return escaped.replace(/`([^`]+)`/g, '<code>$1</code>');
}
</script>

<template>
  <div class="narrative">
    <div class="narrative-header">
      <strong>In plain English</strong>
      <div class="spacer" />
      <div class="mode-toggle" role="tablist">
        <button
          type="button"
          :class="{ active: mode === 'terse' }"
          role="tab"
          :aria-selected="mode === 'terse'"
          @click="mode = 'terse'"
        >
          Terse
        </button>
        <button
          type="button"
          :class="{ active: mode === 'structured' }"
          role="tab"
          :aria-selected="mode === 'structured'"
          @click="mode = 'structured'"
        >
          Structured
        </button>
      </div>
    </div>

    <p
      v-if="mode === 'terse'"
      class="narrative-body"
      v-html="renderPhrase(terse)"
    ></p>

    <div v-else class="narrative-body">
      <div
        v-for="section in structured.sections"
        :key="section.title"
        class="narrative-section"
      >
        <div class="narrative-section-title">{{ section.title }}</div>
        <ul>
          <li
            v-for="(item, i) in section.items"
            :key="i"
            v-html="renderPhrase(item)"
          ></li>
        </ul>
      </div>
    </div>
  </div>
</template>

<style scoped>
.narrative {
  border: 1px solid var(--border);
  border-left: 3px solid var(--accent);
  border-radius: 4px;
  background: #f8faff;
  padding: 0.75rem 0.9rem;
  margin-bottom: 1rem;
}
.narrative-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
  font-size: 0.8rem;
  color: var(--fg-muted);
}
.narrative-header strong {
  color: var(--fg);
  text-transform: uppercase;
  font-size: 0.7rem;
  letter-spacing: 0.05em;
}
.narrative-header .spacer { flex: 1; }

.mode-toggle {
  display: inline-flex;
  border: 1px solid var(--border);
  border-radius: 4px;
  overflow: hidden;
  background: var(--bg-panel);
}
.mode-toggle button {
  border: none;
  background: transparent;
  padding: 0.25rem 0.65rem;
  font-size: 0.75rem;
  cursor: pointer;
  border-radius: 0;
}
.mode-toggle button + button {
  border-left: 1px solid var(--border);
}
.mode-toggle button.active {
  background: var(--accent);
  color: white;
}

.narrative-body {
  font-size: 0.88rem;
  line-height: 1.45;
  margin: 0;
  color: var(--fg);
}
.narrative-body :deep(code) {
  font-family: var(--mono);
  background: rgba(37, 99, 235, 0.08);
  border-radius: 3px;
  padding: 0 0.25em;
  font-size: 0.85em;
}

.narrative-section + .narrative-section {
  margin-top: 0.55rem;
}
.narrative-section-title {
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--fg-muted);
  margin-bottom: 0.15rem;
}
.narrative-section ul {
  margin: 0;
  padding-left: 1.1rem;
}
.narrative-section li {
  margin: 0.1rem 0;
}
</style>
