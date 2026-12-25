// The LCOV file of `napex test --lcov` (docs/explanation/design/coverage.md), which editors, Codecov, SonarQube and `genhtml` read.

import type { Coverage } from '@napex/project/testing';

export function lcovText({ report, counts }: Coverage): string {
  return report.units
    .flatMap((u) => ['TN:', `SF:${u.file}`, ...[...counts.get(u.file)!].map(([line, count]) => `DA:${line},${count}`), `LF:${u.lines}`, `LH:${u.covered}`, 'end_of_record'])
    .map((line) => `${line}\n`)
    .join('');
}
