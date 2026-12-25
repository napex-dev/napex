// The formula evaluator: walks a formula's syntax tree against a record, resolving fields (with the schema's picklist and date markers), calling functions and short-circuiting `&&` / `||`; the operators themselves are in operators.ts.

import { Budget, MAX_ARGS, MAX_DEPTH, MAX_EVAL_STEPS, MAX_EVAL_TEXT, MAX_REGEX_WORK, MAX_TEXT, MAX_TREE_DEPTH } from '../limits.ts';
import type { ASTNode, FunctionCallNode, UnaryExpressionNode, BinaryExpressionNode } from '../parser/ast.ts';
import type { FormulaValue, FormulaContext, FormulaRecord, EvaluationOptions } from './context.ts';
import { isFormulaValue, isFormulaRecord } from './context.ts';
import { FormulaError } from './errors.ts';
import { isTextless } from './blank-kinds.ts';
import { dividesExactly } from './decimal.ts';
import { isWholeAfterQuotient, refuseCloseComparison, settlesQuotients, type Operand } from './quotients.ts';
import { binaryOperation, equality, equalityOperation, unaryOperation } from './operators.ts';
import { FunctionRegistry } from '../functions/registry.ts';
import { isDate, toBoolean, markDateTime, strictUtcDate } from './coercion.ts';
import { type FieldTypeInfo, SchemaMap, SCHEMA_SELF_KEY, markPicklist, markMultipicklist, isAnyPicklistValue, getPicklistFieldName } from './schema.ts';

export class Evaluator {
  private depth = 0;
  private quotients = 0;
  wholeAfterQuotient = false;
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
    this.schemaMap = options.schema instanceof SchemaMap ? options.schema : options.schema ? new SchemaMap(options.schema) : null;
  }

  private resetBudgets(): void {
    this.steps = new Budget(MAX_EVAL_STEPS, 'Formula exceeds evaluation limit');
    this.text = new Budget(MAX_EVAL_TEXT, 'Formula exceeds text length limit');
    this.regex = new Budget(MAX_REGEX_WORK, 'Formula exceeds REGEX work limit');
  }

  evaluate(node: ASTNode): FormulaValue {
    if (this.depth === 0) this.resetBudgets();
    const observed = this.observe(node, (n) => this.evaluateNode(n));
    const result = observed.value;
    this.wholeAfterQuotient = isWholeAfterQuotient(observed);
    if (isAnyPicklistValue(result)) {
      return (result as object).valueOf() as string;
    }
    return result;
  }

  private evaluateNode(node: ASTNode, chained: boolean = false): FormulaValue {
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

  private resolveField(parts: string[], record: FormulaRecord = this.context.record): FormulaValue {
    if (parts.length === 0) return null;

    const first = parts[0]!;

    if (first.startsWith('$')) {
      const globalRecord = this.lookupRelated(this.context.globals ?? {}, first);
      if (!globalRecord) return null;
      const schemaPath = first;
      return this.resolveFieldWithSchema(globalRecord, parts.slice(1), schemaPath);
    }

    if (parts.length === 1) {
      return this.lookupFieldWithSchema(record, first, SCHEMA_SELF_KEY);
    }

    let current: FormulaRecord = record;
    for (let i = 0; i < parts.length - 1; i++) {
      const next = this.lookupRelated(current, parts[i]!);
      if (!next) return null;
      current = next;
    }
    const schemaPath = parts.slice(0, -1).join('.');
    return this.lookupFieldWithSchema(current, parts[parts.length - 1]!, schemaPath);
  }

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

  private lookupFieldWithSchema(record: FormulaRecord, name: string, schemaPath: string): FormulaValue {
    const lower = name.toLowerCase();

    let fieldInfo: FieldTypeInfo | undefined;
    if (this.schemaMap) {
      if (this.schemaMap.hasSchemaFor(schemaPath)) {
        fieldInfo =
          schemaPath === SCHEMA_SELF_KEY ? this.schemaMap.getField(lower) : this.schemaMap.getRelatedField(schemaPath, lower);
        if (!fieldInfo) {
          throw new FormulaError(`Field ${name} does not exist. Check spelling.`);
        }
      }
    }

    const value = this.lookupFieldRaw(record, name, schemaPath);
    if (value === null && this.options.treatBlanksAsZeroes && fieldInfo?.formulaType === 'number') return 0;
    return value;
  }

  private lookupFieldRaw(record: FormulaRecord, name: string, schemaPath?: string): FormulaValue {
    const lower = name.toLowerCase();
    for (const key of Object.keys(record)) {
      if (key.toLowerCase() === lower) {
        const val = record[key];
        if (isFormulaValue(val)) {
          return this.applySchemaMarkers(val ?? null, lower, schemaPath ?? SCHEMA_SELF_KEY);
        }
        return null;
      }
    }
    return null;
  }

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
    if (fieldInfo.formulaType === 'datetime' || fieldInfo.formulaType === 'date') {
      if (typeof value === 'string') {
        const trimmed = value.trim();
        const dateMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (dateMatch) {
          const d = strictUtcDate(+dateMatch[1]!, +dateMatch[2]!, +dateMatch[3]!);
          if (d) return d;
        }
        const dtMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-](\d{2}):?(\d{2}))?$/);
        if (dtMatch) {
          const [, y, mo, day, h, mi, sec, zone, offsetHours = '0', offsetMinutes = '0'] = dtMatch;
          if (strictUtcDate(+y!, +mo!, +day!, +h!, +mi!, +sec!) && +offsetHours <= 23 && +offsetMinutes <= 59) {
            const d = new Date(zone ? trimmed : trimmed + 'Z');
            if (!isNaN(d.getTime())) return markDateTime(d);
          }
        }
        const sfMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})$/);
        if (sfMatch) {
          const d = strictUtcDate(+sfMatch[1]!, +sfMatch[2]!, +sfMatch[3]!, +sfMatch[4]!, +sfMatch[5]!, +sfMatch[6]!);
          if (d) return markDateTime(d);
        }
      } else if (isDate(value)) {
        if (fieldInfo.formulaType === 'datetime') {
          return markDateTime(value as Date);
        }
      }
    }
    if (fieldInfo.formulaType === 'time' && typeof value === 'string') {
      const match = value.trim().match(/^(\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?Z?$/);
      if (match && +match[1]! <= 23 && +match[2]! <= 59 && +match[3]! <= 59) {
        let fraction = match[4] ?? '0';
        fraction = fraction.length > 3 ? fraction.slice(0, 3) : fraction.padEnd(3, '0');
        const ms = (+match[1]! * 3600 + +match[2]! * 60 + +match[3]!) * 1000 + +fraction;
        return { timeInMillis: ms };
      }
    }
    return value;
  }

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
    'INCLUDES',
  ]);

  private callFunction(node: FunctionCallNode): FormulaValue {
    const fn = this.registry.get(node.name);
    if (!fn) {
      throw new FormulaError(`Unknown function: ${node.name}`);
    }
    if (node.args.length > MAX_ARGS) throw new FormulaError('Formula exceeds argument limit');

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
      observe: (n) => this.observe(n, evaluate),
      chargeRegex: work => this.regex.charge(work),
      resolvePrior: parts => (this.context.priorRecord ? this.resolveField(parts, this.context.priorRecord) : null),
      evaluate,
      equals: (left, a, right, b) => equality(a, b, () => this.textless(left, right)),
      context: this.context,
      options: this.options,
      args: node.args,
    });
  }

  private evalUnary(node: UnaryExpressionNode): FormulaValue {
    return unaryOperation(node.operator, this.evaluateNode(node.operand));
  }

  private evalBinary(node: BinaryExpressionNode): FormulaValue {
    const op = node.operator;

    if (op === '&&' || op === '||') {
      return this.evalLogical(node);
    }

    const before = this.observe(node.left, (n) => this.evaluateNode(n, true));
    const after = this.observe(node.right, (n) => this.evaluateNode(n));
    const left = before.value;
    const right = after.value;
    if (op === '=' || op === '==' || op === '<>' || op === '!=') {
      const result = equalityOperation(op, left, right, () => this.textless(node.left, node.right));
      refuseCloseComparison(before, after);
      return result;
    }
    const result = binaryOperation(op, left, right);
    if (op === '<' || op === '>' || op === '<=' || op === '>=') refuseCloseComparison(before, after);
    if (op === '/' && typeof left === 'number' && typeof right === 'number' && !dividesExactly(left, right, result as number)) this.quotients++;
    return result;
  }

  private observe(node: ASTNode, evaluate: (n: ASTNode) => FormulaValue): Operand & { value: FormulaValue } {
    const seen = this.quotients;
    const value = evaluate(node);
    return { value, inexact: this.quotients > seen && !settlesQuotients(node) };
  }

  private textless(...operands: ASTNode[]): boolean {
    const typeOf = (parts: string[]) => {
      const path = parts.slice(0, -1).join('.');
      return (path ? this.schemaMap?.getRelatedField(path, parts.at(-1)!) : this.schemaMap?.getField(parts[0]!))?.formulaType;
    };
    return operands.every((node) => node.type === 'NullLiteral') || operands.some((node) => isTextless(node, typeOf));
  }

  private evalLogical(node: BinaryExpressionNode): FormulaValue {
    const left = this.evaluateNode(node.left, true);

    if (node.operator === '&&') {
      const lb = toBoolean(left);
      if (lb === null || lb === false) return false;
      const right = this.evaluateNode(node.right);
      const rb = toBoolean(right);
      return rb ?? false;
    }

    if (node.operator === '||') {
      const lb = toBoolean(left);
      if (lb === true) return true;
      const right = this.evaluateNode(node.right);
      const rb = toBoolean(right);
      return rb ?? false;
    }

    throw new FormulaError(`Unknown logical operator: ${node.operator}`);
  }
}
