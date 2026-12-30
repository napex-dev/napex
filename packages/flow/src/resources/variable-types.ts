// Flow runner: the variables that convert what they are given: a single number, a single date and a single text.

import type { FlowVariable } from '@napex/schema';

export const isNumber = (v: FlowVariable): boolean => !v.isCollection && (v.dataType === 'Number' || v.dataType === 'Currency');

export const isDate = (v: FlowVariable): boolean => !v.isCollection && v.dataType === 'Date';

const TEXTS = new Set(['String', 'Picklist', 'Multipicklist']);

export const isText = (v: FlowVariable): boolean => !v.isCollection && TEXTS.has(v.dataType);
