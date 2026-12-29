// Interpreter: when the heap of a run is measured, and what follows when it is over the limit (docs/explanation/design/principles.md, cases tests/Tst_HeapLimit).

import { ApexException, NotImplementedError } from '@napex/apex-model';

export type LimitMode = 'strict' | 'warn' | 'off';

export interface OverLimit {
  readonly bytes: number;
  readonly limit: number;
}

const ORG_MEASURES_AFTER = 50 * 1024 * 1024;
const STEP = 1_000_000;
const SMALLEST_LIMIT = 10_000_000;
const READS_MEASURED = 1000;
const READS_PER_WALK = 100;
const IDLE_READS = 100_000;

export class HeapMeter {
  private readonly strict: boolean;
  private readonly measure: () => number;
  private readonly limit: () => number;
  private allocated = 0;
  private next = SMALLEST_LIMIT;
  private untilOrgMeasures = ORG_MEASURES_AFTER;
  private last = 0;
  private reads = 0;
  private idleReads = 0;
  private highestRead = 0;
  peak = 0;
  over: OverLimit | undefined;

  constructor(mode: 'strict' | 'warn', measure: () => number, limit: () => number) {
    this.strict = mode === 'strict';
    this.measure = measure;
    this.limit = limit;
  }

  allocate(bytes: number): ApexException | undefined {
    return (this.allocated += bytes) >= this.next ? this.check() : undefined;
  }

  private plan(): void {
    const above = [SMALLEST_LIMIT, this.limit()].find((limit) => limit >= this.last);
    const room = above === undefined ? this.last / 2 : above - this.last;
    this.next = Math.min(Math.max(STEP, room), Math.max(this.untilOrgMeasures, 1));
  }

  private take(): number {
    const bytes = this.measure();
    this.untilOrgMeasures -= this.allocated;
    this.allocated = 0;
    this.last = bytes;
    this.plan();
    this.peak = Math.max(this.peak, bytes);
    if (bytes > STEP) {
      const limit = this.limit();
      if (bytes > limit && bytes > (this.over?.bytes ?? 0)) this.over = { bytes, limit };
    }
    return bytes;
  }

  private check(): ApexException | undefined {
    const bytes = this.take();
    if (this.untilOrgMeasures > 0) return undefined;
    this.untilOrgMeasures = Math.max(ORG_MEASURES_AFTER - bytes, bytes / 2);
    this.plan();
    if (!this.strict || bytes <= this.limit()) return undefined;
    const err = new ApexException('System.LimitException', `Apex heap size too large: ${bytes}`, null);
    err.externalEntry = true;
    return err;
  }

  settle(): void {
    if (this.allocated > 0) this.take();
  }

  settleJob(): void {
    if (this.last + this.allocated > SMALLEST_LIMIT) this.settle();
  }

  read(): number {
    const stale = ++this.reads > READS_MEASURED && this.reads % READS_PER_WALK !== 0;
    const bytes = stale ? this.last : this.take();
    if (bytes > this.highestRead) {
      this.highestRead = bytes;
      this.idleReads = 0;
    } else if (++this.idleReads > IDLE_READS) throw new NotImplementedError('code that waits for Limits.getHeapSize() to grow');
    return bytes;
  }

  inJob<T>(run: () => T): T {
    const outer = this.untilOrgMeasures - this.allocated;
    this.untilOrgMeasures = ORG_MEASURES_AFTER + this.allocated;
    this.plan();
    try {
      return run();
    } finally {
      this.untilOrgMeasures = outer + this.allocated;
      this.plan();
    }
  }

  restart(): void {
    this.allocated = 0;
    this.last = 0;
    this.next = SMALLEST_LIMIT;
    this.untilOrgMeasures = ORG_MEASURES_AFTER;
  }
}
