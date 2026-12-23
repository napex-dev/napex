// The exceptions a query is refused with (cases soql/*).

import { ApexException, type NativeContext } from '@napex/plugin-api';
import { securityEnforced } from './access-mode.ts';

export function notSupported(name: string): ApexException {
  return new ApexException(
    'System.QueryException',
    `sObject type '${name}' is not supported. If you are attempting to use a custom object, be sure to append the '__c' after the entity name. Please reference your WSDL or the describe call for the appropriate names.`,
  );
}

/** What a query refused for access throws: WITH SECURITY_ENFORCED says one thing of an object and a field alike (case tests/Tst_ApiVersionAccess). */
export const refusal = (ctx: NativeContext, otherwise: ApexException): ApexException =>
  securityEnforced(ctx) ? new ApexException('System.QueryException', 'Insufficient permissions: secure query included inaccessible field') : otherwise;

export function noColumn(name: string, entity: string): ApexException {
  return new ApexException(
    'System.QueryException',
    `No such column '${name}' on entity '${entity}'. If you are attempting to use a custom field, be sure to append the '__c' after the custom field name. Please reference your WSDL or the describe call for the appropriate names.`,
  );
}

/** A custom metadata type is not ordered by a parent's field: no catch clause catches the refusal, and a test reports it bare (case tests/Tst_NpspMdtParentOrder). */
export function unsupportedOrder(): ApexException {
  const e = uncatchable('Not supported for this sObject type');
  e.bareInTestResult = true;
  return e;
}

/** The errors the org does not let Apex catch: the query is refused as a whole (cases soql/056-060). */
export function uncatchable(message: string): ApexException {
  const e = new ApexException('System.UnexpectedException', message);
  e.uncatchable = true;
  return e;
}
