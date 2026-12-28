# Coverage never claims more than was run

## Context

napex test --coverage reports covered lines and can fail a run below a minimum.

## Decision

Percentages are rounded down and the minimum is compared on the exact fraction. Lines after a Gap and of classes that crashed or did not compile count as uncovered, files that cannot be counted fail the minimum, package fakes are left out, and only a run of all or of named units has a total.

## Consequences

Changing the rounding or the comparison can let a run pass that the org would refuse. Files in the report must be spelled as the runtime hits spell them.

## In the code

- `packages/project/src/testing/coverage.ts`, `CoverageUnit.file`: Spelled as the hits spell it.
- `packages/project/src/testing/coverage.ts`, `CoverageReport.total`: Only with --all and --covering: a run of chosen tests has no meaningful total.
- `packages/project/src/testing/coverage.ts`, `CoverageReport.stoppedAtGap`: Methods that stopped at a Gap: the lines after it count as uncovered.
- `packages/project/src/testing/coverage.ts`, `CoverageReport.crashedOrNotCompiled`: Test classes that crashed or did not compile: what they would have run counts as uncovered.
- `packages/project/src/testing/coverage.ts`, `percentOf`: Rounded down to one decimal, so 100 means every line.
- `packages/project/src/testing/coverage.ts`, `ownUnits`: The project's own classes and triggers, and with `includePackages` those of its namespaced folders. A package's fakes are never among them.
- `packages/project/src/testing/coverage.ts`, `runCoverage.ran`: Only what ran is reported, so only those files are read.
- `packages/cli/src/commands/test-run/coveragetext.ts`, `DEPLOY_MINIMUM`: The org's requirement for a deploy to production: a percentage below it is red.
- `packages/cli/src/commands/test-run/coveragetext.ts`, `rangesOf`: The uncovered lines as ranges. Only a covered line ends a range: a line that does not count lies inside it.
- `packages/project/src/testing/coverage.ts`, `MILLIONTHS`: A minimum is compared in millionths of a percent, as whole numbers: 82.4 of 125 lines is exactly 103.
- `packages/project/src/testing/coverage.ts`, `coverageVerdict`: Whether the total reaches `minimum` percent, on the exact fraction, and the line that says so. `uncounted` names the files that could not be counted: with any, the total says nothing about the project, and the minimum is not met. A total of no lines is not checked against it.
