/**
 * A declarative spec describing one predicate or filter factory supported by
 * Spring Cloud Gateway on Tanzu. The catalog (one array of these per kind)
 * drives the form UI and the export serializer: adding a factory means adding
 * a single entry here, not touching any component code.
 */
export interface FactorySpec {
  /** Factory name as it appears in the gateway DSL, e.g. "Path", "StripPrefix". */
  name: string;
  /** Short help string shown under the name in pickers. */
  description: string;
  /** Free-form category for grouping in the picker UI. */
  category: FactoryCategory;
  /** Ordered list of arguments for this factory. */
  args: ArgSpec[];
  /**
   * Serialize a set of arg values into the DSL string that SCG expects.
   * Implementations must handle missing optional args gracefully.
   */
  toDsl: (args: Record<string, unknown>) => string;
  /**
   * Render a set of arg values as a human-readable phrase, suitable for
   * splicing into a sentence (predicates) or a bullet list (filters).
   *
   * Predicates: phrase the condition, e.g. "the path matches /api/**".
   * Filters: phrase the action in imperative form, e.g. "strip 1 path segment".
   *
   * Implementations must handle missing optional args gracefully.
   */
  toHuman: (args: Record<string, unknown>) => string;
}

export type FactoryCategory =
  | "routing"
  | "header"
  | "path"
  | "auth"
  | "traffic"
  | "body"
  | "misc";

export type ArgSpec =
  | StringArg
  | NumberArg
  | BooleanArg
  | EnumArg
  | StringListArg
  | KeyValueListArg;

interface BaseArg {
  key: string;
  label: string;
  help?: string;
  required?: boolean;
}

export interface StringArg extends BaseArg {
  type: "string";
  placeholder?: string;
  default?: string;
}

export interface NumberArg extends BaseArg {
  type: "number";
  placeholder?: string;
  default?: number;
  min?: number;
  max?: number;
}

export interface BooleanArg extends BaseArg {
  type: "boolean";
  default?: boolean;
}

export interface EnumArg extends BaseArg {
  type: "enum";
  options: string[];
  default?: string;
}

export interface StringListArg extends BaseArg {
  type: "string[]";
  placeholder?: string;
  default?: string[];
}

export interface KeyValueListArg extends BaseArg {
  type: "keyValueList";
  keyLabel?: string;
  valueLabel?: string;
  default?: { key: string; value: string }[];
}

export type KeyValueList = { key: string; value: string }[];
