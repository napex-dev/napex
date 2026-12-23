// What `napex check` suspects is absent and cannot name: hints, listed beside the missing metadata, which never change the exit code.

import type { OpenedProject } from '@napex/project';

export interface Hint {
  kind: 'duplicateRule' | 'recordType';
  object: string;
  message: string;
  files: string[];
}

/**
 * The objects with a matching rule in source and no duplicate rule, active or not: a duplicate rule that only the org has
 * is not run here. A rule of another object that matches against this one counts (`matchRuleSObjectType`).
 */
export function duplicateRuleHints(project: OpenedProject): { object: string; file: string }[] {
  const own = project.sources.filter((s) => !s.namespace);
  const used = new Set(
    own.flatMap(({ tree }) =>
      tree.files('duplicateRule').flatMap((f) => [f.name.split('.')[0]!, ...[...f.text().matchAll(/<matchRuleSObjectType>(\w+)<\/matchRuleSObjectType>/g)].map((m) => m[1]!)].map((n) => n.toLowerCase())),
    ),
  );
  return own.flatMap(({ tree }) =>
    tree
      .files('matchingRule')
      .filter((f) => !used.has(f.name.toLowerCase()) && /<matchingRules>/.test(f.text()))
      .map((f) => ({ object: f.name, file: f.path })),
  );
}

export const duplicateRuleMessage = (object: string): string =>
  `${object} has a matching rule and no duplicate rule in source: a duplicate rule only the org has does not run here (sf project retrieve start --metadata DuplicateRule)`;

export const recordTypeMessage = (object: string): string => `${object}.RecordTypeId needs a record type of ${object}, and source has none; which one is not known`;
