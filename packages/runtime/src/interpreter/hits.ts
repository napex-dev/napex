// Interpreter: hits — what a coverage run ran, as places in the source, and the lines of each file it hands over (docs/explanation/design/coverage.md).

import type * as A from '@napex/parser';
import { propertySpot, type Spot } from './coverage-lines.ts';

/** What one runTests call hit. Plain data leaves it by `byFile`. */
export class Hits {
  private readonly spots = new Set<Spot>();

  add(spot: Spot): void {
    this.spots.add(spot);
  }

  property(p: A.PropertyDecl): void {
    this.spots.add(propertySpot(p));
  }

  /** The lines hit of each source file, ascending. */
  byFile(): Record<string, number[]> {
    const files = new Map<string, Set<number>>();
    for (const { file, line } of this.spots) {
      let lines = files.get(file);
      if (!lines) files.set(file, (lines = new Set()));
      lines.add(line);
    }
    return Object.fromEntries([...files].map(([file, lines]) => [file, [...lines].sort((a, b) => a - b)]));
  }
}
