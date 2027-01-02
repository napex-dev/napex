// Whether a script can run beside others in one org: its text names nothing that writes, sends, queues or calls a class of the org.

import { basename, join } from 'node:path';
import { classFiles, type Case } from '../case.ts';
import { ORG_SOURCE_DIR } from '../local/schema.ts';
import { stepsOf } from '../steps.ts';

const ACTS =
  /\b(?:insert|update|upsert|delete|undelete|merge|Database|Savepoint|EventBus|Messaging|Approval|Flow|Interview|Invocable|Test|Cache|ConnectApi|Metadata|Http|HttpRequest|Site|Network|Auth|QuickAction|Continuation|btcdev|enqueueJob|abortJob|schedule\w*|purge\w*|executeBatch|\w*Password|runAs|future|lock|unlock|submit|newInstance|FeatureManagement|FeatureParameters|process)\b/i;

const ORG_CLASSES = join(ORG_SOURCE_DIR, 'default', 'classes');
const namesByFolder = new Map<string | undefined, Set<string>>();

function classNamesOf(classesDir: string | undefined): Set<string> {
  let names = namesByFolder.get(classesDir);
  if (!names) namesByFolder.set(classesDir, (names = new Set([...classFiles(ORG_CLASSES), ...classFiles(classesDir)].map((f) => basename(f, '.cls').toLowerCase()))));
  return names;
}

export function writesNothing({ classesDir }: Pick<Case, 'classesDir'>, source: string): boolean {
  if (stepsOf(source).length > 1 || ACTS.test(source)) return false;
  const classes = classNamesOf(classesDir);
  return !(source.toLowerCase().match(/\w+/g) ?? []).some((word) => classes.has(word));
}
