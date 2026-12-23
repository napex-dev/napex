// Email alerts from source: the `<alerts>` of an object's `workflows/<Object>.workflow-meta.xml`, and whether the email template each names is in source too (spec #52, a flow's Email Alert action).

import type { EmailAlert } from '@napex/plugin-api';
import { qualify } from './namespace.ts';
import { byName, ruleName } from './rules.ts';
import { slashed } from './slashed.ts';
import type { SourceTree } from './source-tree.ts';
import { childText, childrenNamed } from './xml.ts';

/** The email templates of the tree as alerts name them: their path below the `email` folder, without the suffix. */
export function emailTemplatePaths(tree: SourceTree): string[] {
  return tree.files('emailTemplate').flatMap((file) => {
    const path = slashed(file.path);
    const at = path.lastIndexOf('/email/');
    return at < 0 ? [] : [path.slice(at + '/email/'.length, -'.email-meta.xml'.length)];
  });
}

/** The email alerts of every `workflows` folder of the tree, by object. An alert's template is in source when `templates` (`AcrossFolders.emailTemplates`) holds it under the alert's namespace or the project's. */
export function emailAlertsUnder(tree: SourceTree, namespace: string | undefined, templates: ReadonlySet<string>): Map<string, EmailAlert[]> {
  const out = new Map<string, EmailAlert[]>();
  for (const file of tree.files('workflow')) {
    const alerts = childrenNamed(file.xml(), 'alerts').map((a): EmailAlert => {
      const template = childText(a, 'template');
      return {
        name: ruleName(namespace, childText(a, 'fullName') ?? ''),
        ...(template ? { template } : {}),
        templateInSource: template !== undefined && (templates.has(`${namespace ?? ''}:${template}`) || templates.has(`:${template}`)),
      };
    });
    const object = qualify(namespace, file.name);
    if (alerts.length) out.set(object, byName([...(out.get(object) ?? []), ...alerts]));
  }
  return out;
}
