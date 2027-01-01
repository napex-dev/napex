// The Gap of an automation Napex does not run: raised when it would start, or when its conditions cannot be told, and naming it either way (docs/explanation/design/saves.md).

import { NotImplementedError, automationNamed, leavableAutomation, orLeaveOut, type RecordFlowRow, type SObjectDescribe, type UnbuiltAutomation } from '@napex/apex-model';
import type { SaveHost } from '../save-host.ts';

type Automated = Pick<SaveHost, 'loc' | 'flows' | 'leavesOut'>;

export function stopIf(host: Automated, kind: UnbuiltAutomation, name: string, object: string, starts: () => boolean): void {
  const { loc } = host;
  const automation = automationNamed(kind, name, object);
  const what = leavableAutomation(kind, name, object);
  if (host.leavesOut(what, starts)) return;
  orLeaveOut(what, () => {
    let started: boolean;
    try {
      started = starts();
    } catch (err) {
      if (!(err instanceof NotImplementedError)) throw err;
      throw new NotImplementedError(`${automation}, whose conditions need ${err.feature}`, loc);
    }
    if (started) throw new NotImplementedError(automation, loc);
  });
}

export function stopAtFlow(host: Automated, kind: 'processes' | 'eventProcesses', name: string, object: SObjectDescribe, rows: readonly RecordFlowRow[]): void {
  const { flows } = host;
  stopIf(host, kind, name, object.name, () => rows.some((row) => !flows || flows.unbuiltActs({ flow: name, object, row })));
}
