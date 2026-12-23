// The formula evaluator: walks a formula's syntax tree against a record, resolving fields (with the schema's picklist and date markers), calling functions and short-circuiting `&&` / `||`; the operators themselves are in operators.ts.

import { Budget, MAX_ARGS, MAX_DEPTH, MAX_EVAL_STEPS, MAX_EVAL_TEXT, MAX_REGEX_WORK, MAX_TEXT, MAX_TREE_DEPTH } from '../limits.ts';
import type { ASTNode, FunctionCallNode, UnaryExpressionNode, BinaryExpressionNode } from '../parser/ast.ts';
import type { FormulaValue, FormulaContext, FormulaRecord, EvaluationOptions } from './context.ts';
import { isFormulaValue, isFormulaRecord } from './context.ts';
import { FormulaError } from './errors.ts';
import { binaryOperation, unaryOperation } from './operators.ts';
import { FunctionRegistry } from '../functions/registry.ts';
import { isDate, toBoolean, markDateTime, strictUtcDate } from './coercion.ts';
import { type FieldTypeInfo, SchemaMap, SCHEMA_SELF_KEY, markPicklist, markMultipicklist, isAnyPicklistValue, getPicklistFieldName } from './schema.ts';

export class Evaluator {
  private depth = 0;
  private nesting = 0;
  private steps!: Budget;
  private text!: Budget;
  private regex!: Budget;
  private registry: FunctionRegistry;
  private context: FormulaContext;
  private options: EvaluationOptions;
  private schemaMap: SchemaMap | null;

  constructor(registry: FunctionRegistry, context: FormulaContext, options: EvaluationOptions = {}) {
    this.registry = registry;
    this.context = context;
    this.options = { treatBlanksAsZeroes: true, ...options };
    // A SchemaMap built once can be shared by many evaluations (Napex evaluates one formula per row).
    this.schemaMap = options.schema instanceof SchemaMap ? options.schema : options.schema ? new SchemaMap(options.schema) : null;
  }

  /** Every top-level evaluation starts with full budgets; nested calls share them. */
  private resetBudgets(): void {
    this.steps = new Budget(MAX_EVAL_STEPS, 'Formula exceeds evaluation limit');
    this.text = new Budget(MAX_EVAL_TEXT, 'Formula exceeds text length limit');
    this.regex = new Budget(MAX_REGEX_WORK, 'Formula exceeds REGEX work limit');
  }

  /** Public evaluation entry point — unwraps internal markers (e.g., picklist boxed strings). */
  evaluate(node: ASTNode): FormulaValue {
    if (this.depth === 0) this.resetBudgets();
    const result = this.evaluateNode(node);
    // Unwrap boxed String from picklist markers back to primitive string
    if (isAnyPicklistValue(result)) {
      return (result as object).valueOf() as string;
    }
    return result;
  }

  /** Internal evaluation — preserves picklist markers for type checking through the call chain. */
  private evaluateNode(node: ASTNode, chained: boolean = false): FormulaValue {
    // Mirrors the parser: the left operand of a binary expression extends a chain rather than nesting,
    // so long flat chains are bounded by tree depth while everything else is bounded by nesting.
    const nested = chained ? 0 : 1;
    if (this.depth >= MAX_TREE_DEPTH || this.nesting + nested > MAX_DEPTH) throw new FormulaError('Formula exceeds evaluation limit');
    this.steps.charge();
    this.depth++;
    this.nesting += nested;
    try {
      const result = this.compute(node);
      if (typeof result === 'string' || isAnyPicklistValue(result)) {
        const length = (result as string).length;
        if (length > MAX_TEXT) throw new FormulaError('Formula exceeds text length limit');
        // Field reads and literals allocate nothing, so only computed strings draw on the total.
        if (node.type === 'FunctionCall' || node.type === 'BinaryExpression' || node.type === 'UnaryExpression') this.text.charge(length);
      }
      return result;
    } finally {
      this.depth--;
      this.nesting -= nested;
    }
  }

  private compute(node: ASTNode): FormulaValue {
    switch (node.type) {
      case 'NumberLiteral':
        return node.value;
      case 'StringLiteral':
        return node.value;
      case 'BooleanLiteral':
        return node.value;
      case 'NullLiteral':
        return null;
      case 'FieldReference':
        return this.resolveField(node.parts);
      case 'FunctionCall':
        return this.callFunction(node);
      case 'UnaryExpression':
        return this.evalUnary(node);
      case 'BinaryExpression':
        return this.evalBinary(node);
    }
  }

  // ── Field resolution ──────────────────────────────────────────────

  private resolveField(parts: string[], record: FormulaRecord = this.context.record): FormulaValue {
    if (parts.length === 0) return null;

    const first = parts[0]!;

    // Global variable reference ($User, $Profile, etc.)
    if (first.startsWith('$')) {
      const globalRecord = this.lookupRelated(this.context.globals ?? {}, first);
      if (!globalRecord) return null;
      // Schema path for globals is the $-prefixed name (e.g., '$User')
      const schemaPath = first;
      return this.resolveFieldWithSchema(globalRecord, parts.slice(1), schemaPath);
    }

    // Single-part: direct field lookup on root object
    if (parts.length === 1) {
      return this.lookupFieldWithSchema(record, first, SCHEMA_SELF_KEY);
    }

    // Multi-part: traverse nested records, last part is the field name
    // Schema path = relationship parts joined (e.g., 'Account' or 'Contact.Account')
    let current: FormulaRecord = record;
    for (let i = 0; i < parts.length - 1; i++) {
      const next = this.lookupRelated(current, parts[i]!);
      if (!next) return null;
      current = next;
    }
    const schemaPath = parts.slice(0, -1).join('.');
    return this.lookupFieldWithSchema(current, parts[parts.length - 1]!, schemaPath);
  }

  /** Resolve field parts with schema path tracking. */
  private resolveFieldWithSchema(record: FormulaRecord, parts: string[], basePath: string): FormulaValue {
    if (parts.length === 0) return null;
    if (parts.length === 1) {
      return this.lookupFieldWithSchema(record, parts[0]!, basePath);
    }
    let current: FormulaRecord = record;
    for (let i = 0; i < parts.length - 1; i++) {
      const next = this.lookupRelated(current, parts[i]!);
      if (!next) return null;
      current = next;
    }
    const schemaPath = basePath ? basePath + '.' + parts.slice(0, -1).join('.') : parts.slice(0, -1).join('.');
    return this.lookupFieldWithSchema(current, parts[parts.length - 1]!, schemaPath);
  }

  /** Case-insensitive field lookup with schema validation scoped to a relationship path. */
  private lookupFieldWithSchema(record: FormulaRecord, name: string, schemaPath: string): FormulaValue {
    const lower = name.toLowerCase();

    // Schema validation: check field exists if schema is defined for this path
    let fieldInfo: FieldTypeInfo | undefined;
    if (this.schemaMap) {
      if (this.schemaMap.hasSchemaFor(schemaPath)) {
        fieldInfo =
          schemaPath === SCHEMA_SELF_KEY ? this.schemaMap.getField(lower) : this.schemaMap.getRelatedField(schemaPath, lower);
        if (!fieldInfo) {
          throw new FormulaError(`Field ${name} does not exist. Check spelling.`);
        }
      }
      // If no schema for this path, skip validation (schema not provided for this object)
    }

    const value = this.lookupFieldRaw(record, name, schemaPath);
    // "Treat blank fields as zeroes" reads a blank number, currency or percent field as 0.
    // Only the schema says a field is numeric, so without one a blank stays null.
    if (value === null && this.options.treatBlanksAsZeroes && fieldInfo?.formulaType === 'number') return 0;
    return value;
  }

  /** Case-insensitive field lookup without schema validation. */
  private lookupFieldRaw(record: FormulaRecord, name: string, schemaPath?: string): FormulaValue {
    const lower = name.toLowerCase();
    for (const key of Object.keys(record)) {
      if (key.toLowerCase() === lower) {
        const val = record[key];
        if (isFormulaValue(val)) {
          return this.applySchemaMarkers(val ?? null, lower, schemaPath ?? SCHEMA_SELF_KEY);
        }
        // It's a nested record, not a field value
        return null;
      }
    }
    return null;
  }

  /** Apply picklist/multipicklist markers and coerce date/datetime/time values based on schema info. */
  private applySchemaMarkers(value: FormulaValue, fieldNameLower: string, schemaPath: string): FormulaValue {
    if (!this.schemaMap || value === null) return value;
    const fieldInfo =
      schemaPath === SCHEMA_SELF_KEY ? this.schemaMap.getField(fieldNameLower) : this.schemaMap.getRelatedField(schemaPath, fieldNameLower);
    if (!fieldInfo) return value;

    if (fieldInfo.formulaType === 'picklist' && typeof value === 'string') {
      return markPicklist(value, fieldNameLower);
    }
    if (fieldInfo.formulaType === 'multipicklist' && typeof value === 'string') {
      return markMultipicklist(value, fieldNameLower);
    }
    // Coerce values to Date objects when schema declares date/datetime.
    // Parsing is strict: the whole string must match and every component must be in range, so an
    // impossible value such as "2024-02-31" is left as the string it was rather than rolled over
    // into a different date.
    if (fieldInfo.formulaType === 'datetime' || fieldInfo.formulaType === 'date') {
      if (typeof value === 'string') {
        const trimmed = value.trim();
        // Date-only "YYYY-MM-DD" stays date-only even when the schema says datetime
        const dateMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (dateMatch) {
          const d = strictUtcDate(+dateMatch[1]!, +dateMatch[2]!, +dateMatch[3]!);
          if (d) return d;
        }
        // ISO datetime: "YYYY-MM-DDTHH:mm:ss", optional fractional seconds, optional Z/offset
        const dtMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-](\d{2}):?(\d{2}))?$/);
        if (dtMatch) {
          const [, y, mo, day, h, mi, sec, zone, offsetHours = '0', offsetMinutes = '0'] = dtMatch;
          // The components are only validated here; `Date` does the parsing so the offset is applied.
          if (strictUtcDate(+y!, +mo!, +day!, +h!, +mi!, +sec!) && +offsetHours <= 23 && +offsetMinutes <= 59) {
            // Without a zone `Date` would read the string as local time, so the result would depend
            // on the host. Read it as UTC, the same as the space-separated form below.
            const d = new Date(zone ? trimmed : trimmed + 'Z');
            if (!isNaN(d.getTime())) return markDateTime(d);
          }
        }
        // Space-separated datetime (Salesforce format): "YYYY-MM-DD HH:mm:ss"
        const sfMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})$/);
        if (sfMatch) {
          const d = strictUtcDate(+sfMatch[1]!, +sfMatch[2]!, +sfMatch[3]!, +sfMatch[4]!, +sfMatch[5]!, +sfMatch[6]!);
          if (d) return markDateTime(d);
        }
      } else if (isDate(value)) {
        // Already a Date — ensure datetime fields are marked
        if (fieldInfo.formulaType === 'datetime') {
          return markDateTime(value as Date);
        }
      }
    }
    // Coerce string values to SfTime when schema declares time
    if (fieldInfo.formulaType === 'time' && typeof value === 'string') {
      // Salesforce time format: "HH:mm:ss.SSSZ" — parse to milliseconds since midnight.
      // Anything else, or a component out of range, stays a string.
      const match = value.trim().match(/^(\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?Z?$/);
      if (match && +match[1]! <= 23 && +match[2]! <= 59 && +match[3]! <= 59) {
        // Normalize fractional seconds to milliseconds (pad/truncate to 3 digits)
        let fraction = match[4] ?? '0';
        fraction = fraction.length > 3 ? fraction.slice(0, 3) : fraction.padEnd(3, '0');
        const ms = (+match[1]! * 3600 + +match[2]! * 60 + +match[3]!) * 1000 + +fraction;
        return { timeInMillis: ms };
      }
    }
    return value;
  }

  /** Case-insensitive related record lookup — returns only nested FormulaRecord entries */
  private lookupRelated(record: FormulaRecord | Record<string, FormulaRecord>, name: string): FormulaRecord | null {
    const lower = name.toLowerCase();
    for (const key of Object.keys(record)) {
      if (key.toLowerCase() === lower) {
        const val = record[key];
        if (isFormulaRecord(val)) return val;
        return null;
      }
    }
    return null;
  }

  // ── Function calls ────────────────────────────────────────────────

  // Functions that accept picklist/multipicklist arguments
  private static readonly PICKLIST_ALLOWED_FUNCTIONS = new Set([
    'TEXT',
    'ISPICKVAL',
    'ISBLANK',
    'ISNULL',
    'NULLVALUE',
    'BLANKVALUE',
    'CASE',
    'ISCHANGED',
    'PRIORVALUE',
    'INCLUDES', // multipicklist only, but we allow it here and let the function validate
  ]);

  private callFunction(node: FunctionCallNode): FormulaValue {
    const fn = this.registry.get(node.name);
    if (!fn) {
      throw new FormulaError(`Unknown function: ${node.name}`);
    }
    if (node.args.length > MAX_ARGS) throw new FormulaError('Formula exceeds argument limit');

    // For functions that don't support picklists, wrap evaluate to reject picklist values
    const baseEvaluate = (n: ASTNode) => this.evaluateNode(n);
    const evaluate =
      this.schemaMap && !Evaluator.PICKLIST_ALLOWED_FUNCTIONS.has(node.name)
        ? (n: ASTNode) => {
            const val = baseEvaluate(n);
            if (isAnyPicklistValue(val)) {
              const name = getPicklistFieldName(val) ?? 'unknown';
              throw new FormulaError(`Field ${name} is a picklist field. Picklist fields are only supported in certain functions.`);
            }
            return val;
          }
        : baseEvaluate;

    return fn({
      chargeRegex: work => this.regex.charge(work),
      resolvePrior: parts => (this.context.priorRecord ? this.resolveField(parts, this.context.priorRecord) : null),
      evaluate,
      context: this.context,
      options: this.options,
      args: node.args,
    });
  }

  // ── Unary expressions ─────────────────────────────────────────────

  private evalUnary(node: UnaryExpressionNode): FormulaValue {
    return unaryOperation(node.operator, this.evaluateNode(node.operand));
  }

  // ── Binary expressions ────────────────────────────────────────────

  private evalBinary(node: BinaryExpressionNode): FormulaValue {
    const op = node.operator;

    // Short-circuit logical operators
    if (op === '&&' || op === '||') {
      return this.evalLogical(node);
    }

    return binaryOperation(op, this.evaluateNode(node.left, true), this.evaluateNode(node.right));
  }

  // ── Logical ───────────────────────────────────────────────────────

  private evalLogical(node: BinaryExpressionNode): FormulaValue {
    const left = this.evaluateNode(node.left, true);

    if (node.operator === '&&') {
      // If left is null or false, return false
      const lb = toBoolean(left);
      if (lb === null || lb === false) return false;
      // Otherwise return right coerced to boolean
      const right = this.evaluateNode(node.right);
      const rb = toBoolean(right);
      return rb ?? false;
    }

    if (node.operator === '||') {
      // If left is true, return true
      const lb = toBoolean(left);
      if (lb === true) return true;
      // Otherwise return right coerced to boolean
      const right = this.evaluateNode(node.right);
      const rb = toBoolean(right);
      return rb ?? false;
    }

    throw new FormulaError(`Unknown logical operator: ${node.operator}`);
  }
}
