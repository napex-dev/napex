// The exceptions a query is refused with (cases soql/*).

import { ApexException } from '@napex/apex-model';
import type { Asking } from '../querier.ts';

export function notSupported(name: string): ApexException {
  return new ApexException(
    'System.QueryException',
    `sObject type '${name}' is not supported. If you are attempting to use a custom object, be sure to append the '__c' after the entity name. Please reference your WSDL or the describe call for the appropriate names.`,
  );
}

export const refusal = (at: Asking, otherwise: ApexException): ApexException =>
  at.access.securityEnforced() ? new ApexException('System.QueryException', 'Insufficient permissions: secure query included inaccessible field') : otherwise;

export function noColumn(name: string, entity: string): ApexException {
  return new ApexException(
    'System.QueryException',
    `No such column '${name}' on entity '${entity}'. If you are attempting to use a custom field, be sure to append the '__c' after the custom field name. Please reference your WSDL or the describe call for the appropriate names.`,
  );
}

export function noRelation(name: string, entity: string): ApexException {
  return new ApexException('System.QueryException', noColumn(name, entity).message.replace('No such column', 'No such relation'));
}

export function unsupportedOrder(): ApexException {
  const e = uncatchable('Not supported for this sObject type');
  e.bareInTestResult = true;
  return e;
}

export function uncatchable(message: string): ApexException {
  const e = new ApexException('System.UnexpectedException', message);
  e.uncatchable = true;
  e.caughtInQueryLoop = true;
  return e;
}
