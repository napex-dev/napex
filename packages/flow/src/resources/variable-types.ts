// Flow runner: the variables that convert what they are given: a single number, and a single date.

import type { FlowVariable } from '@napex/schema';

export const isNumber = (v: FlowVariable): boolean => !v.isCollection && (v.dataType === 'Number' || v.dataType === 'Currency');

export const isDate = (v: FlowVariable): boolean => !v.isCollection && v.dataType === 'Date';
