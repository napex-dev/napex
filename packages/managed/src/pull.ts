// Reads a managed package's signatures from an org through `sf`, and tells an empty answer from an empty package.

import { setTimeout } from 'node:timers/promises';
import { runSf } from '@napex/sf';
import { fromSymbolTables, type PackageSignatures, type SymbolTable } from './signatures.ts';

/** One row of the ApexClass query. */
export interface ApexClassRow {
  SymbolTable: SymbolTable | null;
}

/** What a pull asks the outside world for, so tests reach no org and do not wait. */
export interface PullIo {
  query(targetOrg: string, soql: string): Promise<ApexClassRow[]>;
  pause(ms: number): Promise<unknown>;
}

const sfIo: PullIo = { query: sfQuery, pause: (ms) => setTimeout(ms) };

/** The pauses before the retries of an answer that has classes but no symbol table. */
const RETRY_PAUSES_MS = [2000, 5000, 10000];

/**
 * Reads a managed package's signatures from an org where it is installed: the
 * Tooling API's ApexClass.SymbolTable for every class in the namespace. Only
 * reads; any org with the package works, a sandbox is enough.
 *
 * Two of these queries at once against one org can leave one with every
 * SymbolTable null, so that answer is asked for again. A null SymbolTable on
 * some classes only is normal: the package's non-global ones.
 */
export async function pullSignatures(targetOrg: string, namespace: string, io: PullIo = sfIo): Promise<PackageSignatures> {
  if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(namespace)) throw new Error(`not a namespace: ${namespace}`);
  const soql = `SELECT Name, SymbolTable FROM ApexClass WHERE NamespacePrefix = '${namespace}'`;
  for (let attempt = 0; ; attempt++) {
    const rows = await io.query(targetOrg, soql);
    if (!rows.length) {
      throw new Error(`namespace ${namespace} has no Apex classes in ${targetOrg}: the package is not installed there, or it has no Apex`);
    }
    const tables = rows.flatMap((r) => (r.SymbolTable ? [r.SymbolTable] : []));
    if (tables.length) {
      const sigs = fromSymbolTables(namespace, tables);
      if (!sigs.classes.length) throw new Error(`namespace ${namespace} has Apex classes in ${targetOrg}, but no symbol table is of a global class: there are no signatures to write`);
      return sigs;
    }
    const pause = RETRY_PAUSES_MS[attempt];
    if (pause === undefined) {
      throw new Error(
        `${targetOrg} returned the Apex classes of ${namespace} without their symbol tables, ${attempt + 1} times. ` +
          `This happens when another package add runs against the same org, so run this one again alone. ` +
          `A package with no global classes can look the same.`,
      );
    }
    await io.pause(pause);
  }
}

async function sfQuery(targetOrg: string, soql: string): Promise<ApexClassRow[]> {
  const args = ['data', 'query', '--use-tooling-api', '--target-org', targetOrg, '--query', soql, '--json'];
  let out: string;
  try {
    out = (await runSf(args)).stdout;
  } catch (err) {
    // With --json, sf reports a failed query as JSON on stdout and exits non-zero.
    const e = err as { stdout?: string; message: string };
    if (!e.stdout?.trim().startsWith('{')) throw new Error(`sf data query failed in ${targetOrg}: ${e.message.split('\n')[0]}`);
    out = e.stdout;
  }
  const parsed = JSON.parse(out) as { status?: number; message?: string; result?: { records: ApexClassRow[] } };
  if (parsed.status !== 0 || !parsed.result) throw new Error(parsed.message ?? `query failed in ${targetOrg}`);
  return parsed.result.records;
}
