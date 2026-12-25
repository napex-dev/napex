// The registry with every built-in formula function in it.
import { FunctionRegistry } from './registry.ts';
import { registerLogicalFunctions } from './logical.ts';
import { registerMathFunctions } from './math.ts';
import { registerTextFunctions } from './text.ts';
import { registerDateTimeFunctions } from './date-time.ts';

export function createDefaultRegistry(): FunctionRegistry {
  const registry = new FunctionRegistry();
  registerLogicalFunctions(registry);
  registerMathFunctions(registry);
  registerTextFunctions(registry);
  registerDateTimeFunctions(registry);
  return registry;
}
